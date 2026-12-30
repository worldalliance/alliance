import {
  createContext,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useState,
} from "react";
import { cn } from "../cn";
import { ViewSwitch } from "./List";

export enum WorkspacePane {
  Navigator = "navigator",
  Main = "main",
  Inspector = "inspector",
}

const ShowPaneContext = createContext<(pane: WorkspacePane) => void>(() => {});

/**
 * Brings a pane to the front in a frame too narrow for all of them, for an
 * action whose result is in another pane. Where they are side by side it does
 * nothing.
 */
export const useShowPane = () => useContext(ShowPaneContext);

const PANE = "scrollbar-stable flex flex-col overflow-x-hidden overflow-y-auto";

// Laid out while hidden, so a graph keeps its size and a pane can be scrolled
// to a selection before it shows.
const paneClass = (shown: boolean) =>
  shown
    ? "@max-4xl:min-w-0 @max-4xl:flex-1 @max-4xl:border-x-0"
    : "@max-4xl:invisible @max-4xl:absolute @max-4xl:inset-0 @max-4xl:w-full";

/**
 * Up to three panes that scroll separately under an optional toolbar. Use it
 * as the body of a `Page` with `fill`. Each pane keeps its width whatever it
 * holds, so selecting something never moves the others: render the inspector
 * even when nothing is selected, saying what to select. The refs reach each
 * pane's scrolling element.
 *
 * In a frame too narrow for the panes side by side, such as a phone, one shows
 * at a time under a switch between them.
 */
export function Workspace({
  labels,
  startPane = WorkspacePane.Main,
  startKey,
  switchAside,
  toolbar,
  navigator,
  inspector,
  children,
  navigatorRef,
  canvasRef,
  inspectorRef,
}: {
  /** What each pane is called in the narrow frame's switch. */
  labels: { [WorkspacePane.Main]: string } & Partial<
    Record<WorkspacePane, string>
  >;
  /** The pane a narrow frame shows first. */
  startPane?: WorkspacePane;
  /** A narrow frame returns to `startPane` when this changes, such as the open record's id. */
  startKey?: string;
  /** Beside a narrow frame's switch, for what a phone's toolbar has no room for. */
  switchAside?: ReactNode;
  toolbar?: ReactNode;
  /** Left pane: an outline or a thread list. */
  navigator?: ReactNode;
  /** Right pane: properties of the selection, or context. */
  inspector?: ReactNode;
  /** The canvas: the thing being worked on. */
  children: ReactNode;
  navigatorRef?: Ref<HTMLDivElement>;
  canvasRef?: Ref<HTMLDivElement>;
  inspectorRef?: Ref<HTMLDivElement>;
}) {
  const [chosen, setChosen] = useState({ pane: startPane, key: startKey });
  const showPane = useCallback(
    (pane: WorkspacePane) => setChosen({ pane, key: startKey }),
    [startKey],
  );
  const present: Record<WorkspacePane, boolean> = {
    [WorkspacePane.Navigator]: navigator !== undefined,
    [WorkspacePane.Main]: true,
    [WorkspacePane.Inspector]: inspector !== undefined,
  };
  const panes = Object.values(WorkspacePane).filter((pane) => present[pane]);
  const wanted = chosen.key === startKey ? chosen.pane : startPane;
  const shown = present[wanted] ? wanted : WorkspacePane.Main;
  return (
    <ShowPaneContext value={showPane}>
      <div
        data-workspace=""
        className={cn(
          "mt-3 flex min-h-0 flex-1 flex-col border-t border-line",
          // A banner's own bottom border is the seam, so a gap and a second line under it would sit 12 px apart.
          "[.page-banner:not(:empty)~*>&]:mt-0 [.page-banner:not(:empty)~*>&]:border-t-0",
        )}
      >
        {toolbar}
        {(panes.length > 1 || switchAside) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface px-card py-2 @4xl:hidden">
            {panes.length > 1 && (
              <ViewSwitch
                label="Pane"
                items={panes.map((id) => {
                  const label = labels[id];
                  if (label === undefined) {
                    throw new Error(`Workspace: no label for the ${id} pane`);
                  }
                  return { id, label };
                })}
                value={shown}
                onChange={showPane}
              />
            )}
            {switchAside && (
              <div className="ml-auto flex items-center gap-2">
                {switchAside}
              </div>
            )}
          </div>
        )}
        <div className="relative flex min-h-0 flex-1">
          {navigator !== undefined && (
            <div
              ref={navigatorRef}
              className={cn(
                PANE,
                "w-72 shrink-0 border-r border-line bg-canvas",
                paneClass(shown === WorkspacePane.Navigator),
              )}
            >
              {navigator}
            </div>
          )}
          <div
            ref={canvasRef}
            className={cn(
              PANE,
              "min-w-0 flex-1",
              paneClass(shown === WorkspacePane.Main),
            )}
          >
            {children}
          </div>
          {inspector !== undefined && (
            <div
              ref={inspectorRef}
              className={cn(
                PANE,
                "w-80 shrink-0 border-l border-line bg-canvas",
                paneClass(shown === WorkspacePane.Inspector),
              )}
            >
              {inspector}
            </div>
          )}
        </div>
      </div>
    </ShowPaneContext>
  );
}

/** Across the top of a Workspace: mode switches, the save state, the primary action. */
export function WorkspaceToolbar({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface px-card max-md:min-h-0">
      {children}
    </div>
  );
}

/**
 * A pane's title row. It stays put while the pane scrolls and is one line
 * whatever the title's length. `leading` sits before the title, such as an
 * icon button back to the selection's parent. `action` takes several controls and lays them in a row at the right.
 */
export function PaneHeader({
  title,
  leading,
  action,
  className,
}: {
  title: string;
  leading?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky top-0 flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-inherit px-card",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {leading}
        <h2 className="min-w-0 truncate font-semibold" title={title}>
          {title}
        </h2>
      </div>
      {action !== undefined && (
        <div className="flex shrink-0 items-center gap-2">{action}</div>
      )}
    </div>
  );
}
