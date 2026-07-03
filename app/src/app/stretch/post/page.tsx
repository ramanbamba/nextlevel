"use client";

import { useAppStore } from "@/store/useAppStore";
import { getProgramDay } from "@/lib/getProgramDay";
import { STRETCH_SEQUENCES } from "@/data/stretches/sequences";
import { getStretchesByIds } from "@/lib/getStretchingEmphasis";
import { TrainingDay } from "@/data/types";
import StretchSequence from "@/components/stretch/StretchSequence";

export default function PostStretchPage() {
  const { programStartDate } = useAppStore();
  const day = getProgramDay(programStartDate) as TrainingDay;
  const ids = STRETCH_SEQUENCES[day].post;
  const stretches = getStretchesByIds(ids);

  return <StretchSequence stretches={stretches} sessionType="post" trainingDay={day} />;
}
