import "server-only";
import { prisma } from "./db";
import { DOMAINS, type DomainKey } from "./dse";

const parse = <T>(s: string | null | undefined, fallback: T): T => {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

const r1 = (v: number) => Math.round(v * 10) / 10;

export interface DomainScoreView {
  domain: DomainKey;
  score: number;
  comment: string;
}

export interface ParticipationView {
  id: string;
  sessionId: string;
  date: Date;
  topicTitle: string;
  topicCategory: string;
  overallBand: number;
  vocabRange: number;
  fluency: number;
  grammar: number;
  wordsPerMin: number;
  fillerRate: number;
  talkTimeSec: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  nextSteps: string[];
  domains: DomainScoreView[];
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  avatarSeed: string;
  className: string | null;
  targetBand: number | null;
  sessionsCount: number;
  participations: ParticipationView[]; // chronological (oldest → newest)
  latest: ParticipationView | null;
  domainLatest: Record<DomainKey, number>;
  deltas: { overallBand: number; vocabRange: number; fluency: number; grammar: number };
}

function toParticipationView(p: {
  id: string;
  vocabRange: number;
  fluency: number;
  grammar: number;
  overallBand: number;
  wordsPerMin: number;
  fillerRate: number;
  talkTimeSec: number;
  summary: string;
  strengths: string;
  improvements: string;
  nextSteps: string;
  session: { id: string; scheduledAt: Date; topic: { title: string; category: string } };
  domainScores: { domain: string; score: number; comment: string }[];
}): ParticipationView {
  return {
    id: p.id,
    sessionId: p.session.id,
    date: p.session.scheduledAt,
    topicTitle: p.session.topic.title,
    topicCategory: p.session.topic.category,
    overallBand: p.overallBand,
    vocabRange: p.vocabRange,
    fluency: p.fluency,
    grammar: p.grammar,
    wordsPerMin: p.wordsPerMin,
    fillerRate: p.fillerRate,
    talkTimeSec: p.talkTimeSec,
    summary: p.summary,
    strengths: parse<string[]>(p.strengths, []),
    improvements: parse<string[]>(p.improvements, []),
    nextSteps: parse<string[]>(p.nextSteps, []),
    domains: DOMAINS.map((d) => {
      const ds = p.domainScores.find((x) => x.domain === d.key);
      return { domain: d.key, score: ds?.score ?? 0, comment: ds?.comment ?? "" };
    }),
  };
}

/** Demo default = the student with the richest history (the focus student). */
export async function getDemoStudentId(): Promise<string | null> {
  const rows = await prisma.student.findMany({
    select: { id: true, _count: { select: { participations: true } } },
  });
  if (rows.length === 0) return null;
  rows.sort((a, b) => b._count.participations - a._count.participations);
  return rows[0].id;
}

export async function getStudentProfile(id: string): Promise<StudentProfile | null> {
  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      class: true,
      participations: {
        include: {
          session: { include: { topic: true } },
          domainScores: true,
        },
        orderBy: { session: { scheduledAt: "asc" } },
      },
    },
  });
  if (!student) return null;

  const views = student.participations.map(toParticipationView);
  const latest = views[views.length - 1] ?? null;
  const earliest = views[0] ?? null;

  const domainLatest = {} as Record<DomainKey, number>;
  for (const d of DOMAINS) domainLatest[d.key] = latest?.domains.find((x) => x.domain === d.key)?.score ?? 0;

  const deltas =
    latest && earliest
      ? {
          overallBand: r1(latest.overallBand - earliest.overallBand),
          vocabRange: r1(latest.vocabRange - earliest.vocabRange),
          fluency: r1(latest.fluency - earliest.fluency),
          grammar: r1(latest.grammar - earliest.grammar),
        }
      : { overallBand: 0, vocabRange: 0, fluency: 0, grammar: 0 };

  return {
    id: student.id,
    name: student.name,
    email: student.email,
    avatarSeed: student.avatarSeed ?? student.name,
    className: student.class?.name ?? null,
    targetBand: student.targetBand,
    sessionsCount: views.length,
    participations: views,
    latest,
    domainLatest,
    deltas,
  };
}

export interface ClassStudentRow {
  id: string;
  name: string;
  avatarSeed: string;
  sessionsCount: number;
  latestBand: number | null;
  firstBand: number | null;
  delta: number;
  targetBand: number | null;
  domainLatest: Record<DomainKey, number>;
  bandSeries: number[];
  vocabRange: number | null;
  fluency: number | null;
  grammar: number | null;
  lastActive: Date | null;
  flag: "on-track" | "watch" | "at-risk" | null;
}

