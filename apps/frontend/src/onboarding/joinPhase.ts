export enum JoinPhase {
  Idle = "idle",
  Leaving = "leaving",
  /** Leaving for the first-task tour, whose box the panel shrinks into. */
  LeavingToTour = "leaving_to_tour",
}

export const PANEL_FADE_MS = 300;
