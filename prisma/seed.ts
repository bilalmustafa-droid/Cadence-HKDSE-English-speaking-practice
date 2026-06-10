/**
 * Seeds a realistic 12-week history so every dashboard shows genuine trends.
 * Self-contained (only relative + @prisma/client imports) so `tsx` can run it.
 *
 *   npm run db:seed        (or)   npm run db:reset
 */
import { PrismaClient } from "@prisma/client";
import { TOPICS } from "../src/lib/topics";
import { makeTranscript, rng, type Speaker } from "../src/lib/demo";

const prisma = new PrismaClient();

const DOMAINS = ["pronunciation", "communication", "vocabulary", "ideas"] as const;
type DomainKey = (typeof DOMAINS)[number];

const clamp = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

const WEEKS = 12;
const DAY = 86_400_000;

interface StudentSeed {
  name: string;
  email: string;
  baseline: number; // overall band at week 0
  growth: number; // band gained per week
  target: number;
  bias: Record<DomainKey, number>; // per-domain character
}

const STUDENTS: StudentSeed[] = [
  { name: "Wong Ka Yan", email: "kayan.wong@stmary.edu.hk", baseline: 3.6, growth: 0.16, target: 5.5, bias: { pronunciation: -0.4, communication: 0.1, vocabulary: 0.0, ideas: 0.4 } },
  { name: "Tang Mei Ling", email: "meiling.tang@stmary.edu.hk", baseline: 4.8, growth: 0.08, target: 6.0, bias: { pronunciation: 0.3, communication: 0.2, vocabulary: 0.1, ideas: -0.1 } },
  { name: "Chan Tsz Ho", email: "tszho.chan@stmary.edu.hk", baseline: 4.5, growth: 0.06, target: 5.5, bias: { pronunciation: 0.4, communication: -0.2, vocabulary: 0.2, ideas: -0.1 } },
  { name: "Cheung Ho Yin", email: "hoyin.cheung@stmary.edu.hk", baseline: 4.0, growth: 0.1, target: 5.0, bias: { pronunciation: 0.0, communication: 0.2, vocabulary: -0.2, ideas: 0.1 } },
  { name: "Lee Wing Yan", email: "wingyan.lee@stmary.edu.hk", baseline: 3.0, growth: 0.13, target: 4.5, bias: { pronunciation: 0.1, communication: -0.3, vocabulary: 0.1, ideas: 0.0 } },
  { name: "Ng Chun Kit", email: "chunkit.ng@stmary.edu.hk", baseline: 3.2, growth: 0.14, target: 4.5, bias: { pronunciation: -0.2, communication: 0.3, vocabulary: -0.1, ideas: 0.0 } },
  { name: "Lam Sze Wai", email: "szewai.lam@stmary.edu.hk", baseline: 3.8, growth: 0.04, target: 5.0, bias: { pronunciation: 0.1, communication: 0.0, vocabulary: 0.1, ideas: -0.2 } },
  { name: "Ho Ka Ho", email: "kaho.ho@stmary.edu.hk", baseline: 2.8, growth: 0.05, target: 4.0, bias: { pronunciation: -0.3, communication: -0.2, vocabulary: 0.0, ideas: -0.1 } },
];

function domainComment(domain: DomainKey, score: number): string {
  const lvl = score >= 5.5 ? "high" : score >= 4 ? "mid" : "low";
  const map: Record<DomainKey, Record<string, string>> = {
    pronunciation: {
      high: "Clear, confident delivery with natural stress and intonation.",
      mid: "Generally clear; a few hesitations interrupt the flow.",
      low: "Delivery wavers — frequent fillers and uneven pace.",
    },
    communication: {
      high: "Initiates ideas and builds on peers; keeps the discussion moving.",
      mid: "Participates steadily but mostly reacts rather than leads.",
      low: "Few turns and limited engagement with others' points.",
    },
    vocabulary: {
      high: "Wide, precise lexis with good idiom and varied structures.",
      mid: "Adequate range but leans on common words and simple patterns.",
      low: "Repetitive, everyday vocabulary; limited grammatical range.",
    },
    ideas: {
      high: "Relevant, well-developed points sequenced logically.",
      mid: "On-topic but points are thinly developed.",
      low: "Brief, under-developed contributions.",
    },
  };
  return map[domain][lvl];
}

