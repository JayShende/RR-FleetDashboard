export interface VisibilityIntervalOptions {
  intervalMs: number;
  onTick: () => void;
  isVisible?: () => boolean;
  setIntervalFn?: typeof setInterval;
  clearIntervalFn?: typeof clearInterval;
}

export interface VisibilityIntervalController {
  start: () => void;
  stop: () => void;
  handleVisibilityChange: () => void;
}

/**
 * Runs `onTick` on a fixed interval while the document is visible.
 * Pauses while hidden and triggers one immediate tick when visibility returns.
 */
export function createVisibilityInterval(
  options: VisibilityIntervalOptions,
): VisibilityIntervalController {
  const {
    intervalMs,
    onTick,
    isVisible = () =>
      typeof document === "undefined" || document.visibilityState === "visible",
    setIntervalFn = setInterval,
    clearIntervalFn = clearInterval,
  } = options;

  let intervalId: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    if (intervalId !== undefined) {
      clearIntervalFn(intervalId);
      intervalId = undefined;
    }
  };

  const start = () => {
    stop();

    if (!isVisible()) {
      return;
    }

    intervalId = setIntervalFn(() => {
      if (isVisible()) {
        onTick();
      }
    }, intervalMs);
  };

  const handleVisibilityChange = () => {
    if (isVisible()) {
      onTick();
      start();
      return;
    }

    stop();
  };

  return {
    start,
    stop,
    handleVisibilityChange,
  };
}
