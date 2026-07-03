"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import { ArrowRight, Calendar, Flame, ShieldAlert, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OnboardingView() {
  const { onboardUser, setWhyAnchor } = useAppStore();
  const [step, setStep] = useState(1);
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [why, setWhy] = useState("");

  const handleComplete = () => {
    if (why.trim()) setWhyAnchor(why);
    onboardUser(startDate);
  };

  return (
    <div className="fixed inset-0 bg-bg z-[100] flex flex-col justify-between p-6 pb-12 overflow-hidden">
      {/* Background Effect */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-lime opacity-5 blur-[100px] rounded-full pointer-events-none -mr-32 -mt-32" />

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col justify-center max-w-[400px] mx-auto w-full relative z-10"
          >
            <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mb-8">
              <Flame size={32} className="text-lime" />
            </div>
            <h1 className="font-syne text-[42px] font-extrabold text-text leading-[1.1] tracking-tight mb-4">
              8 Weeks of<br/>
              <span className="text-lime">Discipline.</span>
            </h1>
            <p className="text-muted text-[16px] leading-relaxed mb-8">
              This is not a casual tracker. This is a medical-grade protocol designed to rebuild your foundation. 
              No skipped days. No ego lifting.
            </p>
            <div className="space-y-4 bg-surface/50 p-5 rounded-2xl border border-border">
              <div className="flex items-start gap-3">
                <ShieldAlert size={18} className="text-orange shrink-0 mt-0.5" />
                <p className="text-[13px] text-text font-medium leading-relaxed">
                  You are recovering from injury. Form and tempo are your only metrics. Weight is irrelevant.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col justify-center max-w-[400px] mx-auto w-full relative z-10"
          >
            <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mb-8">
              <Calendar size={32} className="text-lime" />
            </div>
            <h1 className="font-syne text-[36px] font-extrabold text-text leading-[1.1] tracking-tight mb-4">
              Establish<br/>
              <span className="text-lime">Day One.</span>
            </h1>
            <p className="text-muted text-[16px] leading-relaxed mb-8">
              The 8-week timeline begins on the date you select. The protocol will automatically sync your Push, Pull, and Rest days relative to this date.
            </p>

            <div className="space-y-4">
              <button
                onClick={() => setStartDate(new Date().toISOString().slice(0, 10))}
                className={cn(
                  "w-full text-left p-5 rounded-[20px] border transition-all",
                  startDate === new Date().toISOString().slice(0, 10)
                    ? "bg-lime/10 border-lime"
                    : "bg-surface border-border hover:border-lime/50"
                )}
              >
                <p className="font-bold text-[16px] text-text mb-1">Start Today</p>
                <p className="text-muted text-[13px]">{new Date().toISOString().slice(0, 10)}</p>
              </button>
              
              <div className="p-5 rounded-[20px] border bg-surface border-border flex flex-col">
                <label className="font-bold text-[16px] text-text mb-1">Custom Start Date</label>
                <p className="text-muted text-[13px] mb-4">Select a specific date to begin the cycle.</p>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-surface2 text-text font-medium text-[16px] p-4 rounded-xl outline-none border border-border focus:border-lime"
                  required
                />
              </div>
            </div>
          </motion.div>
        )}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col justify-center max-w-[400px] mx-auto w-full relative z-10"
          >
            <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mb-8">
              <Heart size={32} className="text-lime" />
            </div>
            <h1 className="font-syne text-[36px] font-extrabold text-text leading-[1.1] tracking-tight mb-4">
              One<br/>
              <span className="text-lime">Sentence.</span>
            </h1>
            <p className="text-muted text-[16px] leading-relaxed mb-8">
              On the hardest days — when you don&apos;t feel like showing up — this is what the app will show you. What&apos;s actually driving you back?
            </p>
            <textarea
              value={why}
              onChange={e => setWhy(e.target.value)}
              placeholder="e.g. I want to feel strong again before the year is out."
              rows={3}
              className="w-full bg-surface border border-border focus:border-lime text-text font-medium text-[16px] p-4 rounded-2xl outline-none resize-none placeholder:text-muted/50 leading-relaxed transition-colors"
            />
            <p className="text-muted text-[12px] mt-2 text-right">{why.length}/120</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pt-8 max-w-[400px] mx-auto w-full relative z-10">
        <button
          onClick={() => {
            if (step === 1) setStep(2);
            else if (step === 2) setStep(3);
            else handleComplete();
          }}
          className="w-full rounded-[24px] font-bold bg-lime text-bg min-h-[64px] text-[18px] flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-[0_0_30px_rgba(200,241,53,0.3)]"
        >
          {step === 1 ? "I Understand" : step === 2 ? "Next" : "Commit to Protocol"}
          <ArrowRight size={20} />
        </button>
        {step === 3 && (
          <button
            onClick={handleComplete}
            className="w-full mt-3 text-muted text-[14px] font-medium py-2"
          >
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
}
