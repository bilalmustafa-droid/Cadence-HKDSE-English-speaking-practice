import { cn } from "@/lib/utils";
import { initials, colorFromString } from "@/lib/format";

const SIZES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

export function Avatar({
  name,
  seed,
  size = "md",
  className,
  ring,
}: {
  name: string;
  seed?: string;
  size?: keyof typeof SIZES;
  className?: string;
  ring?: boolean;
}) {
  const color = colorFromString(seed ?? name);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white",
        ring && "ring-2 ring-white",
        SIZES[size],
        className,
      )}
      style={{ background: color }}
      aria-hidden
      title={name}
    >
      {initials(name)}
    </span>
  );
}
