import { useEffect, useState } from "react";

// A stand-in for the platform's `@lesson/runtime` in tests: records every queue and "plays" it for a moment.
const probe = () => (window.__platform ??= { queues: [], ready: 0 });

export function useAudio(queue) {
  const [isPlaying, setPlaying] = useState(false);
  const key = queue.map((entry) => entry.speechId).join(",");
  useEffect(() => {
    if (!key) {
      setPlaying(false);
      return undefined;
    }
    probe().queues.push(key.split(","));
    setPlaying(true);
    const id = setTimeout(() => setPlaying(false), 120);
    return () => clearTimeout(id);
  }, [key]);
  return { isPlaying, muted: false, toggleMute() {} };
}
export function useLessonPerf() {
  return { markFirstScreenReady() { probe().ready += 1; } };
}
