import type { TranscriptTurn, SpeakerScore, DomainResult, SpeakerMetrics } from "./types";
import { computeMetrics, interactionIndex } from "./metrics";

const clamp7 = (v: number) => Math.max(0, Math.min(7, Math.round(v * 10) / 10));
const round1 = (v: number) => Math.round(v * 10) / 10;
const to7 = (x: number) => clamp7((x / 100) * 7);

function ideasIndex(turns: TranscriptTurn[]): number {
  const totalWords = turns.reduce((a, t) => a + t.text.split(/\s+/).length, 0);
  const avgTurn = totalWords / Math.max(1, turns.length);
  const elaborates = turns.filter(
    (t) => (t.tags ?? []).some((x) => ["builds-on", "example", "challenges"].includes(x)),
  ).length;
  return Math.max(0, Math.min(100, 45 + avgTurn * 1.3 + elaborates * 7 + turns.length * 1.5));
}

/**
 * Deterministic heuristic scorer used when no Anthropic key is configured.
 * Produces believable, domain-specific feedback referencing the real metrics.
 */
export function mockScore(
  speakerId: string,
  speakerName: string,
  turns: TranscriptTurn[],
): SpeakerScore {
  const m = computeMetrics(turns);
  const interaction = interactionIndex(turns);

  const pronunciation = to7(m.fluency);
  const communication = to7(interaction);
  const vocabulary = to7(m.vocabRange * 0.6 + m.grammar * 0.4);
  const ideas = to7(ideasIndex(turns));
  const overallBand = round1((pronunciation + communication + vocabulary + ideas) / 4);

  const domains: DomainResult[] = [
    { domain: "pronunciation", score: pronunciation, comment: pronComment(m) },
    { domain: "communication", score: communication, comment: commComment(turns, interaction) },
    { domain: "vocabulary", score: vocabulary, comment: vocabComment(m) },
    { domain: "ideas", score: ideas, comment: ideasComment(turns) },
  ];

  return {
    speakerId,
    speakerName,
    overallBand,
    metrics: m,
    domains,
    summary: summarise(speakerName, overallBand, m, interaction),
    strengths: buildStrengths(m, interaction),
    improvements: buildImprovements(m, interaction),
    nextSteps: buildNextSteps(m, interaction),
    scorer: "mock",
  };
}

const first = (name: string) => name.split(/\s+/)[0];

function pronComment(m: SpeakerMetrics): string {
  if (m.fluency >= 75)
    return `Clear, confident delivery at ${m.wordsPerMin} wpm with controlled pausing. Stress and intonation carry meaning well.`;
  if (m.fluency >= 55)
    return `Generally clear delivery (${m.wordsPerMin} wpm). A few hesitations break the flow; tighten pausing at clause boundaries.`;
  return `Delivery is uneven — ${m.fillerRate}/100 words are fillers and the pace (${m.wordsPerMin} wpm) wavers. Practise reading aloud to steady the rhythm.`;
}

function commComment(turns: TranscriptTurn[], interaction: number): string {
  const tags = new Set(turns.flatMap((t) => t.tags ?? []));
  if (interaction >= 72)
    return `Strong interaction: ${turns.length} turns, both initiating ideas and building on peers (${[...tags].slice(0, 3).join(", ")}). Keeps the discussion moving.`;
  if (interaction >= 52)
    return `Participates steadily but mostly reacts. Try to invite quieter candidates in and open new angles, not only respond.`;
  return `Limited interaction — few turns and little engagement with others' points. Practise signposting agreement/disagreement and asking follow-ups.`;
}

function vocabComment(m: SpeakerMetrics): string {
  if (m.vocabRange >= 70)
    return `Wide, precise lexis with good idiomatic range (index ${Math.round(m.vocabRange)}). Grammar is well controlled (${m.grammar}% accuracy).`;
  if (m.vocabRange >= 50)
    return `Adequate range (index ${Math.round(m.vocabRange)}) but leans on common words. Bring in topic-specific vocabulary and varied sentence patterns.`;
  return `Repetitive, everyday vocabulary (index ${Math.round(m.vocabRange)}). Build collocation banks per topic and recycle them in practice.`;
}

function ideasComment(turns: TranscriptTurn[]): string {
  const idx = ideasIndex(turns);
  if (idx >= 70)
    return `Relevant, well-developed points with clear reasons and examples. Ideas are sequenced logically.`;
  if (idx >= 52)
    return `Ideas are on-topic but thinly developed. Add a reason + example to each point and link them with connectives.`;
  return `Contributions are brief and under-developed. Use the P-E-E pattern (Point–Evidence–Explain) to extend each idea.`;
}

function summarise(name: string, band: number, m: SpeakerMetrics, interaction: number): string {
  const who = first(name);
  const headline =
    band >= 6 ? "an excellent" : band >= 5 ? "a strong" : band >= 4 ? "a competent" : band >= 3 ? "a developing" : "an emerging";
  const lead =
    m.fluency >= interaction
      ? "delivery is the standout"
      : "interaction is the standout";
  return `${who} gave ${headline} performance (band ${band.toFixed(1)}). Across the four domains, ${lead}; the clearest gains will come from the next-step drills below.`;
}

function buildStrengths(m: SpeakerMetrics, interaction: number): string[] {
  const out: string[] = [];
  if (m.fluency >= 70) out.push(`Fluent, well-paced delivery (${m.wordsPerMin} wpm).`);
  if (m.vocabRange >= 65) out.push("Varied, precise vocabulary with good idiom.");
  if (interaction >= 68) out.push("Actively builds on and invites others' contributions.");
  if (m.grammar >= 88) out.push(`High grammatical accuracy (${m.grammar}%).`);
  if (m.fillerRate <= 3) out.push("Very few fillers — speech sounds composed.");
  if (out.length === 0) out.push("Stays on-topic and completes the task.");
  return out.slice(0, 3);
}

function buildImprovements(m: SpeakerMetrics, interaction: number): string[] {
  const out: string[] = [];
  if (m.fillerRate > 4) out.push(`Reduce fillers (currently ${m.fillerRate}/100 words) — pause silently instead.`);
  if (m.vocabRange < 60) out.push("Widen lexical range with topic-specific collocations.");
  if (interaction < 58) out.push("Engage more — invite others and respond to their points directly.");
  if (m.wordsPerMin > 160) out.push("Slow down slightly; the pace is rushing key points.");
  if (m.wordsPerMin < 100) out.push("Lift the pace and reduce long pauses to sound more confident.");
  if (m.grammar < 85) out.push("Tighten subject–verb agreement and tense consistency.");
  if (out.length === 0) out.push("Push for more sophisticated sentence patterns to reach the top band.");
  return out.slice(0, 3);
}

function buildNextSteps(m: SpeakerMetrics, interaction: number): string[] {
  const steps: string[] = [];
  if (m.vocabRange < 65)
    steps.push("Drill: learn 8 collocations for your weakest topic category, then use 4 in the next session.");
  if (interaction < 60)
    steps.push("Drill: practise 5 interaction phrases (e.g. “Building on that…”, “What do you think, …?”).");
  if (m.fillerRate > 4)
    steps.push("Drill: record a 2-minute response and count fillers; aim to halve them.");
  if (steps.length < 3)
    steps.push("Re-attempt a similar topic this week and compare your trend on the dashboard.");
  return steps.slice(0, 3);
}
