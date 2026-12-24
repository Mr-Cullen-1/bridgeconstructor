// Turns "say these speeches" into queues for the platform's `useAudio`. Pure, so it is easy to test.
export const NO_SPEECH = [];
// The platform restarts a queue only when it first sees an empty one, so every new line goes through an empty queue.
const RESET_MS = 30;
const browserTimers = { later: (fn, ms) => setTimeout(fn, ms), cancel: (handle) => clearTimeout(handle) };

export function makePlayer(setQueue, timers = browserTimers) {
  let timer = null, listener = null;
  const clear = () => {
    if (timer !== null) {
      timers.cancel(timer);
      timer = null;
    }
  };
  return {
    play(speechIds) {
      clear();
      setQueue(NO_SPEECH);
      timer = timers.later(() => {
        timer = null;
        setQueue(speechIds.map((speechId) => ({ speechId })));
      }, RESET_MS);
    },
    stop() {
      clear();
      setQueue(NO_SPEECH);
    },
    listen(next) { listener = next; },
    notify(playing) { listener?.(playing); },
    dispose() {
      clear();
      listener = null;
    },
  };
}
