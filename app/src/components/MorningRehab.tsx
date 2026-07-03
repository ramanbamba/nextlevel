"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { MORNING_REHAB } from "@/data/morningRehab";
import { motion, AnimatePresence } from "framer-motion";
import { Check, CheckCircle2, Sunrise } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptics } from "@/lib/haptics";

export default function MorningRehab() {
  const { rehabChecked, checkRehab, resetRehabIfNewDay } = useAppStore();
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    resetRehabIfNewDay();
  }, [resetRehabIfNewDay]);

  const checkedCount = Object.values(rehabChecked).filter(Boolean).length;
  const allDone = checkedCount >= MORNING_REHAB.length;

  useEffect(() => {
    if (allDone && checkedCount > 0) {
      haptics.success();
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [allDone, checkedCount]);

  return (
    <div className="p-5 space-y-6 pb-24">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
        <div className="flex justify-between items-end mb-2">
          <div>
            <p className="text-muted text-[13px] font-medium tracking-wide uppercase flex items-center gap-2 mb-1">
              <Sunrise size={16} className="text-lime" />
              Daily Protocol
            </p>
            <h1 className="font-syne text-[32px] font-extrabold text-text leading-tight">
              Morning<br/>Rehab
            </h1>
          </div>
          <div className="text-right">
            <span className={cn("font-syne text-[28px] font-bold", allDone ? "text-green" : "text-lime")}>
              {checkedCount}<span className="text-[18px] text-muted">/{MORNING_REHAB.length}</span>
            </span>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-surface2 rounded-full overflow-hidden mt-4">
          <motion.div 
            className={cn("h-full", allDone ? "bg-green" : "bg-lime")}
            initial={{ width: 0 }}
            animate={{ width: `${(checkedCount / MORNING_REHAB.length) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </motion.div>

      <AnimatePresence>
        {allDone && showCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className="rounded-[24px] p-6 text-center bg-green/10 border border-green/30 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-green/5 to-transparent pointer-events-none" />
            <motion.div 
              initial={{ rotate: -10, scale: 0.5 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="flex justify-center mb-3"
            >
              <div className="w-16 h-16 rounded-full bg-green/20 flex items-center justify-center">
                <CheckCircle2 size={32} className="text-green" />
              </div>
            </motion.div>
            <p className="text-green font-syne font-bold text-[22px] mb-1">Protocol Complete</p>
            <p className="text-green/80 text-[14px] font-medium">Tendons and joints prepped. Good work.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {MORNING_REHAB.map((item, index) => {
          const done = rehabChecked[item.id] ?? false;
          
          return (
            <motion.button
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              key={item.id}
              onClick={() => {
                if (!done) {
                  haptics.light();
                  checkRehab(item.id);
                }
              }}
              disabled={done}
              className={cn(
                "w-full rounded-[20px] p-5 text-left transition-all duration-300 border relative overflow-hidden group",
                done ? "bg-green/5 border-green/20 opacity-60" : "bg-surface border-border hover:border-lime/30 active:scale-95"
              )}
            >
              {done && (
                <motion.div 
                  layoutId="strikethrough"
                  className="absolute top-1/2 left-4 right-4 h-[1px] bg-green/30 -translate-y-1/2 pointer-events-none"
                />
              )}
              
              <div className="flex items-start gap-4 relative z-10">
                <div
                  className={cn(
                    "rounded-full flex items-center justify-center shrink-0 w-8 h-8 transition-colors duration-300 mt-1",
                    done ? "bg-green border-green" : "bg-surface2 border border-border group-hover:border-lime/50"
                  )}
                >
                  <motion.div
                    initial={false}
                    animate={{ scale: done ? 1 : 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <Check size={16} className="text-bg stroke-[3]" />
                  </motion.div>
                </div>
                
                <div className="flex-1">
                  <p className={cn(
                    "font-bold text-[16px] leading-tight mb-1 transition-colors",
                    done ? "text-green" : "text-text"
                  )}>
                    {item.name}
                  </p>
                  <p className="text-muted text-[12px] font-medium uppercase tracking-wider mb-2">
                    {item.sets} sets <span className="mx-1">·</span> {item.reps}
                  </p>
                  <p className={cn(
                    "text-[13px] leading-relaxed transition-colors",
                    done ? "text-muted/70" : "text-muted"
                  )}>
                    {item.notes}
                  </p>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
