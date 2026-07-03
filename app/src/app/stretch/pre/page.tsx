"use client";

import { useAppStore } from "@/store/useAppStore";
import { getProgramDay } from "@/lib/getProgramDay";
import { STRETCH_SEQUENCES } from "@/data/stretches/sequences";
import { getStretchesByIds } from "@/lib/getStretchingEmphasis";
import { TrainingDay } from "@/data/types";
import StretchSequence from "@/components/stretch/StretchSequence";

export default function PreStretchPage() {
  const { programStartDate } = useAppStore();
  const day = getProgramDay(programStartDate) as TrainingDay;
  const ids = STRETCH_SEQUENCES[day].pre;
  const stretches = getStretchesByIds(ids);

  if (stretches.length === 0) {
    return (
      <div className="p-5 pt-12 text-center space-y-3">
        <p className="font-syne text-[24px] font-bold">No pre-workout stretches</p>
        <p className="text-muted">Today is a rest day — head to the full mobility session instead.</p>
      </div>
    );
  }

  return <StretchSequence stretches={stretches} sessionType="pre" trainingDay={day} />;
}
