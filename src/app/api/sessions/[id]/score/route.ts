import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { scoreSession, type TranscriptTurn } from "@/lib/scoring";

/**
 * Scores a finished session from its transcript and persists per-speaker results.
 * Uses Claude when configured, otherwise the mock scorer (see lib/scoring).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const transcript: TranscriptTurn[] = Array.isArray(body.transcript) ? body.transcript : [];

  if (transcript.length === 0) {
    return NextResponse.json({ error: "Empty transcript" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const scores = await scoreSession(transcript);
  const validStudentIds = new Set(
    (await prisma.student.findMany({ select: { id: true } })).map((s) => s.id),
  );

  // Idempotent re-score: clear prior participations for this session.
  await prisma.participation.deleteMany({ where: { sessionId: id } });

  const duration = Math.max(0, ...transcript.map((t) => t.tEnd ?? 0));

  for (const sc of scores) {
    if (!validStudentIds.has(sc.speakerId)) continue;
    await prisma.participation.create({
      data: {
        sessionId: id,
        studentId: sc.speakerId,
        overallBand: sc.overallBand,
        vocabRange: sc.metrics.vocabRange,
        fluency: sc.metrics.fluency,
        grammar: sc.metrics.grammar,
        wordsPerMin: sc.metrics.wordsPerMin,
        fillerRate: sc.metrics.fillerRate,
        talkTimeSec: sc.metrics.talkTimeSec,
        summary: sc.summary,
        strengths: JSON.stringify(sc.strengths),
        improvements: JSON.stringify(sc.improvements),
        nextSteps: JSON.stringify(sc.nextSteps),
        scorer: sc.scorer,
        domainScores: { create: sc.domains.map((d) => ({ domain: d.domain, score: d.score, comment: d.comment })) },
        utterances: {
          create: transcript
            .filter((t) => t.speakerId === sc.speakerId)
            .map((t) => ({ tStart: t.tStart, tEnd: t.tEnd, text: t.text, tags: JSON.stringify(t.tags ?? []) })),
        },
      },
    });
  }

  await prisma.session.update({
    where: { id },
    data: { status: "scored", endedAt: new Date(), durationSec: Math.round(duration) },
  });

  return NextResponse.json({ ok: true, sessionId: id, scored: scores.length });
}
