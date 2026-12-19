import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  KORA_INTRO_PAGES,
  KORA_VIDEO_ID,
  KoraIntroMedia,
} from "@alliance/shared/lib/koraIntro";
import { ArrowRight, Play } from "lucide-react-native";
import { Image, View } from "react-native";
import AppMarkdownWrapper from "./AppMarkdownWrapper";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage, TaskFlowTitle } from "./taskflow/TaskFlowScreen";

const noop = () => {};

function Media({ media }: { media: KoraIntroMedia }) {
  switch (media) {
    case KoraIntroMedia.Video:
      return (
        <View className="aspect-video items-center justify-center overflow-hidden bg-black">
          <Image
            source={{
              uri: `https://i.ytimg.com/vi/${KORA_VIDEO_ID}/hqdefault.jpg`,
            }}
            className="absolute inset-0"
            resizeMode="cover"
          />
          <View className="h-12 w-16 items-center justify-center rounded-xl bg-black/70">
            <Play size={24} color="#fff" fill="#fff" />
          </View>
        </View>
      );
    // Only the first page is drawn here, and it has the video.
    case KoraIntroMedia.Overview:
    case KoraIntroMedia.None:
      return null;
    default:
      media satisfies never;
      return null;
  }
}

/**
 * The first page of a Kora review's intro, as the review page draws it in the
 * app's WebView: drawn by the app while that page loads, and in previews.
 * Its button waits for the page.
 */
export default function KoraIntroFirstPage({
  onClose,
}: {
  onClose: () => void;
}) {
  const page = KORA_INTRO_PAGES[0];
  return (
    <>
      <TaskFlowHeader
        onClose={onClose}
        disabled={false}
        progressSaved={false}
        onWithdraw={null}
      />
      <TaskFlowPage
        footer={
          <FlowButton
            kind={FlowButtonKind.Primary}
            title={taskFlow.next}
            iconRight={ArrowRight}
            loading
            onPress={noop}
          />
        }
      >
        <TaskFlowTitle>{page.title}</TaskFlowTitle>
        {page.before ? (
          <View className="mb-6">
            <AppMarkdownWrapper markdownContent={page.before} />
          </View>
        ) : null}
        <Media media={page.media} />
        <View className="mt-6">
          <AppMarkdownWrapper markdownContent={page.after} />
        </View>
      </TaskFlowPage>
    </>
  );
}
