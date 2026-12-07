import { href } from "react-router";

export const WALKTHROUGH_PARAM = "walkthrough";

/** Present only on the hop out of sign-up, which plays the white intro. */
export const TOUR_INTRO_PARAM = "intro";

/** Goes on the open task on the tasks page, as `data-walkthrough`. */
export const FIRST_TASK_ANCHOR = "current-task";

export const WALKTHROUGH_PATH = href("/tasks");

export const DIALOGUE_SHADOW = "shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]";

export function walkthroughStartHref(): string {
  return `${WALKTHROUGH_PATH}?${WALKTHROUGH_PARAM}=1&${TOUR_INTRO_PARAM}=1`;
}
