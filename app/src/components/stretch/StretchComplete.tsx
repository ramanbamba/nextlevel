"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { StretchSessionType } from "@/store/slices/stretching";
import { CheckCircle2 } from "lucide-react";

interface Props {
  sessionType: StretchSessionType;
  count: number;
  total: number;
}

const NEXT_STEP: Record<StretchSessionType, { label: string; href: string }> = {
  pre: { label: "Start Training →", href: "/session" },
  post: { label: "Back to Today", href: "/" },
  standalone: { label: "Back to Today", href: "/" },
};

const MESSAGES: Record<StretchSessionType, string> = {
  pre: "Body primed. Joints lubricated. Now go lift.",
  post: "Cool-down done. Tissue is cooling and lengthening. Good work.",
  standalone: "Full mobility session complete. That's what consistency looks like.",
};

export default function StretchComplete({ sessionType, count, total }: Props) {
  const next = NEXT_STEP[sessionType];

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 space-y-6 text-center">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.4 }}
        className="w-20 h-20 rounded-full bg-green/10 flex items-center justify-center"
      >
        <CheckCircle2 size={40} className="text-green" />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <p className="text-green text-[11px] font-bold uppercase tracking-widest mb-2">Session Complete</p>
        <h1 className="font-syne text-[32px] font-extrabold leading-tight">
          {count}/{total} stretches
        </h1>
        <p className="text-muted text-[14px] mt-3 leading-relaxed max-w-[280px] mx-auto">
          {MESSAGES[sessionType]}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="w-full space-y-3"
      >
        <Link
          href={next.href}
          className="block w-full rounded-2xl font-bold min-h-[56px] flex items-center justify-center text-[16px]"
          style={{ background: "var(--lime)", color: "#0c0c0b" }}
        >
          {next.label}
        </Link>
        <Link
          href="/stretch"
          className="block w-full rounded-2xl font-semibold min-h-[48px] flex items-center justify-center text-[14px]"
          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--muted)" }}
        >
          Stretch Hub
        </Link>
      </motion.div>
    </div>
  );
}