function feedbackFor(name: string, band: number, metrics: { vocabRange: number; fluency: number; grammar: number; fillerRate: number; wordsPerMin: number }, weakest: DomainKey) {
  const who = name.split(/\s+/)[0];
  const headline = band >= 6 ? "an excellent" : band >= 5 ? "a strong" : band >= 4 ? "a competent" : band >= 3 ? "a developing" : "an emerging";
  const summary = `${who} gave ${headline} performance (band ${band.toFixed(1)}). The clearest gains will come from targeting ${weakest}, the lowest of the four domains this session.`;

  const strengths: string[] = [];
  if (metrics.fluency >= 65) strengths.push(`Fluent, well-paced delivery (${metrics.wordsPerMin} wpm).`);
  if (metrics.vocabRange >= 62) strengths.push("Varied, precise vocabulary with good idiom.");
  if (metrics.grammar >= 86) strengths.push(`High grammatical accuracy (${metrics.grammar}%).`);
  if (strengths.length === 0) strengths.push("Stays on-topic and completes the task.");

  const improvements: string[] = [];
  if (metrics.fillerRate > 4) improvements.push(`Reduce fillers (now ${metrics.fillerRate}/100 words) — pause silently instead.`);
  if (metrics.vocabRange < 60) improvements.push("Widen lexical range with topic-specific collocations.");
  if (weakest === "communication") improvements.push("Engage more — invite others and respond to their points directly.");
  if (weakest === "ideas") improvements.push("Develop each point with a reason and an example (P-E-E).");
  if (improvements.length === 0) improvements.push("Push for more sophisticated sentence patterns to reach the top band.");

  const nextSteps = [
    `Drill: learn 8 collocations on your next topic and use 4 of them aloud.`,
    weakest === "communication"
      ? "Practise 5 interaction phrases (e.g. “Building on that…”)."
      : "Record a 2-minute response and review your weakest domain.",
    "Re-attempt a similar topic next week and check your trend here.",
  ];

  return { summary, strengths: strengths.slice(0, 3), improvements: improvements.slice(0, 3), nextSteps };
}

