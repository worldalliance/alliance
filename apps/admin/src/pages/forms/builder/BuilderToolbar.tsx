import { useRef } from "react";
import { IssueTargetKind } from "../../../lib/formIssues";
import Badge from "../../../ui/Badge";
import Button, { ButtonVariant } from "../../../ui/Button";
import { cn } from "../../../ui/cn";
import { Kbd } from "../../../ui/Kbd";
import { Tabs, TabsList, TabsTab } from "../../../ui/Tabs";
import {
  useShowPane,
  WorkspacePane,
  WorkspaceToolbar,
} from "../../../ui/templates/Workspace";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../ui/Tooltip";
import { usePhone } from "../../../ui/usePhone";
import { useTabInView } from "../../../ui/useTabInView";
import { useBuilder } from "./BuilderContext";
import { issueLocation } from "./issues/IssueList";
import { IssuesButton } from "./IssuesButton";
import { LiveFormStatus } from "./LiveFormStatus";
import { SaveStatus } from "./SaveStatus";
import { FormEditor } from "./useFormBuilder";

const EDITOR_LABELS: Record<FormEditor, string> = {
  [FormEditor.Form]: "Form",
  [FormEditor.Shareable]: "Shareable text",
  [FormEditor.Outputs]: "Output views",
  [FormEditor.Aggregates]: "Aggregates",
  [FormEditor.Variables]: "Formulas",
  [FormEditor.Rows]: "Rows",
};

const EDITORS = Object.values(FormEditor);

/** What blocks saving, who a save reaches, and whether it's saved. */
function BuilderStatus() {
  const {
    schema,
    issues,
    goToIssue,
    sources,
    loadFailure,
    issueList,
    setIssueList,
    reach,
    saveStatus,
    saved: { isLoading },
  } = useBuilder();
  const showPane = useShowPane();
  return (
    <>
      <IssuesButton
        rows={issues.map((issue) => ({
          location: issueLocation(schema, issue.target),
          message: issue.message,
          onGo:
            issue.target.kind === IssueTargetKind.Form
              ? null
              : () => {
                  goToIssue(issue);
                  showPane(WorkspacePane.Main);
                },
        }))}
        sources={sources}
        loadFailure={loadFailure}
        loading={isLoading}
        open={issueList !== null}
        gate={issueList?.gate ?? null}
        onOpenChange={(open) => setIssueList(open ? { gate: null } : null)}
      />
      <LiveFormStatus reach={reach} />
      <SaveStatus status={saveStatus} />
    </>
  );
}

/** In the toolbar, or on a phone beside the switch between panes. */
export function SaveButton() {
  const {
    requestSave,
    save: { isSaving },
    saved: { isLoading },
    props: { displayOnly },
  } = useBuilder();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant={ButtonVariant.Primary}
            size="small"
            busy={isSaving}
            disabled={isLoading}
            onClick={requestSave}
          >
            {displayOnly ? "Save content" : "Save form"}
          </Button>
        }
      />
      <TooltipContent>
        <Kbd>⌘S</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}

/** Across the builder: its editors, its status, and Save. */
export function BuilderToolbar() {
  const {
    schema,
    activeEditor,
    setActiveEditor,
    saved: { isLoading },
    props: { displayOnly },
  } = useBuilder();
  const phone = usePhone();
  const tabsRef = useRef<HTMLDivElement>(null);
  useTabInView(tabsRef, activeEditor);
  const formulas = schema.variables?.length ?? 0;
  const hideCount = isLoading || formulas === 0;

  return (
    <WorkspaceToolbar>
      {!displayOnly && (
        <Tabs
          value={activeEditor}
          onValueChange={(editor: FormEditor) => setActiveEditor(editor)}
          className="min-w-0 flex-1"
        >
          <TabsList ref={tabsRef} aria-label="Editors" className="shadow-none">
            {EDITORS.map((editor) => (
              <TabsTab key={editor} value={editor} className="h-14 max-md:h-11">
                {EDITOR_LABELS[editor]}
                {editor === FormEditor.Variables && (
                  // Laid out with no formulas and while loading, so the count landing moves no tab.
                  <span
                    aria-hidden={hideCount}
                    className={cn("flex", hideCount && "invisible")}
                  >
                    <Badge>{formulas}</Badge>
                  </span>
                )}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <BuilderStatus />
        {(!phone || displayOnly) && <SaveButton />}
      </div>
    </WorkspaceToolbar>
  );
}
