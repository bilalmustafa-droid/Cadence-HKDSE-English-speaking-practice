import type { TranscriptTurn, SpeakerScore } from "./types";
import { mockScore } from "./mock";
import { claudeAvailable, claudeScore } from "./claude";

/**
 * Provider-agnostic seam. Uses Claude when ANTHROPIC_API_KEY is set, otherwise
 * the deterministic mock. Never throws on the happy path — falls back to mock.
 */
export async function scoreSpeaker(
  speakerId: string,
  speakerName: string,
  speakerTurns: TranscriptTurn[],
  allTurns?: TranscriptTurn[],
): Promise<SpeakerScore> {
  if (claudeAvailable()) {
    try {
      return await claudeScore(speakerId, speakerName, speakerTurns, allTurns ?? speakerTurns);
    } catch (err) {
      console.error("[scoring] Claude failed, using mock:", (err as Error).message);
    }
  }
  return mockScore(speakerId, speakerName, speakerTurns);
}

/** Score every speaker in a session from the combined transcript. */
export async function scoreSession(allTurns: TranscriptTurn[]): Promise<SpeakerScore[]> {
  const ids = [...new Set(allTurns.map((t) => t.speakerId))];
  return Promise.all(
    ids.map((id) => {
      const turns = allTurns.filter((t) => t.speakerId === id);
      return scoreSpeaker(id, turns[0]?.speakerName ?? "Candidate", turns, allTurns);
    }),
  );
}

export type { TranscriptTurn, SpeakerScore, SpeakerMetrics, DomainResult } from "./types";
export { computeMetrics, interactionIndex } from "./metrics";
export { claudeAvailable };
