import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-slate-500 sm:flex-row">
        <p>
          <span className="font-semibold text-slate-700">{BRAND.name}</span> · {BRAND.tagline}
        </p>
        <p className="text-xs">Prototype · HKDSE English Paper 4 speaking practice</p>
      </div>
    </footer>
  );
}
