/**
 * HKDSE English Language Paper 4 (Speaking) — marking-scheme reference + sentence-level annotation.
 *
 * Encodes the four official assessment domains and band descriptors (HKEAA criteria for
 * Part A: Group Interaction), then derives pinpointed feedback by tying specific sentences
 * a candidate said to the marking-scheme point they satisfy ("what went well") or miss
 * ("what went wrong"). The annotation is deterministic.
 */
import type { DomainKey } from "@/lib/dse";
import { DOMAIN_MAP } from "@/lib/dse";

/* ------------------------------------------------------------------ */
/* Marking scheme: domains + band descriptors                          */
/* ------------------------------------------------------------------ */

export interface RubricBand {
  /** minimum 0–7 score this descriptor applies to */
  min: number;
  /** human label, e.g. "6–7 · Very good" */
  level: string;
  /** paraphrased HKDSE descriptor */
  descriptor: string;
}

export interface DomainRubric {
  /** short marking-scheme code, e.g. "P&D" */
  code: string;
  /** the sub-criteria the domain is judged on */
  criteria: string[];
  /** descriptors, ordered high → low */
  bands: RubricBand[];
}

export const MARKING_SCHEME: Record<DomainKey, DomainRubric> = {
  pronunciation: {
    code: "P&D",
    criteria: ["Clarity of pronunciation", "Word stress & intonation", "Pace & fluency"],
    bands: [
      { min: 6, level: "6–7 · Very good", descriptor: "Pronunciation is clear and natural; stress, rhythm and intonation enhance meaning; delivery is fluent and confident throughout." },
      { min: 5, level: "5 · Good", descriptor: "Pronunciation is generally clear with appropriate stress and intonation; delivery is mostly fluent with only minor hesitation." },
      { min: 3, level: "3–4 · Satisfactory", descriptor: "Pronunciation is usually intelligible but some words are mispronounced; delivery is at times hesitant and the pace uneven." },
      { min: 0, level: "1–2 · Weak", descriptor: "Pronunciation is often unclear and frequent hesitation impedes communication." },
    ],
  },
  communication: {
    code: "CS",
    criteria: ["Initiating & turn-taking", "Responding to others", "Sustaining the interaction"],
    bands: [
      { min: 6, level: "6–7 · Very good", descriptor: "Initiates, sustains and develops the interaction skilfully; responds sensitively to others and uses a wide range of strategies (turn-taking, eliciting, building on ideas) naturally." },
      { min: 5, level: "5 · Good", descriptor: "Maintains the interaction well, responds appropriately and brings other candidates in; uses communication strategies effectively." },
      { min: 3, level: "3–4 · Satisfactory", descriptor: "Takes part in the discussion but mainly responds rather than initiates; uses a limited range of strategies." },
      { min: 0, level: "1–2 · Weak", descriptor: "Contributes little and relies on others to keep the discussion going." },
    ],
  },
  vocabulary: {
    code: "V&LP",
    criteria: ["Range of vocabulary", "Sentence patterns", "Accuracy & precision"],
    bands: [
      { min: 6, level: "6–7 · Very good", descriptor: "Uses a wide range of vocabulary and sentence patterns accurately and flexibly; word choice is precise and appropriate to the topic." },
      { min: 5, level: "5 · Good", descriptor: "Uses a good range of vocabulary and structures with generally accurate control; occasional errors do not impede communication." },
      { min: 3, level: "3–4 · Satisfactory", descriptor: "Uses an adequate but limited range, relying on common words and simple patterns; errors sometimes impede meaning." },
      { min: 0, level: "1–2 · Weak", descriptor: "Uses a narrow range of vocabulary and structures; frequent errors impede communication." },
    ],
  },
  ideas: {
    code: "I&O",
    criteria: ["Relevance of ideas", "Development & elaboration", "Organisation & coherence"],
    bands: [
      { min: 6, level: "6–7 · Very good", descriptor: "Ideas are relevant, well developed and elaborated with reasons and examples; the contribution is clearly organised and coherent." },
      { min: 5, level: "5 · Good", descriptor: "Ideas are relevant and reasonably developed; the contribution is generally well organised." },
      { min: 3, level: "3–4 · Satisfactory", descriptor: "Ideas are relevant but under-developed; organisation is at times unclear." },
      { min: 0, level: "1–2 · Weak", descriptor: "Ideas are few or irrelevant and the contribution lacks organisation." },
    ],
  },
};

