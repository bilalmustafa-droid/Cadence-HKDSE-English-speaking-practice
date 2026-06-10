"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, PhoneOff, Play, Loader2, Users, Clock, ChevronRight, AudioLines } from "lucide-react";
import { makeTranscript } from "@/lib/demo";
import { TOPICS } from "@/lib/topics";
import { initials, colorFromString } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranscriptTurn } from "@/lib/scoring/types";

interface Speaker {
  id: string;
  name: string;
  avatarSeed: string;
}

interface ExamRoomProps {
  sessionId: string;
  topic: { code: string; title: string; prompt: string; bulletPoints: string[]; category: string; difficulty: string };
  speakers: Speaker[];
  humanId: string;
  liveKitUrl: string | null;
}

type Phase = "lobby" | "prep" | "discussion" | "scoring";
type Turn = "idle" | "you" | "ai";

const PREP_SECONDS = 20;
const DISCUSSION_SECONDS = 600; // HKDSE Paper 4 group discussion ≈ 10 minutes
const AI_SPEAK_MS = 5000; // how long the AI partner "speaks" after you finish your turn

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${Math.max(0, Math.round(sec % 60)).toString().padStart(2, "0")}`;

export function ExamRoom({ sessionId, topic, speakers, humanId }: ExamRoomProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("lobby");
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const [secondsLeft, setSecondsLeft] = useState(DISCUSSION_SECONDS);
  const [turn, setTurn] = useState<Turn>("idle");

  const aiId = useMemo(() => speakers.find((s) => s.id !== humanId)?.id ?? null, [speakers, humanId]);
  const speakingId = turn === "you" ? humanId : turn === "ai" ? aiId : null;

  const topicSeed = useMemo(() => {
    const t = TOPICS.find((x) => x.code === topic.code);
    return { keywords: t?.keywords ?? topic.bulletPoints, bulletPoints: topic.bulletPoints };
  }, [topic]);

  // Generated discussion transcript, posted to the scorer when the session ends.
  const transcript: TranscriptTurn[] = useMemo(
    () => makeTranscript(topicSeed, speakers.map((s) => ({ id: s.id, name: s.name })), { seed: hash(sessionId), turnsEach: 6 }),
    [topicSeed, speakers, sessionId],
  );

  const end = useCallback(async () => {
    setPhase("scoring");
    try {
      await fetch(`/api/sessions/${sessionId}/score`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
    } catch {
      /* fall through — report page will reflect whatever persisted */
    }
    router.push(`/sessions/${sessionId}`);
  }, [sessionId, transcript, router]);

  // Prep countdown → auto-starts the discussion
  useEffect(() => {
    if (phase !== "prep") return;
    if (prepLeft <= 0) {
      setPhase("discussion");
      return;
    }
    const id = setTimeout(() => setPrepLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, prepLeft]);

  // 10-minute discussion countdown — ends only at 0:00 (or when hang-up is pressed)
  useEffect(() => {
    if (phase !== "discussion") return;
    if (secondsLeft <= 0) {
      end();
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, secondsLeft, end]);

  // After you finish your turn, the AI partner "speaks" for a few seconds, then it's your turn again
  useEffect(() => {
    if (turn !== "ai") return;
    const id = setTimeout(() => setTurn("idle"), AI_SPEAK_MS);
    return () => clearTimeout(id);
  }, [turn]);

  // Speak = push-to-talk turn taking: idle → you → (finish) → ai → idle …
  const onSpeak = useCallback(() => {
    setTurn((t) => (t === "idle" ? "you" : t === "you" ? "ai" : t));
  }, []);

  const inSession = phase === "prep" || phase === "discussion" || phase === "scoring";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white">
            <AudioLines className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold">Exam room</span>
        </div>
        <div className="hidden min-w-0 flex-1 sm:block">
          <p className="truncate text-sm text-slate-600">
            <span className="font-mono text-xs text-slate-400">{topic.code}</span> · {topic.title}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {phase === "prep" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700">
              <Clock className="h-3.5 w-3.5" /> Prep {mmss(prepLeft)}
            </span>
          )}
          {phase === "discussion" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-medium text-rose-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> Live · {mmss(secondsLeft)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <Users className="h-4 w-4" /> 1-on-1
          </span>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 sm:gap-5">
          {phase === "lobby" && <LobbyCard topic={topic} speakers={speakers} humanId={humanId} onStart={() => setPhase("prep")} />}

          {/* The discussion question — stays on screen throughout prep + discussion */}
          {inSession && <QuestionCard topic={topic} phase={phase} prepLeft={prepLeft} onSkip={() => setPhase("discussion")} />}

          {/* Tiles */}
          {inSession && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {speakers.map((s) => (
                <Tile key={s.id} speaker={s} isHuman={s.id === humanId} speaking={s.id === speakingId} />
              ))}
            </div>
          )}

          {phase === "discussion" && turn === "idle" && (
            <p className="text-center text-sm text-slate-500">Press <span className="font-semibold text-slate-700">Speak</span> to take your turn.</p>
          )}
        </div>
      </div>

      {/* Control bar */}
      <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border)] bg-white px-4 py-4">
        {phase === "lobby" && (
          <button onClick={() => setPhase("prep")} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500">
            <Play className="h-4 w-4" /> Start preparation
          </button>
        )}

        {phase === "prep" && <span className="text-sm text-slate-400">The discussion will begin shortly…</span>}

        {phase === "discussion" && <SpeakButton turn={turn} onSpeak={onSpeak} />}

        {phase === "scoring" && (
          <span className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" /> AI examiner is scoring…
          </span>
        )}

        {/* End the session — small hang-up icon in the bottom-right corner */}
        {(phase === "prep" || phase === "discussion") && (
          <button
            onClick={end}
            aria-label="End & get feedback"
            title="End &amp; get feedback"
            className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-rose-600 text-white shadow-sm transition-colors hover:bg-rose-500 sm:right-6"
          >
            <PhoneOff className="h-5 w-5" />
          </button>
        )}
      </footer>
    </div>
  );
}

function SpeakButton({ turn, onSpeak }: { turn: Turn; onSpeak: () => void }) {
  if (turn === "ai") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-6 py-2.5 text-sm font-semibold text-slate-500">
        <AudioLines className="h-5 w-5 text-brand-500" /> AI partner is speaking…
      </span>
    );
  }
  const you = turn === "you";
  return (
    <button
      onClick={onSpeak}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors",
        you ? "bg-brand-600 text-white hover:bg-brand-500" : "bg-slate-100 text-slate-700 ring-1 ring-[var(--border)] hover:bg-slate-200",
      )}
    >
      <Mic className="h-5 w-5" /> {you ? "Finish speaking" : "Speak"}
    </button>
  );
}

function QuestionCard({
  topic,
  phase,
  prepLeft,
  onSkip,
}: {
  topic: ExamRoomProps["topic"];
  phase: Phase;
  prepLeft: number;
  onSkip: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Discussion question</p>
          <p className="mt-1 text-[15px] font-medium leading-snug text-slate-900 sm:text-base">{topic.prompt}</p>
        </div>
        {phase === "prep" && (
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="text-xl font-bold tabular-nums text-amber-600">{mmss(prepLeft)}</span>
            <button onClick={onSkip} className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500">
              Skip <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {topic.bulletPoints.map((b, i) => (
          <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">{i + 1}</span>
            {b}
          </li>
        ))}
      </ul>
      {phase === "prep" && (
        <p className="mt-3 text-xs text-slate-400">Read the question and plan your points — the discussion starts automatically.</p>
      )}
    </div>
  );
}

function Tile({ speaker, isHuman, speaking }: { speaker: Speaker; isHuman: boolean; speaking: boolean }) {
  return (
    <div
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-2xl border bg-slate-100 shadow-sm transition-all",
        speaking ? "border-brand-400 ring-2 ring-brand-300" : "border-[var(--border)]",
      )}
    >
      {isHuman ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
          <div
            className="grid h-24 w-24 place-items-center rounded-full text-3xl font-semibold text-white shadow-inner sm:h-28 sm:w-28"
            style={{ background: colorFromString(speaker.avatarSeed) }}
          >
            {initials(speaker.name)}
          </div>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/ai-candidate.svg" alt={`${speaker.name} (AI partner)`} className="h-full w-full object-cover" />
      )}

      {/* Speaking indicator */}
      {speaking && (
        <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
          <span className="flex items-end gap-0.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="eq-bar h-3 w-0.5 rounded-full bg-white" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </span>
          Speaking
        </div>
      )}

      {/* AI tag */}
      {!isHuman && (
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-brand-700 shadow ring-1 ring-black/5">
          AI partner
        </span>
      )}

      {/* Name */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-white/90 px-2 py-1 text-xs text-slate-700 shadow-sm ring-1 ring-black/5 backdrop-blur">
        <Mic className="h-3 w-3 text-slate-500" />
        <span className="font-medium">
          {speaker.name.split(" ")[0]} {isHuman && <span className="text-slate-400">(You)</span>}
        </span>
      </div>
    </div>
  );
}

function LobbyCard({
  topic,
  speakers,
  humanId,
  onStart,
}: {
  topic: ExamRoomProps["topic"];
  speakers: Speaker[];
  humanId: string;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-white p-8 text-center shadow-sm sm:p-10">
      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
        {topic.category} · {topic.difficulty}
      </span>
      <h1 className="mt-4 max-w-2xl text-2xl font-bold tracking-tight text-slate-900">{topic.title}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">{topic.prompt}</p>

      <div className="mt-6 flex items-center -space-x-2">
        {speakers.map((s) =>
          s.id === humanId ? (
            <span
              key={s.id}
              className="grid h-12 w-12 place-items-center rounded-full text-sm font-semibold text-white ring-2 ring-white"
              style={{ background: colorFromString(s.avatarSeed) }}
              title={`${s.name} (You)`}
            >
              {initials(s.name)}
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.id}
              src="/ai-candidate.svg"
              alt={`${s.name} (AI partner)`}
              title={`${s.name} (AI partner)`}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-white"
            />
          ),
        )}
      </div>
      <p className="mt-3 text-sm text-slate-500">You&apos;ll practise one-on-one with an AI study partner — about 10 minutes, just like the real exam.</p>

      <button onClick={onStart} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-500">
        <Play className="h-4 w-4" /> Start preparation
      </button>
    </div>
  );
}
