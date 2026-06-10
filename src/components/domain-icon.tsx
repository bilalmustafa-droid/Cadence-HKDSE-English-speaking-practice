import { AudioLines, MessagesSquare, BookText, Lightbulb, SpellCheck, type LucideProps } from "lucide-react";
import type { ComponentType } from "react";

const MAP: Record<string, ComponentType<LucideProps>> = {
  AudioLines,
  MessagesSquare,
  BookText,
  Lightbulb,
  SpellCheck,
};

export function DomainIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name] ?? BookText;
  return <Icon className={className} />;
}