/** The descriptor band a given 0–7 score falls into for a domain. */
export function descriptorFor(domain: DomainKey, score: number): RubricBand {
  const { bands } = MARKING_SCHEME[domain];
  return bands.find((b) => score >= b.min) ?? bands[bands.length - 1];
}

/* ------------------------------------------------------------------ */
/* Sentence-level annotation                                           */
/* ------------------------------------------------------------------ */

export interface SentenceNote {
  id: string;
  kind: "well" | "wrong";
  quote: string;
  time: number; // seconds from session start
  domain: DomainKey;
  /** the marking-scheme point being referenced */
  schemePoint: string;
  /** why this sentence earns / loses credit against the scheme */
  explanation: string;
  /** concrete improvement (wrong notes only), often a re-phrase */
  fix?: string;
}

/** Minimal shape needed from a scored speaker (a SessionReport speaker satisfies this). */
export interface AnnotatableSpeaker {
  name: string;
  vocabRange: number;
  fluency: number;
  grammar: number;
  wordsPerMin: number;
  fillerRate: number;
  domains: { domain: DomainKey; score: number }[];
  utterances: { tStart: number; text: string; tags: string[] }[];
}

const firstName = (n: string) => n.split(/\s+/)[0];
const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const openerKey = (s: string) =>
  s.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/).slice(0, 2).join(" ");

const VAGUE = [
  "make a difference",
  "really does",
  "the most important thing",
  "a big impact",
  "works really well",
  "a lot of",
  "a good example",
];
const REASON_MARKERS = /\b(because|since|so that|as a result|therefore|for instance|for example|such as|which means)\b/i;
const BASIC_CONNECTORS = /\b(and on top of that|and also|and|also|but)\b/i;

function domainScore(sp: AnnotatableSpeaker, key: DomainKey): number {
  return sp.domains.find((d) => d.domain === key)?.score ?? 0;
}

/**
 * Derive pinpointed "went well" / "went wrong" notes from a speaker's own
 * utterances, each tied to a specific HKDSE marking-scheme point.
 */
