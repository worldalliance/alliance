import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";

/** Tailwind's `max-md`, the width `index.css`'s phone rules and the shell's classes switch on. */
export const usePhone = () => useMediaQuery("(width < 48rem)");
