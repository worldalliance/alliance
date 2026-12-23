import { type FormSchema } from "@alliance/common/forms/form-schema";
import { computeActiveUserKey } from "@alliance/shared/formrenderer";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  KeepDrawn,
  useDrawnCopy,
  useHoldsDrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import {
  KORA_INTRO_BACK,
  KORA_INTRO_PAGES,
  KORA_VIDEO_ID,
  KoraIntroMedia,
} from "@alliance/shared/lib/koraIntro";
import { showsBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import { KoraFormStatus, useKoraForm } from "@alliance/shared/lib/useKoraForm";
import FormPage from "@alliance/sharedweb/forms/FormPage";
import AppMarkdownWrapper from "@alliance/sharedweb/ui/AppMarkdownWrapper";
import { ImageLightboxModal } from "@alliance/sharedweb/ui/ImageLightbox";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import projectOverview from "../assets/kora-project-overview.png";
import { useAuth } from "../lib/AuthContext";
import { YouTubeEmbed } from "./AllianceIntroYouTubeEmbed";
import LoadFailed from "./LoadFailed";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage } from "./taskflow/TaskFlowScreen";
import {
  KoraIntroStatus,
  useKoraIntroPages,
  type KoraFormIntroPage,
  type KoraIntroPages,
} from "./useKoraIntroPages";

export { KORA_INTRO_BACK };

/** The name the page a Kora review opens on is kept under with `KeepDrawn`. */
export const koraPageName = (actionId: number) => `kora-${actionId}`;

export const KORA_INTRO_LOAD_FAILED = "We couldn’t load the introduction.";

function ProjectOverview() {
  const [enlarged, setEnlarged] = useState(false);
  const descriptionId = useId();
  return (
    <>
      <button
        type="button"
        className="block w-full cursor-zoom-in"
        aria-label="Enlarge the project overview"
        aria-describedby={descriptionId}
        onClick={() => setEnlarged(true)}
      >
        <img
          src={projectOverview}
          alt=""
          width={2400}
          height={1015}
          className="h-auto w-full"
        />
      </button>
      <p id={descriptionId} className="sr-only">
        Project overview. Step 1: Volunteers will read scenarios that simulate a
        child or teenager talking to a chatbot. Step 2: Volunteers will rate
        scenarios as ‘safe’ or ‘unsafe’. Step 3: KORA will use feedback to
        improve their benchmarks to reflect what the public believes to be safe.
        Step 4: Leading AI labs such as Mistral (EU) will use these benchmarks
        to evaluate their new chatbot models.
      </p>
      <ImageLightboxModal
        src={enlarged ? projectOverview : null}
        onClose={() => setEnlarged(false)}
      />
    </>
  );
}

function Media({ media }: { media: KoraIntroMedia }) {
  switch (media) {
    case KoraIntroMedia.Video:
      return (
        <YouTubeEmbed videoId={KORA_VIDEO_ID} title="KORA introduction video" />
      );
    case KoraIntroMedia.Overview:
      return <ProjectOverview />;
    case KoraIntroMedia.None:
      return null;
    default:
      throw new Error(`unknown media: ${media satisfies never}`);
  }
}

type IntroPage = { key: string; content: ReactNode };

const BUILT_IN_PAGES: IntroPage[] = KORA_INTRO_PAGES.map((page) => ({
  key: page.title,
  content: (
    <>
      <h1 className="mt-2 mb-4 text-3xl font-semibold text-zinc-900">
        {page.title}
      </h1>
      {page.before && (
        <AppMarkdownWrapper
          markdownContent={page.before}
          className="mb-6 text-zinc-900"
        />
      )}
      <Media media={page.media} />
      <AppMarkdownWrapper
        markdownContent={page.after}
        className="mt-6 text-zinc-900"
      />
    </>
  ),
}));

const NO_VARIABLES: ReadonlyMap<string, string> = new Map();

// The intro loads no variables, previous answers or location to show; the admin
// Form tab warns about blocks that need them.
const formIntroPage = (params: {
  page: KoraFormIntroPage;
  activeUserKey: string | undefined;
}): IntroPage => ({
  key: params.page.id,
  content: (
    <div className="mt-2 space-y-6">
      <FormPage
        elements={params.page.blocks}
        activeUserKey={params.activeUserKey}
        isElementCurrentlyVisible={params.page.isVisible}
        variableValues={NO_VARIABLES}
        blockProps={{}}
        fieldRef={() => () => {}}
        renderField={() => null}
      />
    </div>
  ),
});