export function annotateSpeaker(sp: AnnotatableSpeaker): { well: SentenceNote[]; wrong: SentenceNote[] } {
  const mine = sp.utterances;
  const used = new Set<string>();
  const take = (text: string) => {
    if (used.has(text)) return false;
    used.add(text);
    return true;
  };
  const findTag = (tag: string) => mine.find((u) => u.tags.includes(tag) && !used.has(u.text));

  const well: SentenceNote[] = [];
  const wrong: SentenceNote[] = [];
  const who = firstName(sp.name);

  /* ---- What went well (max 4, prefer domain variety) ---- */
  const wellRules: Array<() => SentenceNote | null> = [
    () => {
      const u = findTag("initiates");
      if (!u || !take(u.text)) return null;
      return {
        id: "w-init", kind: "well", quote: u.text, time: u.tStart, domain: "communication",
        schemePoint: "Initiates and frames the discussion",
        explanation: `${who} opened the discussion and gave it a clear direction. Setting up the task like this is exactly the turn-taking initiative the Communication Strategies descriptor rewards in the upper bands.`,
      };
    },
    () => {
      const u = findTag("invites");
      if (!u || !take(u.text)) return null;
      return {
        id: "w-invite", kind: "well", quote: u.text, time: u.tStart, domain: "communication",
        schemePoint: "Brings other candidates in (eliciting)",
        explanation: `Drawing a quieter candidate into the discussion shows skilful turn-management — a key strategy under Communication Strategies ("responds sensitively to others… eliciting").`,
      };
    },
    () => {
      const u = findTag("builds-on");
      if (!u || !take(u.text)) return null;
      return {
        id: "w-build", kind: "well", quote: u.text, time: u.tStart, domain: "communication",
        schemePoint: "Builds on others' ideas",
        explanation: `Rather than starting a new point, ${who} developed a peer's contribution. "Building on ideas" is named explicitly in the top Communication Strategies descriptor.`,
      };
    },
    () => {
      const u = findTag("example");
      if (!u || !take(u.text)) return null;
      return {
        id: "w-eg", kind: "well", quote: u.text, time: u.tStart, domain: "ideas",
        schemePoint: "Develops ideas with examples",
        explanation: `Supporting a claim with a concrete example moves the idea from assertion to evidence — the Ideas & Organisation descriptor credits points that are "elaborated with reasons and examples".`,
      };
    },
    () => {
      const u = findTag("challenges");
      if (!u || !take(u.text)) return null;
      return {
        id: "w-chal", kind: "well", quote: u.text, time: u.tStart, domain: "communication",
        schemePoint: "Offers a reasoned counter-view",
        explanation: `Politely disagreeing and justifying it keeps the interaction genuine and balanced — rewarded under Communication Strategies as sustaining and developing the discussion.`,
      };
    },
    () => {
      if (sp.vocabRange < 58) return null;
      const u = [...mine].filter((x) => !used.has(x.text)).sort((a, b) => wordCount(b.text) - wordCount(a.text))[0];
      if (!u || !take(u.text)) return null;
      return {
        id: "w-vocab", kind: "well", quote: u.text, time: u.tStart, domain: "vocabulary",
        schemePoint: "Uses varied, topic-relevant language",
        explanation: `This turn reaches for more precise, topic-specific wording rather than everyday vocabulary, which is what lifts Vocabulary & Language Patterns towards the "wide range… used accurately and flexibly" band.`,
      };
    },
    () => {
      if (sp.fluency < 62) return null;
      const u = mine.find((x) => !used.has(x.text) && wordCount(x.text) >= 10);
      if (!u || !take(u.text)) return null;
      return {
        id: "w-deliv", kind: "well", quote: u.text, time: u.tStart, domain: "pronunciation",
        schemePoint: "Clear, well-paced delivery",
        explanation: `Delivered at roughly ${sp.wordsPerMin} wpm with controlled pausing, a turn this length stays clear and easy to follow — the fluency the Pronunciation & Delivery descriptor rewards.`,
      };
    },
  ];
  for (const rule of wellRules) {
    if (well.length >= 4) break;
    const n = rule();
    if (n) well.push(n);
  }

  /* ---- What went wrong (max 3) ---- */
  // opener repetition
  const openerCounts = new Map<string, { count: number; first: (typeof mine)[number] }>();
  for (const u of mine) {
    const k = openerKey(u.text);
    if (k.length < 3) continue;
    const e = openerCounts.get(k);
    if (e) e.count++;
    else openerCounts.set(k, { count: 1, first: u });
  }
  const repeated = [...openerCounts.values()].filter((e) => e.count >= 2).sort((a, b) => b.count - a.count)[0];

  const wrongRules: Array<() => SentenceNote | null> = [
    () => {
      if (!repeated || used.has(repeated.first.text)) return null;
      take(repeated.first.text);
      const opener = repeated.first.text.split(/\s+/).slice(0, 2).join(" ");
      return {
        id: "x-opener", kind: "wrong", quote: repeated.first.text, time: repeated.first.tStart, domain: "vocabulary",
        schemePoint: "Limited range of sentence openers",
        explanation: `You started ${repeated.count} turns with "${opener}…". Repeating the same opener narrows the range of structures the Vocabulary & Language Patterns domain assesses.`,
        fix: `Vary your discourse markers — e.g. "From my perspective…", "It seems to me that…", "One thing worth adding is…".`,
      };
    },
    () => {
      const u = mine.find((x) => !used.has(x.text) && VAGUE.some((v) => x.text.toLowerCase().includes(v)));
      if (!u || !take(u.text)) return null;
      return {
        id: "x-vague", kind: "wrong", quote: u.text, time: u.tStart, domain: "vocabulary",
        schemePoint: "Imprecise, low-information wording",
        explanation: `Phrases like this are vague and could apply to almost any topic. The marking scheme rewards precise word choice, not filler phrasing.`,
        fix: `Replace the vague part with topic-specific detail — say exactly what improves and for whom (e.g. "…cuts students' revision time by giving instant feedback").`,
      };
    },
    () => {
      const u = mine.find(
        (x) => !used.has(x.text) && x.tags.includes("agrees") && !REASON_MARKERS.test(x.text),
      );
      if (!u || !take(u.text)) return null;
      return {
        id: "x-unjustified", kind: "wrong", quote: u.text, time: u.tStart, domain: "ideas",
        schemePoint: "Agreement without justification",
        explanation: `You agreed but didn't say why. Under Ideas & Organisation, points need to be developed — bare agreement stays at the "under-developed" band.`,
        fix: `Add a reason: "I agree, because it directly reduces teachers' marking workload and gives students faster feedback."`,
      };
    },
    () => {
      const u = mine.find(
        (x) =>
          !used.has(x.text) &&
          wordCount(x.text) <= 12 &&
          !x.tags.includes("invites") &&
          !REASON_MARKERS.test(x.text),
      );
      if (!u || !take(u.text)) return null;
      return {
        id: "x-underdev", kind: "wrong", quote: u.text, time: u.tStart, domain: "ideas",
        schemePoint: "Point stated but not developed",
        explanation: `This contribution makes a claim but stops before developing it, so it reads as under-developed against the Ideas & Organisation descriptor.`,
        fix: `Use Point–Evidence–Explain: state the point, give one example, then explain its effect before passing the turn.`,
      };
    },
    () => {
      const u = mine.find(
        (x) =>
          !used.has(x.text) &&
          BASIC_CONNECTORS.test(x.text) &&
          !/\b(whereas|however|consequently|nevertheless|in addition|furthermore|on the other hand)\b/i.test(x.text),
      );
      if (!u || !take(u.text)) return null;
      return {
        id: "x-connector", kind: "wrong", quote: u.text, time: u.tStart, domain: "vocabulary",
        schemePoint: "Relies on basic cohesive devices",
        explanation: `Linking ideas mainly with "and / also / but" keeps the sentence patterns simple. A wider range of connectives is what the Vocabulary & Language Patterns descriptor looks for.`,
        fix: `Swap in higher-level connectives: "whereas", "consequently", "in addition", "on the other hand".`,
      };
    },
  ];
  for (const rule of wrongRules) {
    if (wrong.length >= 3) break;
    const n = rule();
    if (n) wrong.push(n);
  }

  /* ---- Fallbacks so every speaker shows balanced feedback ---- */
  if (well.length < 2 && mine.length) {
    const u = [...mine].sort((a, b) => wordCount(b.text) - wordCount(a.text)).find((x) => take(x.text));
    if (u)
      well.push({
        id: "w-fallback", kind: "well", quote: u.text, time: u.tStart, domain: "ideas",
        schemePoint: "Stays on task and relevant",
        explanation: `${who} keeps the contribution relevant to the discussion card — the baseline the Ideas & Organisation domain expects before development is credited.`,
      });
  }
  if (wrong.length < 2 && mine.length) {
    const u = mine.find((x) => take(x.text)) ?? mine[0];
    wrong.push({
      id: "x-fallback", kind: "wrong", quote: u.text, time: u.tStart, domain: "vocabulary",
      schemePoint: "Reach for higher-band language",
      explanation: `Turns like this are accurate but safe. To move up the Vocabulary & Language Patterns band, push for more sophisticated lexis and varied sentence patterns.`,
      fix: `Pre-load 6–8 topic collocations before the next session and aim to use four of them.`,
    });
  }

  return { well, wrong };
}

/** Convenience: the marking-scheme code + domain label for a chip. */
export function schemeChip(domain: DomainKey): { code: string; label: string } {
  return { code: MARKING_SCHEME[domain].code, label: DOMAIN_MAP[domain].label };
}
