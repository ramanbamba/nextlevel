"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  onDismiss: () => void;
  protocol: string;
}

export default function PainProtocolModal({ onDismiss, protocol }: Props) {
  const [isHolding, setIsHolding] = useState(false);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 bg-black/90 backdrop-blur-md">
      <motion.div
        initial={{ y: 50, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className="w-full max-w-[430px] rounded-3xl p-6 space-y-6 bg-surface border-2 border-red shadow-[0_0_40px_rgba(232,64,64,0.2)] relative overflow-hidden"
      >
        <div className="absolute -top-10 -right-10 opacity-5">
          <ShieldAlert size={200} className="text-red" />
        </div>

        <div className="relative z-10 flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-red/10 flex items-center justify-center mb-2 animate-pulse">
            <AlertTriangle size={32} className="text-red" />
          </div>
          
          <p className="text-red text-[11px] font-bold uppercase tracking-[0.2em]">Medical Constraint</p>
          <h2 className="font-syne text-[26px] font-extrabold text-white leading-tight">
            Pain Threshold<br/>Breached
          </h2>
        </div>

        <div className="relative z-10 bg-red/10 border border-red/20 rounded-2xl p-5">
          <p className="text-text text-[15px] leading-relaxed text-center font-medium">
            {protocol}
          </p>
        </div>

        <div className="relative z-10 pt-2">
          <button
            onPointerDown={() => setIsHolding(true)}
            onPointerUp={() => {
              setIsHolding(false);
              onDismiss();
            }}
            onPointerLeave={() => setIsHolding(false)}
            className={cn(
              "w-full rounded-2xl font-bold transition-all duration-300 min-h-[56px] text-[16px] flex items-center justify-center gap-2",
              isHolding ? "bg-red/80 text-white scale-95" : "bg-red text-white"
            )}
          >
            I understand. Adjusting Load.
          </button>
          <p className="text-center text-muted text-[11px] mt-4 uppercase tracking-[0.1em]">
            Ego is not your amigo
          </p>
        </div>
      </motion.div>
    </div>
  );
}
