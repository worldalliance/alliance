/** How far up, in finger travel, a drag must go before letting go opens the task. */
export const DRAG_OPENS_PX = 110;
/** An upward flick this fast opens the task from a shorter drag. */
const FLICK_OPENS_PX_PER_S = 700;
const FLICK_MIN_PX = 16;

/** Whether a drag of the card that ended opens what it leads to. One the system cancelled, or that never became a drag, wasn't `released`. */
export const opensOnRelease = (drag: {
  released: boolean;
  travel: number;
  velocity: number;
}) => {
  "worklet";
  const { released, travel, velocity } = drag;
  return (
    released &&
    (travel <= -DRAG_OPENS_PX ||
      (travel <= -FLICK_MIN_PX && velocity <= -FLICK_OPENS_PX_PER_S))
  );
};
