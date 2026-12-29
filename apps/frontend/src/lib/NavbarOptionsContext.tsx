import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface NavbarOptions {
  whiteBackground?: boolean;
  noBorder?: boolean;
  /** Collapses the side nav to its icons and hides search and notifications. */
  immersive?: boolean;
}

interface NavbarOptionsContextValue {
  options: NavbarOptions;
  setOptions: (opts: Partial<NavbarOptions>) => void;
}

export const NavbarOptionsContext = createContext<
  NavbarOptionsContextValue | undefined
>(undefined);

export function NavbarOptionsProvider({ children }: { children: ReactNode }) {
  const [options, setOptionsState] = useState<NavbarOptions>({});

  const setOptions = useCallback((opts: Partial<NavbarOptions>) => {
    setOptionsState((prev) => ({ ...prev, ...opts }));
  }, []);

  const value = useMemo(() => ({ options, setOptions }), [options, setOptions]);

  return (
    <NavbarOptionsContext.Provider value={value}>
      {children}
    </NavbarOptionsContext.Provider>
  );
}

export function useNavbarOptions(opts: NavbarOptions) {
  const setOptions = useContext(NavbarOptionsContext)?.setOptions;

  useEffect(() => {
    if (!setOptions) {
      return;
    }
    setOptions({
      whiteBackground: opts.whiteBackground,
      noBorder: opts.noBorder,
    });
    return () => setOptions({ whiteBackground: false, noBorder: false });
  }, [opts.whiteBackground, opts.noBorder, setOptions]);
}

export function useImmersiveNavbar({
  immersive,
  panelUp,
}: {
  immersive: boolean;
  /** Whether a full-screen panel covers the page, which outlasts the nav's own immersive mode while the flow closes. */
  panelUp: boolean;
}) {
  const setOptions = useContext(NavbarOptionsContext)?.setOptions;

  useEffect(() => {
    if (!setOptions || !immersive) return;
    setOptions({ immersive: true });
    return () => setOptions({ immersive: false });
  }, [immersive, setOptions]);

  useEffect(() => {
    if (!panelUp) return;
    // A fixed panel can't cover the root's reserved scrollbar gutter, and the
    // page behind it must not scroll under it.
    document.documentElement.dataset.flowPanel = "";
    return () => {
      delete document.documentElement.dataset.flowPanel;
    };
  }, [panelUp]);
}

/** Whether the nav is immersive. */
export function useImmersiveChrome() {
  const options = useContext(NavbarOptionsContext)?.options;
  return { immersive: options?.immersive ?? false };
}
