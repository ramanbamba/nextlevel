"use client";

import { useAppStore } from "@/store/useAppStore";
import { getProgramDay } from "@/lib/getProgramDay";
import { STRETCH_SEQUENCES } from "@/data/stretches/sequences";
import { getStretchesByIds } from "@/lib/getStretchingEmphasis";
import StretchSequence from "@/components/stretch/StretchSequence";

export default function StandaloneStretchPage() {
  const { programStartDate } = useAppStore();
  // Standalone always uses the rest-day full sequence
  const ids = STRETCH_SEQUENCES["rest"].post;
  const stretches = getStretchesByIds(ids);

  return <StretchSequence stretches={stretches} sessionType="standalone" trainingDay="rest" />;
}