export interface ClassOverview {
  className: string;
  year: string | null;
  teacherName: string;
  schoolName: string;
  studentCount: number;
  sessionCount: number;
  classAvgBand: number;
  classDomainAvg: Record<DomainKey, number>;
  students: ClassStudentRow[];
  recentSessions: SessionSummary[];
}

function flagFor(latestBand: number | null, delta: number, target: number | null): ClassStudentRow["flag"] {
  if (latestBand == null) return null;
  if (latestBand < 3.5 || delta < 0) return "at-risk";
  if (delta < 0.3 || (target != null && latestBand < target - 1.2)) return "watch";
  return "on-track";
}

export async function getClassOverview(classId?: string): Promise<ClassOverview | null> {
  const klass = classId
    ? await prisma.class.findUnique({ where: { id: classId }, include: { teacher: true, school: true } })
    : await prisma.class.findFirst({ include: { teacher: true, school: true } });
  if (!klass) return null;

  const students = await prisma.student.findMany({
    where: { classId: klass.id },
    include: {
      participations: {
        include: { domainScores: true, session: true },
        orderBy: { session: { scheduledAt: "asc" } },
      },
    },
  });

  const rows: ClassStudentRow[] = students.map((s) => {
    const ps = s.participations;
    const latest = ps[ps.length - 1];
    const first = ps[0];
    const latestBand = latest?.overallBand ?? null;
    const firstBand = first?.overallBand ?? null;
    const delta = latestBand != null && firstBand != null ? r1(latestBand - firstBand) : 0;
    const domainLatest = {} as Record<DomainKey, number>;
    for (const d of DOMAINS) domainLatest[d.key] = latest?.domainScores.find((x) => x.domain === d.key)?.score ?? 0;
    return {
      id: s.id,
      name: s.name,
      avatarSeed: s.avatarSeed ?? s.name,
      sessionsCount: ps.length,
      latestBand,
      firstBand,
      delta,
      targetBand: s.targetBand,
      domainLatest,
      bandSeries: ps.map((p) => p.overallBand),
      vocabRange: latest?.vocabRange ?? null,
      fluency: latest?.fluency ?? null,
      grammar: latest?.grammar ?? null,
      lastActive: latest?.session.scheduledAt ?? null,
      flag: flagFor(latestBand, delta, s.targetBand),
    };
  });

  const withBand = rows.filter((r) => r.latestBand != null);
  const classAvgBand = withBand.length ? r1(withBand.reduce((a, r) => a + (r.latestBand ?? 0), 0) / withBand.length) : 0;
  const classDomainAvg = {} as Record<DomainKey, number>;
  for (const d of DOMAINS) {
    const vals = withBand.map((r) => r.domainLatest[d.key]).filter((v) => v > 0);
    classDomainAvg[d.key] = vals.length ? r1(vals.reduce((a, v) => a + v, 0) / vals.length) : 0;
  }

  const sessionCount = await prisma.session.count({ where: { classId: klass.id } });

  return {
    className: klass.name,
    year: klass.year,
    teacherName: klass.teacher?.name ?? "—",
    schoolName: klass.school?.name ?? "—",
    studentCount: students.length,
    sessionCount,
    classAvgBand,
    classDomainAvg,
    students: rows.sort((a, b) => (b.latestBand ?? 0) - (a.latestBand ?? 0)),
    recentSessions: await listSessions(6, klass.id),
  };
}

export interface SessionSummary {
  id: string;
  date: Date;
  topicTitle: string;
  topicCategory: string;
  difficulty: string;
  mode: string;
  status: string;
  participantCount: number;
  avgBand: number | null;
  participants: { id: string; name: string; avatarSeed: string; band: number }[];
}

export async function listSessions(limit = 20, classId?: string): Promise<SessionSummary[]> {
  const sessions = await prisma.session.findMany({
    where: classId ? { classId } : undefined,
    include: {
      topic: true,
      participations: { include: { student: true } },
    },
    orderBy: { scheduledAt: "desc" },
    take: limit,
  });

  return sessions.map((s) => {
    const parts = s.participations.map((p) => ({
      id: p.studentId,
      name: p.student.name,
      avatarSeed: p.student.avatarSeed ?? p.student.name,
      band: p.overallBand,
    }));
    const avgBand = parts.length ? r1(parts.reduce((a, p) => a + p.band, 0) / parts.length) : null;
    return {
      id: s.id,
      date: s.scheduledAt,
      topicTitle: s.topic.title,
      topicCategory: s.topic.category,
      difficulty: s.topic.difficulty,
      mode: s.mode,
      status: s.status,
      participantCount: parts.length,
      avgBand,
      participants: parts,
    };
  });
}

export interface UtteranceView {
  tStart: number;
  tEnd: number;
  text: string;
  tags: string[];
}