async function main() {
  console.log("Clearing existing data…");
  await prisma.utterance.deleteMany();
  await prisma.domainScore.deleteMany();
  await prisma.participation.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();
  await prisma.class.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.school.deleteMany();
  await prisma.topic.deleteMany();

  console.log("Seeding school, teacher, class, topics…");
  const school = await prisma.school.create({ data: { name: "St. Mary's Secondary School" } });
  const teacher = await prisma.teacher.create({
    data: { name: "Ms. Chan Wai Fong", email: "wf.chan@stmary.edu.hk", schoolId: school.id },
  });
  const klass = await prisma.class.create({
    data: { name: "6A English", year: "S6", schoolId: school.id, teacherId: teacher.id },
  });

  await prisma.topic.createMany({
    data: TOPICS.map((t) => ({
      code: t.code,
      title: t.title,
      prompt: t.prompt,
      bulletPoints: JSON.stringify(t.bulletPoints),
      category: t.category,
      difficulty: t.difficulty,
    })),
  });
  const topicRows = await prisma.topic.findMany();

  console.log("Creating students…");
  const studentRows = [];
  for (const s of STUDENTS) {
    const row = await prisma.student.create({
      data: { name: s.name, email: s.email, avatarSeed: s.name, classId: klass.id, targetBand: s.target },
    });
    studentRows.push({ ...row, seed: s });
  }
  const focus = studentRows[0];

  console.log(`Generating ${WEEKS} weekly sessions…`);
  let sessionCount = 0;
  let participationCount = 0;

  for (let w = 0; w < WEEKS; w++) {
    const topic = topicRows[w % topicRows.length];
    const topicSeed = TOPICS.find((t) => t.code === topic.code)!;
    const r = rng(2000 + w);

    // Always include the focus student; fill the rest by rotating through the class.
    const group = [focus];
    let idx = (w * 3) % studentRows.length;
    while (group.length < 4) {
      const cand = studentRows[idx % studentRows.length];
      if (!group.some((g) => g.id === cand.id)) group.push(cand);
      idx++;
    }

    const scheduledAt = new Date(Date.now() - (WEEKS - 1 - w) * 7 * DAY);
    const speakers: Speaker[] = group.map((g) => ({ id: g.id, name: g.name }));
    const transcript = makeTranscript(topicSeed, speakers, { seed: 2000 + w, turnsEach: 5 });
    const durationSec = Math.max(...transcript.map((t) => t.tEnd));

    const session = await prisma.session.create({
      data: {
        topicId: topic.id,
        classId: klass.id,
        mode: "exam",
        status: "scored",
        scheduledAt,
        startedAt: scheduledAt,
        endedAt: new Date(scheduledAt.getTime() + durationSec * 1000),
        durationSec: Math.round(durationSec),
      },
    });
    sessionCount++;

    for (const g of group) {
      const sd = g.seed;
      const overall = clamp(1.5, 6.8, sd.baseline + sd.growth * w + (r() - 0.5) * 0.4);

      const domainScores = DOMAINS.map((d) => {
        const score = clamp(1, 7, overall + sd.bias[d] + (r() - 0.5) * 0.5);
        return { domain: d, score: r1(score), comment: domainComment(d, score) };
      });
      const realOverall = r1(domainScores.reduce((a, d) => a + d.score, 0) / DOMAINS.length);
      const weakest = domainScores.slice().sort((a, b) => a.score - b.score)[0].domain;

      const f = overall / 7;
      const metrics = {
        vocabRange: r1(clamp(20, 95, f * 70 + 25 + (r() - 0.5) * 6)),
        fluency: r1(clamp(20, 96, f * 72 + 22 + (r() - 0.5) * 6)),
        grammar: r1(clamp(55, 98, f * 40 + 56 + (r() - 0.5) * 4)),
        wordsPerMin: r1(clamp(95, 165, 112 + f * 38 + (r() - 0.5) * 12)),
        fillerRate: r1(clamp(1, 12, 10 - f * 7 + (r() - 0.5) * 2)),
        talkTimeSec: Math.round(clamp(55, 150, 70 + f * 60 + (r() - 0.5) * 20)),
      };

      const fb = feedbackFor(g.name, realOverall, metrics, weakest);
      const myTurns = transcript.filter((t) => t.speakerId === g.id);

      await prisma.participation.create({
        data: {
          sessionId: session.id,
          studentId: g.id,
          overallBand: realOverall,
          vocabRange: metrics.vocabRange,
          fluency: metrics.fluency,
          grammar: metrics.grammar,
          wordsPerMin: metrics.wordsPerMin,
          fillerRate: metrics.fillerRate,
          talkTimeSec: metrics.talkTimeSec,
          summary: fb.summary,
          strengths: JSON.stringify(fb.strengths),
          improvements: JSON.stringify(fb.improvements),
          nextSteps: JSON.stringify(fb.nextSteps),
          scorer: "mock",
          domainScores: { create: domainScores.map((d) => ({ domain: d.domain, score: d.score, comment: d.comment })) },
          utterances: {
            create: myTurns.map((t) => ({
              tStart: t.tStart,
              tEnd: t.tEnd,
              text: t.text,
              tags: JSON.stringify(t.tags ?? []),
            })),
          },
        },
      });
      participationCount++;
    }
  }

  console.log(`✓ Seeded ${studentRows.length} students, ${sessionCount} sessions, ${participationCount} participations.`);
  console.log(`  Focus student for demo: ${focus.name} (${focus.id})`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
