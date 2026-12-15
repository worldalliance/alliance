import { ActionDto, ProjectPageContentDto } from "@alliance/shared/client";
import { useActionHandlers } from "@alliance/shared/lib/actionPage";
import { useInvalidateActions } from "@alliance/shared/lib/actionsListPage";
import { buildProjectTimeline } from "@alliance/shared/lib/projectTimeline";
import { useRefreshActivities } from "@alliance/shared/lib/useActivities";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, Ref, useCallback, useRef, useState } from "react";
import { ActivityIndicator, Image, RefreshControl, View } from "react-native";
import { KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import ActionEventsPanel from "../../../../components/ActionEventsPanel";
import ActionContributors from "../../../../components/actionPage/ActionContributors";
import ActionTabs, {
  ActionTabId,
  actionActivities,
  initialActionTab,
} from "../../../../components/actionPage/ActionTabs";
import KeyboardAwareScrollView from "../../../../components/KeyboardAwareScrollView";
import ProjectTimeline from "../../../../components/projectPage/ProjectTimeline";
import BackButton from "../../../../components/system/BackButton";
import Button, { ButtonColor } from "../../../../components/system/Button";
import Text, {
  FontFamily,
  FontWeight,
} from "../../../../components/system/Text";
import { colors } from "../../../../lib/style/colors";
import { useTabBarScrollInsets } from "../../../../lib/tabBarInset";
import { useProjectPage } from "../../../../lib/useProjectPage";

const OPEN_TASK_SCROLL_MARGIN = 16;

function PageHeader({
  image,
  above,
  title,
  summary,
}: {
  image: string | null | undefined;
  above?: string;
  title: string;
  summary: string | null | undefined;
}) {
  return (
    <>
      {image && (
        <Image
          source={{ uri: image }}
          className="w-full h-48 bg-zinc-200"
          resizeMode="cover"
        />
      )}
      <View className="px-4 pt-4">
        <View className="self-start mb-4">
          <BackButton fallbackRoute="/actions" />
        </View>
        {above && (
          <Text
            className="text-lg text-green-800 mb-1"
            weight={FontWeight.Semibold}
          >
            {above}
          </Text>
        )}
        <Text
          className="text-2xl text-zinc-900 mb-2"
          family={FontFamily.Serif}
          weight={FontWeight.Semibold}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {summary && <Text className="mb-1 text-zinc-600">{summary}</Text>}
      </View>
    </>
  );
}

function ProjectLayout({
  content,
  openAction,
  tabs,
  openItemRef,
}: {
  content: ProjectPageContentDto;
  openAction: ActionDto;
  tabs: ReactNode;
  openItemRef: Ref<View>;
}) {
  const timeline = buildProjectTimeline({
    content,
    openActionId: openAction.id,
    now: new Date(),
  });
  return (
    <>
      <PageHeader
        image={content.header.image}
        title={content.header.name}
        summary={content.header.summary}
      />
      <View className="p-4 mt-2">
        <ProjectTimeline
          timeline={timeline}
          openItemRef={timeline.openIndex > 0 ? openItemRef : undefined}
          openContent={
            <View>
              {openAction.shortDescription &&
                openAction.shortDescription !== content.header.summary && (
                  <Text className="mb-2 text-zinc-600">
                    {openAction.shortDescription}
                  </Text>
                )}
              <ActionContributors action={openAction} />
              {tabs}
            </View>
          }
        />
      </View>
    </>
  );
}

// A deep link to another action can reuse this screen with new params, so the
// page's state is keyed on the action.
export default function ActionDetailScreen() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  return <ActionPage key={id} urlActionId={parseInt(id)} tab={tab} />;
}

function ActionPage({
  urlActionId,
  tab,
}: {
  urlActionId: number;
  tab: string | undefined;
}) {
  const tabBarScrollInsets = useTabBarScrollInsets();
  const [activeTab, setActiveTab] = useState<ActionTabId>(
    initialActionTab(tab),
  );
  const [refreshing, setRefreshing] = useState(false);
  const refreshActivities = useRefreshActivities();

  const reloadTasks = useInvalidateActions();

  const page = useProjectPage(urlActionId);
  const {
    action,
    loading,
    refetchAction,
    onCompleteAction,
    onOptOutAction,
    onDeadlinePassed,
  } = useActionHandlers(
    page.data?.openAction.id ?? urlActionId,
    true,
    reloadTasks,
  );

  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const contentRef = useRef<View>(null);
  const openItemRef = useRef<View>(null);
  const scrolledToOpenTask = useRef(false);

  // A page opened on a later task, as from a push notification or the task
  // queue, starts at that task rather than at the project's oldest one.
  const scrollToOpenTask = useCallback(() => {
    const content = contentRef.current;
    const openItem = openItemRef.current;
    if (scrolledToOpenTask.current || !content || !openItem) return;
    scrolledToOpenTask.current = true;
    openItem.measureLayout(content, (_x, y) => {
      if (y > OPEN_TASK_SCROLL_MARGIN) {
        scrollRef.current?.scrollTo({
          y: y - OPEN_TASK_SCROLL_MARGIN,
          animated: false,
        });
      }
    });
  }, []);

  const onRefresh = useCallback(async () => {
    if (!action) return;
    setRefreshing(true);
    try {
      await Promise.all([
        refetchAction(),
        page.refetch(),
        activeTab === "activity" &&
          refreshActivities(actionActivities(action.id)),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [action, refetchAction, page, refreshActivities, activeTab]);

  const onAlreadySubmitted = useCallback(() => {
    void refetchAction();
    reloadTasks();
  }, [refetchAction, reloadTasks]);

  if (loading || page.isPending) {
    return (
      <View className="flex-1 justify-center items-center p-5 bg-white">
        <ActivityIndicator size="large" color={colors.green} />
        <Text className="mt-3 text-zinc-500">Loading action details...</Text>
      </View>
    );
  }

  if (!action || !page.data) {
    return (
      <View className="flex-1 justify-center items-center p-5 bg-white">
        <Text className="text-red-500 mb-5 text-center">
          Could not load action
        </Text>
        <Button
          color={ButtonColor.Black}
          onPress={() => router.back()}
          title="Go Back"
        />
      </View>
    );
  }

  const { projectLayout, content } = page.data;
  if (projectLayout && !content) {
    throw new Error(`project page for action ${urlActionId} has no content`);
  }

  const tabs = (
    <ActionTabs
      action={action}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onCompleteAction={onCompleteAction}
      onOptOutAction={onOptOutAction}
      onDeadlinePassed={onDeadlinePassed}
      onAlreadySubmitted={onAlreadySubmitted}
    />
  );

  return (
    <KeyboardAwareScrollView
      ref={scrollRef}
      {...tabBarScrollInsets}
      className="bg-white"
      keyboardShouldPersistTaps="handled"
      testID="vr-action-detail-ready"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View ref={contentRef} onLayout={content ? scrollToOpenTask : undefined}>
        {content ? (
          <ProjectLayout
            content={content}
            openAction={action}
            tabs={tabs}
            openItemRef={openItemRef}
          />
        ) : (
          <>
            <PageHeader
              image={action.image}
              above={action.project?.name}
              title={action.name}
              summary={action.shortDescription}
            />
            <View className="px-4 pb-4">
              <ActionContributors action={action} />
              {action.events && action.events.length > 0 && (
                <View className="mb-6">
                  <ActionEventsPanel action={action} />
                </View>
              )}
              {tabs}
            </View>
          </>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
}