export interface SessionReport {
  id: string;
  date: Date;
  status: string;
  mode: string;
  durationSec: number | null;
  topic: { title: string; prompt: string; bulletPoints: string[]; category: string; difficulty: string; code: string };
  speakers: {
    studentId: string;
    name: string;
    avatarSeed: string;
    overallBand: number;
    vocabRange: number;
    fluency: number;
    grammar: number;
    wordsPerMin: number;
    fillerRate: number;
    talkTimeSec: number;
    summary: string;
    strengths: string[];
    improvements: string[];
    nextSteps: string[];
    scorer: string;
    domains: DomainScoreView[];
    utterances: UtteranceView[];
  }[];
}

export async function getSessionReport(id: string): Promise<SessionReport | null> {
  const s = await prisma.session.findUnique({
    where: { id },
    include: {
      topic: true,
      participations: {
        include: { student: true, domainScores: true, utterances: { orderBy: { tStart: "asc" } } },
      },
    },
  });
  if (!s) return null;

  return {
    id: s.id,
    date: s.scheduledAt,
    status: s.status,
    mode: s.mode,
    durationSec: s.durationSec,
    topic: {
      title: s.topic.title,
      prompt: s.topic.prompt,
      bulletPoints: parse<string[]>(s.topic.bulletPoints, []),
      category: s.topic.category,
      difficulty: s.topic.difficulty,
      code: s.topic.code,
    },
    speakers: s.participations
      .map((p) => ({
        studentId: p.studentId,
        name: p.student.name,
        avatarSeed: p.student.avatarSeed ?? p.student.name,
        overallBand: p.overallBand,
        vocabRange: p.vocabRange,
        fluency: p.fluency,
        grammar: p.grammar,
        wordsPerMin: p.wordsPerMin,
        fillerRate: p.fillerRate,
        talkTimeSec: p.talkTimeSec,
        summary: p.summary,
        strengths: parse<string[]>(p.strengths, []),
        improvements: parse<string[]>(p.improvements, []),
        nextSteps: parse<string[]>(p.nextSteps, []),
        scorer: p.scorer,
        domains: DOMAINS.map((d) => {
          const ds = p.domainScores.find((x) => x.domain === d.key);
          return { domain: d.key, score: ds?.score ?? 0, comment: ds?.comment ?? "" };
        }),
        utterances: p.utterances.map((u) => ({
          tStart: u.tStart,
          tEnd: u.tEnd,
          text: u.text,
          tags: parse<string[]>(u.tags, []),
        })),
      }))
      .sort((a, b) => b.overallBand - a.overallBand),
  };
}

export interface TopicView {
  id: string;
  code: string;
  title: string;
  prompt: string;
  bulletPoints: string[];
  category: string;
  difficulty: string;
}

export async function getTopics(): Promise<TopicView[]> {
  const topics = await prisma.topic.findMany({ orderBy: { code: "asc" } });
  return topics.map((t) => ({
    id: t.id,
    code: t.code,
    title: t.title,
    prompt: t.prompt,
    bulletPoints: parse<string[]>(t.bulletPoints, []),
    category: t.category,
    difficulty: t.difficulty,
  }));
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface RoomData {
  id: string;
  status: string;
  topic: { code: string; title: string; prompt: string; bulletPoints: string[]; category: string; difficulty: string };
  speakers: { id: string; name: string; avatarSeed: string }[];
  humanId: string;
}

/** Session + a deterministic 2-candidate roster (you + 1 AI study partner) for the 1-on-1 room. */
export async function getRoomData(id: string): Promise<RoomData | null> {
  const s = await prisma.session.findUnique({ where: { id }, include: { topic: true } });
  if (!s) return null;

  const humanId = await getDemoStudentId();
  const students = await prisma.student.findMany({ where: s.classId ? { classId: s.classId } : undefined });
  if (students.length === 0) return null;

  const human = students.find((st) => st.id === humanId) ?? students[0];
  const seed = hashStr(s.id);
  const others = students
    .filter((st) => st.id !== human.id)
    .sort((a, b) => hashStr(a.id + seed) - hashStr(b.id + seed))
    .slice(0, 1); // 1-on-1: a single AI partner joins the human
  const chosen = [human, ...others];

  return {
    id: s.id,
    status: s.status,
    topic: {
      code: s.topic.code,
      title: s.topic.title,
      prompt: s.topic.prompt,
      bulletPoints: parse<string[]>(s.topic.bulletPoints, []),
      category: s.topic.category,
      difficulty: s.topic.difficulty,
    },
    speakers: chosen.map((c) => ({ id: c.id, name: c.name, avatarSeed: c.avatarSeed ?? c.name })),
    humanId: human.id,
  };
}
