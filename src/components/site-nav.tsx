"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AudioLines } from "lucide-react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import { buttonVariants } from "@/components/ui/button";

const LINKS = [
  { href: "/practice", label: "Practice" },
  { href: "/dashboard", label: "My progress" },
  { href: "/sessions", label: "Sessions" },
  { href: "/teacher", label: "Teacher" },
];

export function SiteNav() {
  const path = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm">
            <AudioLines className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">{BRAND.name}</span>
          <span className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:inline">
            DSE Paper 4
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = path === l.href || path.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/practice" className={cn(buttonVariants({ size: "sm" }))}>
            Start practice
          </Link>
        </div>
      </div>
    </header>
  );
}
