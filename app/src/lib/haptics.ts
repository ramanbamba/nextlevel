"use client";

export const haptics = {
  light: () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
  },
  success: () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      // Short double pulse
      navigator.vibrate([15, 60, 15]);
    }
  },
  warning: () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      // Aggressive stutter
      navigator.vibrate([40, 40, 40, 40, 40]);
    }
  }
};
