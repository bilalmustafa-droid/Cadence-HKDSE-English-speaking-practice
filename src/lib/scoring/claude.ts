import type { TranscriptTurn, SpeakerScore, DomainResult, DomainKey } from "./types";
import { computeMetrics } from "./metrics";

export const claudeAvailable = () => !!process.env.ANTHROPIC_API_KEY;

const DOMAIN_KEYS: DomainKey[] = ["pronunciation", "communication", "vocabulary", "ideas"];

const SYSTEM = `You are a senior HKDSE English Language Paper 4 (Speaking) examiner.
You mark the four official assessment domains on a 0–7 scale (7 = highest):
- pronunciation: Pronunciation & Delivery (clarity, stress, intonation, pace)
- communication: Communication Strategies (turn-taking, responding, sustaining discussion)
- vocabulary: Vocabulary & Language Patterns (lexical range, precision, grammatical control)
- ideas: Ideas & Organisation (relevance, development, coherence)
Be fair, specific and constructive, in the register an experienced HK teacher would use.`;

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("no JSON object in model output");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * Live scorer. Objective metrics (wpm, fillers, vocab range, fluency) are computed
 * locally; band scores, the grammar %, and written feedback come from Claude.
 */
export async function claudeScore(
  speakerId: string,
  speakerName: string,
  speakerTurns: TranscriptTurn[],
  allTurns: TranscriptTurn[],
): Promise<SpeakerScore> {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
  const metrics = computeMetrics(speakerTurns);

  const transcript = allTurns
    .slice()
    .sort((a, b) => a.tStart - b.tStart)
    .map((t) => `[${Math.round(t.tStart)}s] ${t.speakerName}: ${t.text}`)
    .join("\n");

  const user = `Group discussion transcript (4 candidates):
${transcript}

Score ONLY the candidate "${speakerName}". For context, objective measurements for this candidate:
- speaking rate: ${metrics.wordsPerMin} wpm
- filler rate: ${metrics.fillerRate}/100 words
- lexical-range index: ${Math.round(metrics.vocabRange)}/100
- talk time: ${metrics.talkTimeSec}s

Return ONLY a JSON object, no prose, with this exact shape:
{
  "domains": [
    {"domain":"pronunciation","score":<0-7>,"comment":"<one sentence>"},
    {"domain":"communication","score":<0-7>,"comment":"<one sentence>"},
    {"domain":"vocabulary","score":<0-7>,"comment":"<one sentence>"},
    {"domain":"ideas","score":<0-7>,"comment":"<one sentence>"}
  ],
  "grammar": <0-100 grammatical-accuracy percentage>,
  "summary": "<2-3 sentence overall verdict>",
  "strengths": ["<short>", "..."],
  "improvements": ["<short>", "..."],
  "nextSteps": ["<concrete drill>", "..."]
}`;

  const msg = await client.messages.create({
    model,
    max_tokens: 1400,
    system: SYSTEM,
    messages: [{ role: "user", content: user }],
  });

  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");

  const parsed = extractJson(text) as {
    domains: { domain: string; score: number; comment: string }[];
    grammar?: number;
    summary?: string;
    strengths?: string[];
    improvements?: string[];
    nextSteps?: string[];
  };

  const byKey = new Map(parsed.domains.map((d) => [d.domain, d]));
  const domains: DomainResult[] = DOMAIN_KEYS.map((key) => {
    const d = byKey.get(key);
    const score = Math.max(0, Math.min(7, Number(d?.score ?? 0)));
    return { domain: key, score: Math.round(score * 10) / 10, comment: d?.comment ?? "" };
  });
  const overallBand =
    Math.round((domains.reduce((s, d) => s + d.score, 0) / domains.length) * 10) / 10;

  if (typeof parsed.grammar === "number") {
    metrics.grammar = Math.max(0, Math.min(100, parsed.grammar));
  }

  return {
    speakerId,
    speakerName,
    overallBand,
    metrics,
    domains,
    summary: parsed.summary ?? "",
    strengths: parsed.strengths ?? [],
    improvements: parsed.improvements ?? [],
    nextSteps: parsed.nextSteps ?? [],
    scorer: "claude",
  };
}
