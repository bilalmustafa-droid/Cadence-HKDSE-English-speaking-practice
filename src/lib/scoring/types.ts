// Relative (not "@/lib/dse") so this module is importable by the tsx seed script too.
import type { DomainKey } from "../dse";

export type { DomainKey };

/** One attributed turn in the discussion transcript. */
export interface TranscriptTurn {
  speakerId: string;
  speakerName: string;
  tStart: number; // seconds from session start
  tEnd: number;
  text: string;
  tags?: string[]; // e.g. ["initiates","agrees","builds-on","challenges","invites"]
}

/** Objective, measurable signals for one speaker (Feature-1 longitudinal metrics). */
export interface SpeakerMetrics {
  wordsPerMin: number;
  fillerRate: number; // fillers per 100 words (lower is better)
  talkTimeSec: number;
  vocabRange: number; // 0–100 lexical range / sophistication index
  fluency: number; // 0–100 delivery smoothness index
  grammar: number; // 0–100 grammatical accuracy
}

export interface DomainResult {
  domain: DomainKey;
  score: number; // 0–7
  comment: string;
}

/** Full AI-examiner result for one speaker in one session. */
export interface SpeakerScore {
  speakerId: string;
  speakerName: string;
  overallBand: number; // 0–7, mean of domain scores
  metrics: SpeakerMetrics;
  domains: DomainResult[];
  summary: string;
  strengths: string[];
  improvements: string[];
  nextSteps: string[];
  scorer: "mock" | "claude";
}
