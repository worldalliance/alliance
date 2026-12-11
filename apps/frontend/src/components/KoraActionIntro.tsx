import {
  formSchema,
  type FormSchema,
} from "@alliance/common/forms/form-schema";
import { koraIntroHasContent } from "@alliance/common/forms/kora-intro";
import { computeActiveUserKey } from "@alliance/shared/formrenderer";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useAction } from "@alliance/shared/lib/useAction";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import FormPage from "@alliance/sharedweb/forms/FormPage";
import AppMarkdownWrapper from "@alliance/sharedweb/ui/AppMarkdownWrapper";
import { ImageLightboxModal } from "@alliance/sharedweb/ui/ImageLightbox";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import projectOverview from "../assets/kora-project-overview.png";
import { useAuth } from "../lib/AuthContext";
import { YouTubeEmbed } from "./AllianceIntroYouTubeEmbed";
import { KORA_INTRO_PAGES, KoraIntroMedia } from "./koraIntroPages";
import LoadFailed from "./LoadFailed";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage } from "./taskflow/TaskFlowScreen";
import {
  KoraIntroStatus,
  useKoraIntroPages,
  type KoraFormIntroPage,
} from "./useKoraIntroPages";

const KORA_VIDEO_ID = "3CkSRdX5xxg";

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

export const KORA_INTRO_BACK = "Back to review";

/** The localStorage key that remembers a reader has seen the intro: a member per action, or a non-member's Kora reviewer. */
export const koraIntroSeenKey = {
  member: ({ userId, actionId }: { userId: number; actionId: number }) =>
    `kora-intro-seen:${userId}:${actionId}`,
  reviewer: (reviewerId: string) => `kora-intro-seen:reviewer:${reviewerId}`,
};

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
  children: (intro: { open: boolean; show: () => void }) => ReactNode;
}) {
  const [open, setOpen] = useState(() => !koraIntroSeen(seenKey));
  const ref = useRef<HTMLDivElement>(null);
  const done = () => {
    localStorage.setItem(seenKey, "true");
    setOpen(false);
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLElement>("[data-kora-info]")?.focus(),
    );
  };
  return (
    <>
      {open &&
        (introActionId === null ? (
          <IntroPages pages={BUILT_IN_PAGES} onDone={done} />
        ) : (
          <ActionIntroPages actionId={introActionId} onDone={done} />
        ))}
      <div ref={ref} className={open ? "hidden" : "contents"}>
        {children({ open, show: () => setOpen(true) })}
      </div>
    </>
  );
}

function ActionIntroPages({
  actionId,
  onDone,
}: {
  actionId: number;
  onDone: () => void;
}) {
  const action = useAction(actionId);
  const taskFormId = action.data?.taskFormId ?? null;
  const form = useTaskForm(taskFormId);
  const [attempt, setAttempt] = useState(0);
  const schema = useMemo(
    () => (form.data ? formSchema.parse(form.data.schema) : null),
    [form.data],
  );
  const failed = action.isError ? action : form.isError ? form : null;
  if (failed) {
    return (
      <IntroLoadFailed
        onClose={onDone}
        onRetry={() => void failed.refetch()}
        retrying={failed.isFetching}
      />
    );
  }
  if (action.data && taskFormId === null) {
    return <IntroPages pages={BUILT_IN_PAGES} onDone={onDone} />;
  }
  if (schema === null) return <IntroLoading onClose={onDone} />;
  if (!koraIntroHasContent(schema)) {
    return <IntroPages pages={BUILT_IN_PAGES} onDone={onDone} />;
  }
  return (
    <FormIntroPages
      key={attempt}
      schema={schema}
      onDone={onDone}
      onRetry={() => setAttempt(attempt + 1)}
    />
  );
}

function FormIntroPages({
  schema,
  onDone,
  onRetry,
}: {
  schema: FormSchema;
  onDone: () => void;
  onRetry: () => void;
}) {
  const activeUserKey = computeActiveUserKey(useAuth().user?.id, undefined);
  const intro = useKoraIntroPages(schema);
  const { status } = intro;
  const nothingToShow =
    status === KoraIntroStatus.Ready && intro.pages.length === 0;
  useEffect(() => {
    if (nothingToShow) onDone();
  }, [nothingToShow, onDone]);
  switch (status) {
    case KoraIntroStatus.Failed:
      return (
        <IntroLoadFailed onClose={onDone} onRetry={onRetry} retrying={false} />
      );
    case KoraIntroStatus.Loading:
      return <IntroLoading onClose={onDone} />;
    case KoraIntroStatus.Ready:
      return nothingToShow ? null : (
        <IntroPages
          pages={intro.pages.map((page) =>
            formIntroPage({ page, activeUserKey }),
          )}
          onDone={onDone}
        />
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

/** Finishing or closing the pages calls `onDone`. */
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
