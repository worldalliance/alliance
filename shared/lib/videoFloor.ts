export enum VideoLayer {
  /** Never starts by itself, as in the admin panel and submitted answers. */
  Manual = "manual",
  Page = "page",
  /** A full-screen task flow, which covers the page's videos. */
  Flow = "flow",
}

export type VideoHolder = {
  id: symbol;
  layer: VideoLayer;
  playing: boolean;
  pause: () => void;
};

type Floor = { holder: VideoHolder | null; covers: number };

let floor: Floor = { holder: null, covers: 0 };
const listeners = new Set<() => void>();

function set(next: Floor) {
  floor = next;
  listeners.forEach((listener) => listener());
}

/** Which one video counts down or plays at a time, across the whole app. */
export const videoFloor = {
  get: () => floor,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** Hands the floor to a video, pausing the one that had it. */
  take: (holder: VideoHolder) => {
    const previous = floor.holder;
    set({ ...floor, holder });
    if (previous?.playing && previous.id !== holder.id) previous.pause();
  },
  paused: (id: symbol) => {
    const { holder } = floor;
    if (holder?.id === id && holder.playing) {
      set({ ...floor, holder: { ...holder, playing: false } });
    }
  },
  release: (id: symbol) => {
    if (floor.holder?.id === id) set({ ...floor, holder: null });
  },
  /** Silences the videos under a task flow until the returned function runs. */
  cover: () => {
    const { holder, covers } = floor;
    const hidden = holder !== null && holder.layer !== VideoLayer.Flow;
    set({ holder: hidden ? null : holder, covers: covers + 1 });
    if (hidden && holder.playing) holder.pause();
    return () => set({ ...floor, covers: floor.covers - 1 });
  },
};