const koraIntroSeen = (seenKey: string) =>
  localStorage.getItem(seenKey) !== null;

/**
 * The Kora intro pages until the reader has seen them, then `children`, which can open them again.
 * `children` stay mounted while the intro shows, so a review keeps its unsaved answers.
 */
export default function KoraIntroGate({
  seenKey,
  introActionId,
  children,
}: {
  seenKey: string;
  /** The action whose task form is the intro when it has display blocks; null for the built-in pages. */
  introActionId: number | null;
  children: (intro: {
    open: boolean;
    /** Whether the reader has been through its pages, now or before. */
    seen: boolean;
    show: () => void;
    /** Whether to hide the Info button `show` backs, while the intro is loading or has no page for the reader. */
    infoHidden: boolean;
  }) => ReactNode;
}) {
  const [seen, setSeen] = useState(() => koraIntroSeen(seenKey));
  const [open, setOpen] = useState(!seen);
  const [opens, setOpens] = useState(0);
  const [hasPages, setHasPages] = useState<boolean | null>(
    introActionId === null ? true : null,
  );
  // Once seen, a review opens on its loading page whatever the intro has.
  useHoldsDrawnCopy(open && hasPages === null);
  const ref = useRef<HTMLDivElement>(null);
  const drawnCopy = useDrawnCopy() !== null;
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLElement>("[data-kora-info]")?.focus(),
    );
  }, []);
  const done = useCallback(() => {
    if (!drawnCopy) localStorage.setItem(seenKey, "true");
    setSeen(true);
    close();
  }, [seenKey, drawnCopy, close]);
  return (
    <>
      {introActionId === null ? (
        open && <IntroPages pages={BUILT_IN_PAGES} onDone={done} />
      ) : (
        <ActionIntroPages
          // Remounted on each open, so the pages come from conditions read since, or show why they couldn't be.
          key={opens}
          actionId={introActionId}
          open={open}
          onDone={done}
          onClose={close}
          onPagesKnown={setHasPages}
        />
      )}
      <div ref={ref} className={open ? "hidden" : "contents"}>
        {children({
          open,
          seen,
          show: () => {
            setOpens(opens + 1);
            setOpen(true);
          },
          infoHidden: hasPages !== true,
        })}
      </div>
    </>
  );
}

type ActionIntroProps = {
  open: boolean;
  /** Called once the reader finishes or closes the pages. */
  onDone: () => void;
  /** Called when they close the intro with no page shown, so it opens again next time. */
  onClose: () => void;
  /** Called with whether the intro has a page for the reader, null while that's loading. */
  onPagesKnown: (hasPages: boolean | null) => void;
};

/** Loads while closed too, so the gate knows whether the intro has a page to reopen. */
function ActionIntroPages({
  actionId,
  open,
  onDone,
  onClose,
  onPagesKnown,
}: ActionIntroProps & { actionId: number }) {
  const koraForm = useKoraForm(actionId);
  const [attempt, setAttempt] = useState(0);
  const { status } = koraForm;
  const builtIn = showsBuiltInIntro(koraForm) === true;
  const settledHere = builtIn || status === KoraFormStatus.Failed;
  useEffect(() => {
    if (settledHere) onPagesKnown(true);
  }, [settledHere, onPagesKnown]);
  const builtInPages = open && (
    <KeepDrawn name={koraPageName(actionId)} ready>
      <IntroPages pages={BUILT_IN_PAGES} onDone={onDone} />
    </KeepDrawn>
  );
  switch (status) {
    case KoraFormStatus.Loading:
      return open && <IntroLoading onClose={onClose} />;
    case KoraFormStatus.NoForm:
      return builtInPages;
    case KoraFormStatus.Failed:
      return (
        open && (
          <KeepDrawn name={koraPageName(actionId)} ready>
            <IntroLoadFailed
              onClose={onClose}
              onRetry={koraForm.retry}
              retrying={koraForm.retrying}
            />
          </KeepDrawn>
        )
      );
    case KoraFormStatus.Ready:
      return builtIn ? (
        builtInPages
      ) : (
        <FormIntroPages
          key={attempt}
          actionId={actionId}
          schema={koraForm.schema}
          open={open}
          onDone={onDone}
          onClose={onClose}
          onPagesKnown={onPagesKnown}
          onRetry={() => setAttempt(attempt + 1)}
        />
      );
    default:
      throw new Error(`unknown status: ${status satisfies never}`);
  }
}

