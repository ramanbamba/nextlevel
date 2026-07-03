"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ClipboardList, Play, BarChart2, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/stretch", label: "Stretch", icon: Flame },
  { href: "/session", label: "Train", icon: Play },
  { href: "/program", label: "Program", icon: ClipboardList },
  { href: "/log", label: "Log", icon: BarChart2 },
];

import { useAppStore } from "@/store/useAppStore";

export default function BottomNav() {
  const pathname = usePathname();
  const { hasOnboarded } = useAppStore();

  if (!hasOnboarded) return null;

  return (
    <nav
      className={cn(
        "fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2 flex border-t border-border bg-surface/80 backdrop-blur-md z-50",
        "pb-[env(safe-area-inset-bottom)]"
      )}
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex-1 flex flex-col items-center justify-center gap-1 py-3 min-h-[64px] transition-colors duration-200",
              active ? "text-lime" : "text-muted hover:text-text/70"
            )}
          >
            {active && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-lime rounded-b-full shadow-[0_0_8px_rgba(200,241,53,0.6)]" />
            )}
            <Icon 
              size={22} 
              strokeWidth={active ? 2.5 : 2} 
              className={cn("transition-transform duration-300", active ? "scale-110" : "scale-100")} 
            />
            <span className="text-[10px] font-semibold tracking-wide uppercase">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
