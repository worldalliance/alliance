import { taskFlow } from "@alliance/shared/lib/copy";
import AppMarkdownWrapper from "@alliance/sharedweb/ui/AppMarkdownWrapper";
import { ImageLightboxModal } from "@alliance/sharedweb/ui/ImageLightbox";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import projectOverview from "../assets/kora-project-overview.png";
import { YouTubeEmbed } from "./AllianceIntroYouTubeEmbed";
import { KORA_INTRO_PAGES, KoraIntroMedia } from "./koraIntroPages";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage } from "./taskflow/TaskFlowScreen";

const KORA_VIDEO_ID = "3CkSRdX5xxg";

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
  children,
}: {
  seenKey: string;
  children: (intro: { open: boolean; show: () => void }) => ReactNode;
}) {
  const [open, setOpen] = useState(() => !koraIntroSeen(seenKey));
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      {open && (
        <IntroPages
          seenKey={seenKey}
          onDone={() => {
            setOpen(false);
            requestAnimationFrame(() =>
              ref.current
                ?.querySelector<HTMLElement>("[data-kora-info]")
                ?.focus(),
            );
          }}
        />
      )}
      <div ref={ref} className={open ? "hidden" : "contents"}>
        {children({ open, show: () => setOpen(true) })}
      </div>
    </>
  );
}

/** Finishing or closing the pages calls `onDone` and marks them seen under `seenKey`. */
function IntroPages({
  seenKey,
  onDone,
}: {
  seenKey: string;
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const page = KORA_INTRO_PAGES[index];
  const last = index === KORA_INTRO_PAGES.length - 1;
  const done = () => {
    localStorage.setItem(seenKey, "true");
    onDone();
  };
  return (
    <>
      <div className="pt-4">
        <TaskFlowHeader
          onClose={done}
          closeLabel={KORA_INTRO_BACK}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      </div>
      <TaskFlowPage
        key={index}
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
              onClick={last ? done : () => setIndex(index + 1)}
              iconRight={ArrowRight}
            >
              {last ? taskFlow.continue : taskFlow.next}
            </FlowButton>
          </div>
        }
      >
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
      </TaskFlowPage>
    </>
  );
}
