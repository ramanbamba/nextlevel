"use client";

// In-app notification scheduling via the Web Notifications API.
// Notifications are scheduled with setTimeout — they fire while the app
// is open in the browser / PWA. No server or push subscription needed.
// Permission is requested once; the browser remembers it.

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied")  return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

function fire(title: string, body: string, icon = "/icons/icon-192.png") {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon, silent: false });
  } catch {
    // Some browsers block Notification constructor in certain contexts — ignore.
  }
}

function msUntil(hour: number, minute = 0): number {
  const now = new Date();
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  return target.getTime() - now.getTime();
}

// Returns a cleanup function that cancels pending timers.
export function scheduleNotificationsForToday(isTrainingDay: boolean): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];

  function schedule(title: string, body: string, hour: number, minute = 0) {
    const delay = msUntil(hour, minute);
    if (delay > 0 && delay < 20 * 3600 * 1000) { // only within the next 20 h
      timers.push(setTimeout(() => fire(title, body), delay));
    }
  }

  // Morning rehab — 7:30 am every day
  schedule(
    "Morning rehab",
    "5 minutes: wrist circles, isometric hamstring, hip CARs, ankle mobility.",
    7, 30
  );

  // Collagen + Vit C — 45 min before training (assume 10 am default → 9:15 am)
  if (isTrainingDay) {
    schedule(
      "⚡ Collagen + Vitamin C",
      "Take 10–15g collagen + 500mg Vit C now. Training in ~45 minutes.",
      9, 15
    );
  }

  return () => timers.forEach(clearTimeout);
}
