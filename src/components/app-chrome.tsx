"use client";
import { usePathname } from "next/navigation";
import { SiteNav } from "./site-nav";
import { SiteFooter } from "./site-footer";

/** Wraps pages with nav + footer, except immersive routes (the exam room). */
export function AppChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  const immersive = path.startsWith("/room");

  if (immersive) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