/** Null while loading. A failed load counts as having pages, so Info can show its retry. */
function introHasPages(intro: KoraIntroPages): boolean | null {
  switch (intro.status) {
    case KoraIntroStatus.Loading:
      return null;
    case KoraIntroStatus.Failed:
      return true;
    case KoraIntroStatus.Ready:
      return intro.pages.length > 0;
    default:
      throw new Error(`unknown status: ${intro satisfies never}`);
  }
}

function FormIntroPages({
  actionId,
  schema,
  open,
  onDone,
  onClose,
  onPagesKnown,
  onRetry,
}: ActionIntroProps & {
  actionId: number;
  schema: FormSchema;
  onRetry: () => void;
}) {
  const activeUserKey = computeActiveUserKey(useAuth().user?.id, undefined);
  const intro = useKoraIntroPages(schema);
  const { status } = intro;
  const hasPages = introHasPages(intro);
  useEffect(() => onPagesKnown(hasPages), [hasPages, onPagesKnown]);
  if (!open) return null;
  switch (status) {
    case KoraIntroStatus.Failed:
      return (
        <KeepDrawn name={koraPageName(actionId)} ready>
          <IntroLoadFailed
            onClose={onClose}
            onRetry={onRetry}
            retrying={false}
          />
        </KeepDrawn>
      );
    case KoraIntroStatus.Loading:
      return <IntroLoading onClose={onClose} />;
    case KoraIntroStatus.Ready:
      return (
        <KeepDrawn name={koraPageName(actionId)} ready>
          <IntroPages
            pages={intro.pages.map((page) =>
              formIntroPage({ page, activeUserKey }),
            )}
            onDone={onDone}
          />
        </KeepDrawn>
      );
    default:
      throw new Error(`unknown status: ${status satisfies never}`);
  }
}

function IntroLoadFailed({
  onClose,
  onRetry,
  retrying,
}: {
  onClose: () => void;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <IntroFrame onClose={onClose}>
      <div role="alert">
        <LoadFailed
          message={KORA_INTRO_LOAD_FAILED}
          onRetry={onRetry}
          retrying={retrying}
        />
      </div>
    </IntroFrame>
  );
}

function IntroLoading({ onClose }: { onClose: () => void }) {
  return (
    <IntroFrame onClose={onClose}>
      <div className="flex justify-center py-12" aria-busy>
        <Spinner />
      </div>
    </IntroFrame>
  );
}

function IntroFrame({
  onClose,
  pageKey,
  footer,
  children,
}: {
  onClose: () => void;
  pageKey?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="pt-4">
        <TaskFlowHeader
          onClose={onClose}
          closeLabel={KORA_INTRO_BACK}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      </div>
      <TaskFlowPage key={pageKey} footer={footer}>
        {children}
      </TaskFlowPage>
    </>
  );
}

/** Finishing or closing the pages calls `onDone`, as does opening with none. */
function IntroPages({
  pages: openedPages,
  onDone,
}: {
  pages: IntroPage[];
  onDone: () => void;
}) {
  // Kept as opened, so a condition that changes meanwhile can't remove the page being read.
  const [pages] = useState(openedPages);
  const [index, setIndex] = useState(0);
  const empty = pages.length === 0;
  useEffect(() => {
    if (empty) onDone();
  }, [empty, onDone]);
  if (empty) return null;
  const page = pages[index];
  const last = index === pages.length - 1;
  return (
    <IntroFrame
      onClose={onDone}
      pageKey={page.key}
      footer={
        <div className="flex gap-x-3">
          {index > 0 && (
            <FlowButton
              kind={FlowButtonKind.Secondary}
              className="flex-1"
              onClick={() => setIndex(index - 1)}
              iconLeft={ArrowLeft}
            >
              {taskFlow.back}
            </FlowButton>
          )}
          <FlowButton
            kind={FlowButtonKind.Primary}
            className="flex-1"
            onClick={last ? onDone : () => setIndex(index + 1)}
            iconRight={ArrowRight}
          >
            {last ? taskFlow.continue : taskFlow.next}
          </FlowButton>
        </div>
      }
    >
      {page.content}
    </IntroFrame>
  );
}
