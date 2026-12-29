import { createContext, useContext } from "react";

/** Set by the shell, which owns the palette. */
export const OpenPaletteContext = createContext<() => void>(() => {});

/** Opens "All pages and search", for a page that offers search in its body. */
export const useOpenPalette = () => useContext(OpenPaletteContext);
