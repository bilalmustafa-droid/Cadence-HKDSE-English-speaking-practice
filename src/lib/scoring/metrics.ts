import type { TranscriptTurn, SpeakerMetrics } from "./types";

const FILLERS = [
  "um", "uh", "er", "erm", "like", "you know", "actually", "basically",
  "sort of", "kind of", "i mean", "yeah",
];

// Discourse markers that signal organised, connected speech.
const CONNECTIVES = [
  "however", "therefore", "furthermore", "moreover", "nevertheless",
  "consequently", "whereas", "although", "in addition", "on the other hand",
  "for instance", "in contrast", "as a result", "firstly", "secondly", "finally",
];

const clamp = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Derive objective metrics from a single speaker's turns. */
export function computeMetrics(turns: TranscriptTurn[]): SpeakerMetrics {
  const text = turns.map((t) => t.text).join(" ").toLowerCase();
  const words = text.match(/[a-z']+/g) ?? [];
  const wordCount = Math.max(1, words.length);
  const talkTimeSec = Math.max(
    1,
    turns.reduce((s, t) => s + Math.max(0, t.tEnd - t.tStart), 0),
  );
  const wordsPerMin = (wordCount / talkTimeSec) * 60;

  let fillerCount = 0;
  for (const f of FILLERS) {
    const re = new RegExp(`\\b${f.replace(/ /g, "\\s+")}\\b`, "g");
    fillerCount += (text.match(re) ?? []).length;
  }
  const fillerRate = (fillerCount / wordCount) * 100;

  const unique = new Set(words);
  const ttr = unique.size / wordCount; // type-token ratio
  const longWords = words.filter((w) => w.length >= 8).length;
  const connectiveHits = CONNECTIVES.reduce(
    (s, c) => s + (text.includes(c) ? 1 : 0),
    0,
  );

  const vocabRange = clamp(
    0,
    100,
    ttr * 110 + (longWords / wordCount) * 200 + connectiveHits * 2.5,
  );

  // Fluency rewards a natural pace (~130 wpm) and penalises fillers.
  const rateScore = 100 - Math.min(100, Math.abs(wordsPerMin - 130) * 0.7);
  const fluency = clamp(0, 100, rateScore - fillerRate * 4);

  // Heuristic grammar proxy (the live path gets a real number from Claude).
  const grammar = clamp(45, 99, 90 - fillerRate * 1.8 + connectiveHits * 1.2);

  return {
    wordsPerMin: round1(wordsPerMin),
    fillerRate: round1(fillerRate),
    talkTimeSec: Math.round(talkTimeSec),
    vocabRange: round1(vocabRange),
    fluency: round1(fluency),
    grammar: round1(grammar),
  };
}

/** Communication signal from interaction tags across a speaker's turns. */
export function interactionIndex(turns: TranscriptTurn[]): number {
  const tags = turns.flatMap((t) => t.tags ?? []);
  const variety = new Set(tags).size; // uses many strategies?
  const initiates = tags.filter((t) => t === "initiates" || t === "invites").length;
  const responds = tags.filter((t) => t === "builds-on" || t === "agrees" || t === "challenges").length;
  return clamp(0, 100, 40 + variety * 9 + initiates * 6 + responds * 4 + turns.length * 2);
}
