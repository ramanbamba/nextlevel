"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import TodayView from "@/components/home/TodayView";
import OnboardingView from "@/components/onboarding/OnboardingView";

export default function HomeWrapper() {
  const [isMounted, setIsMounted] = useState(false);
  const { hasOnboarded } = useAppStore();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null; // Avoid hydration mismatch

  if (!hasOnboarded) {
    return <OnboardingView />;
  }

  return <TodayView />;
}
