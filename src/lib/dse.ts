/**
 * HKDSE English Paper 4 (Speaking) domain model.
 * The exam assesses four domains; we score each 0–7 and average to an overall band.
 */

export type DomainKey = "pronunciation" | "communication" | "vocabulary" | "ideas";

export type Accent = "indigo" | "sky" | "violet" | "emerald";

export interface DomainMeta {
  key: DomainKey;
  label: string;
  short: string;
  blurb: string;
  icon: string; // lucide-react icon name
  accent: Accent;
}

export const DOMAINS: DomainMeta[] = [
  {
    key: "pronunciation",
    label: "Pronunciation & Delivery",
    short: "Delivery",
    blurb: "Clarity, word stress, intonation and an appropriate pace.",
    icon: "AudioLines",
    accent: "sky",
  },
  {
    key: "communication",
    label: "Communication Strategies",
    short: "Interaction",
    blurb: "Turn-taking, responding to others and sustaining the discussion.",
    icon: "MessagesSquare",
    accent: "violet",
  },
  {
    key: "vocabulary",
    label: "Vocabulary & Language Patterns",
    short: "Language",
    blurb: "Lexical range, precision and grammatical control.",
    icon: "BookText",
    accent: "indigo",
  },
  {
    key: "ideas",
    label: "Ideas & Organisation",
    short: "Ideas",
    blurb: "Relevance, development and coherence of content.",
    icon: "Lightbulb",
    accent: "emerald",
  },
];

export const DOMAIN_MAP = Object.fromEntries(
  DOMAINS.map((d) => [d.key, d]),
) as Record<DomainKey, DomainMeta>;

export const MAX_BAND = 7;

export type BandTone = "excellent" | "strong" | "good" | "developing" | "limited";

interface BandBucket {
  min: number;
  label: string;
  tone: BandTone;
}

const BANDS: BandBucket[] = [
  { min: 6.0, label: "Excellent", tone: "excellent" },
  { min: 5.0, label: "Strong", tone: "strong" },
  { min: 4.0, label: "Competent", tone: "good" },
  { min: 3.0, label: "Developing", tone: "developing" },
  { min: 0.0, label: "Emerging", tone: "limited" },
];

export function bandBucket(band: number): BandBucket {
  return BANDS.find((b) => band >= b.min) ?? BANDS[BANDS.length - 1];
}
export const bandLabel = (band: number) => bandBucket(band).label;
export const bandTone = (band: number): BandTone => bandBucket(band).tone;

/** Friendly DSE subject-level mapping for marketing-style display. */
export function dseLevel(band: number): string {
  if (band >= 6.4) return "5**";
  if (band >= 6.0) return "5*";
  if (band >= 5.3) return "5";
  if (band >= 4.5) return "4";
  if (band >= 3.5) return "3";
  if (band >= 2.5) return "2";
  return "1";
}

export const TONE_CLASSES: Record<
  BandTone,
  { text: string; bg: string; ring: string; chip: string; stroke: string }
> = {
  excellent: { text: "text-emerald-700", bg: "bg-emerald-50", ring: "ring-emerald-200", chip: "bg-emerald-100 text-emerald-700", stroke: "#059669" },
  strong: { text: "text-brand-700", bg: "bg-brand-50", ring: "ring-brand-200", chip: "bg-brand-100 text-brand-700", stroke: "#4f46e5" },
  good: { text: "text-sky-700", bg: "bg-sky-50", ring: "ring-sky-200", chip: "bg-sky-100 text-sky-700", stroke: "#0284c7" },
  developing: { text: "text-amber-700", bg: "bg-amber-50", ring: "ring-amber-200", chip: "bg-amber-100 text-amber-700", stroke: "#d97706" },
  limited: { text: "text-rose-700", bg: "bg-rose-50", ring: "ring-rose-200", chip: "bg-rose-100 text-rose-700", stroke: "#e11d48" },
};

export const toneClasses = (band: number) => TONE_CLASSES[bandTone(band)];

export const ACCENT_CLASSES: Record<
  Accent,
  { text: string; solid: string; soft: string; border: string; stroke: string }
> = {
  indigo: { text: "text-brand-700", solid: "bg-brand-600", soft: "bg-brand-50", border: "border-brand-200", stroke: "#4f46e5" },
  sky: { text: "text-sky-700", solid: "bg-sky-600", soft: "bg-sky-50", border: "border-sky-200", stroke: "#0284c7" },
  violet: { text: "text-violet-700", solid: "bg-violet-600", soft: "bg-violet-50", border: "border-violet-200", stroke: "#7c3aed" },
  emerald: { text: "text-emerald-700", solid: "bg-emerald-600", soft: "bg-emerald-50", border: "border-emerald-200", stroke: "#059669" },
};

/** The three headline longitudinal metrics tracked across sessions (Feature 1). */
export const METRICS = [
  { key: "vocabRange", label: "Vocabulary range", icon: "BookText", accent: "indigo", unit: "" },
  { key: "fluency", label: "Fluency", icon: "AudioLines", accent: "sky", unit: "" },
  { key: "grammar", label: "Grammar accuracy", icon: "SpellCheck", accent: "emerald", unit: "%" },
] as const;

export type MetricKey = (typeof METRICS)[number]["key"];
