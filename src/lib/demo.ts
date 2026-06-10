import type { TranscriptTurn } from "./scoring/types";
import type { TopicSeed } from "./topics";

export interface Speaker {
  id: string;
  name: string;
}

/** Deterministic PRNG (mulberry32) so seeded data + demos are reproducible. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const first = (name: string) => name.split(/\s+/)[0];
const pick = <T>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length)];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Move = "open" | "agree" | "build" | "challenge" | "example" | "invite" | "conclude";

const TEMPLATES: Record<Move, string[]> = {
  open: [
    "Shall we start with {p}? I think that's the most important thing here.",
    "To get us going — in my view, {p} is where we should focus first.",
    "Let's begin by talking about {p}, because it affects everyone.",
  ],
  agree: [
    "I agree with {name}. {pc} really does make a difference.",
    "That's a fair point, {name}. I'd say {p} matters just as much.",
    "Exactly, {name} — and on top of that, {p} is worth considering.",
  ],
  build: [
    "Building on that, {p} could take it even further.",
    "Following {name}'s idea, we could also look at {p}.",
    "Adding to what {name} said, {p} would strengthen the plan.",
  ],
  challenge: [
    "I see it a bit differently — I'm not convinced {p} is realistic.",
    "However, we should be careful: {p} can have a downside too.",
    "I'm not sure I fully agree, {name}; {p} might cause new problems.",
  ],
  example: [
    "For instance, at my school {p} has worked really well.",
    "A good example is {p} — a lot of students benefit from it.",
    "Take {p}: it shows how a small change can have a big impact.",
  ],
  invite: [
    "What do you think, {name}?",
    "{name}, would you agree with that?",
    "How about you, {name} — any thoughts on {p}?",
  ],
  conclude: [
    "So, to sum up, I think {p} should be our main recommendation.",
    "Overall, it sounds like we mostly agree that {p} is the way forward.",
    "Let's wrap up — our strongest point is {p}, I'd say.",
  ],
};

const TAGS: Record<Move, string[]> = {
  open: ["initiates"],
  agree: ["agrees"],
  build: ["builds-on"],
  challenge: ["challenges"],
  example: ["example"],
  invite: ["invites"],
  conclude: ["initiates"],
};

function fill(tpl: string, point: string, other: string): string {
  return tpl
    .replaceAll("{pc}", cap(point))
    .replaceAll("{p}", point)
    .replaceAll("{name}", first(other));
}

export interface TranscriptOptions {
  seed?: number;
  /** roughly how many turns each speaker takes */
  turnsEach?: number;
}

/**
 * Generate a believable group-discussion transcript for a topic and 2–4 speakers.
 * Durations are tuned to ~130 wpm so derived fluency metrics look realistic.
 */
export function makeTranscript(
  topic: Pick<TopicSeed, "keywords" | "bulletPoints">,
  speakers: Speaker[],
  opts: TranscriptOptions = {},
): TranscriptTurn[] {
  const r = rng(opts.seed ?? 1);
  const turnsEach = opts.turnsEach ?? 5;
  const points = [...topic.keywords, ...topic.bulletPoints];
  const turns: TranscriptTurn[] = [];
  let t = 0;

  const sequence: Move[] = [];
  sequence.push("open");
  const middleMoves: Move[] = ["agree", "build", "challenge", "example", "build", "example", "invite"];
  const total = Math.max(4, speakers.length * turnsEach);
  for (let i = 1; i < total - 1; i++) sequence.push(pick(middleMoves, r));
  sequence.push("conclude");

  let speakerIdx = 0;
  for (let i = 0; i < sequence.length; i++) {
    const move = sequence[i];
    const speaker = speakers[speakerIdx % speakers.length];
    const other = speakers[(speakerIdx + 1 + Math.floor(r() * (speakers.length - 1))) % speakers.length];
    const point = pick(points, r);
    const text = fill(pick(TEMPLATES[move], r), point, other.name);

    const words = text.split(/\s+/).length;
    const dur = Math.max(5, Math.round((words / 2.2) * 10) / 10); // ~130 wpm
    const start = Math.round(t * 10) / 10;
    t += dur + 0.4 + r() * 1.1; // small gap between turns

    turns.push({
      speakerId: speaker.id,
      speakerName: speaker.name,
      tStart: start,
      tEnd: Math.round((start + dur) * 10) / 10,
      text,
      tags: TAGS[move],
    });

    // mostly round-robin, with occasional skips so it isn't perfectly even
    speakerIdx += r() < 0.7 ? 1 : 2;
  }

  return turns;
}

/** Hong Kong student names for filling demo rooms. */
export const HK_NAMES = [
  "Wong Ka Yan", "Chan Tsz Ho", "Lee Wing Yan", "Cheung Ho Yin",
  "Lam Sze Wai", "Ng Chun Kit", "Tang Mei Ling", "Ho Ka Ho",
  "Yeung Hoi Ching", "Kwok Chun Hei", "Tsang Wai Lam", "Fung Ka Chun",
];
