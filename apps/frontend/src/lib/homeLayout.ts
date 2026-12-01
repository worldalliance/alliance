/**
 * The tasks page's columns, which the top bar's search lines up with. Tailwind
 * needs the 1150px breakpoint spelled out in each class.
 */
export const HOME_SIDEBAR_QUERY = "(min-width: 1150px)";

export const HOME_SIDEBAR_WIDTH = 380;
/** Leaves out `HOME_SIDEBAR_WIDTH`, where the sidebar shows. */
export const HOME_SIDEBAR_PADDING = "min-[1150px]:pr-[380px]";

/** Wraps the main column, so its side padding stays while it is full width. */
export const HOME_COLUMN_PADDING = "px-4";
export const HOME_COLUMN = "mx-auto max-w-3xl";
