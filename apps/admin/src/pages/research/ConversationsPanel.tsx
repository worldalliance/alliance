import { CATEGORIES } from "@alliance/kora-review/categories";
import type { KoraAdminConversationDto } from "@alliance/shared/client";
import { formatDuration, intervalToDuration } from "date-fns";
import { useSearchParams } from "react-router";
import { formatDateTime } from "../../lib/formatDate";
import { formatCount } from "../../lib/formatNumber";
import { SortDirection } from "../../lib/koraParticipants";
import { useKoraConversationsAdmin } from "../../lib/useKoraBatchesAdmin";
import Badge from "../../ui/Badge";
import Button, { ButtonVariant } from "../../ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/Table";
import { Panel } from "../../ui/templates/Overview";
import {
  ContentState,
  RefreshFailedBanner,
  TableSkeleton,
} from "../../ui/templates/States";
import { ConversationPreviewDialog } from "./ConversationPreviewDialog";
import { type Sorting, useUrlSort } from "./useUrlSort";

const NUM = "text-right tabular-nums whitespace-nowrap";
const COLUMNS = [
  undefined,
  undefined,
  undefined,
  NUM,
  NUM,
  undefined,
  NUM,
  NUM,
  NUM,
  undefined,
];

enum ConversationSort {
  Reviews = "reviews",
  Words = "words",
  Median = "median",
  Fastest = "fastest",
  Slowest = "slowest",
}

const SORT_COLUMNS = Object.values(ConversationSort);

const SORT_KEY: Record<
  ConversationSort,
  (c: KoraAdminConversationDto) => number | null
> = {
  [ConversationSort.Reviews]: (c) => c.reviews,
  [ConversationSort.Words]: (c) => c.wordCount,
  [ConversationSort.Median]: (c) => c.medianTimeMs,
  [ConversationSort.Fastest]: (c) => c.minTimeMs,
  [ConversationSort.Slowest]: (c) => c.maxTimeMs,
};

/** Rows with no value (no finished reviews yet) go last either way. */
export function sortConversations(
  conversations: KoraAdminConversationDto[],
  sort: Sorting<ConversationSort> | null,
): KoraAdminConversationDto[] {
  if (!sort) return conversations;
  const key = SORT_KEY[sort.by];
  const sign = sort.direction === SortDirection.Asc ? 1 : -1;
  return [...conversations].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    if (x === null || y === null)
      return (x === null ? 1 : 0) - (y === null ? 1 : 0);
    return sign * (x - y);
  });
}

const PREVIEW_PARAM = "conversation";

const label = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

const duration = (ms: number | null) =>
  ms === null
    ? "—"
    : formatDuration(intervalToDuration({ start: 0, end: ms }), {
        format: ["hours", "minutes", "seconds"],
      }) || "0 seconds";

export function ConversationsPanel() {
  const conversations = useKoraConversationsAdmin();
  const { sort, toggle, directionOf } = useUrlSort(SORT_COLUMNS, null);
  const sortable = (by: ConversationSort) => ({
    direction: directionOf(by),
    onSort: () => toggle(by),
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const previewing = searchParams.get(PREVIEW_PARAM);
  const setPreviewing = (id: string | null) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set(PREVIEW_PARAM, id);
      else next.delete(PREVIEW_PARAM);
      return next;
    });
  return (
    <Panel title="Conversations" flush>
      <RefreshFailedBanner
        things="the conversations"
        query={conversations}
        inline
      />
      <p className="border-b border-line px-card py-3 text-fg-muted">
        Every uploaded conversation, newest batch first. Reviews counts finished
        reviews against the batch's target. Words counts every turn, child and
        AI. Long conversations don't fit in a member's task, so only external
        reviewers and members reviewing more after their task get them. Times
        are how long finished reviews had the conversation open while the page
        was visible.
      </p>
      <ContentState
        things="the conversations"
        query={conversations}
        refreshBanner={false}
        skeleton={<TableSkeleton columns={10} columnClassNames={COLUMNS} />}
        empty={conversations.data?.length === 0}
        emptyTitle="No conversations yet"
      >
        {/* Scrolls inside the panel so the header row stays in view. */}
        <div className="max-h-dialog overflow-auto">
          <Table stickyActions>
            <TableHeader>
              <TableRow>
                <TableHead>Conversation</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead
                  className={NUM}
                  sort={sortable(ConversationSort.Reviews)}
                >
                  Reviews
                </TableHead>
                <TableHead
                  className={NUM}
                  sort={sortable(ConversationSort.Words)}
                >
                  Words
                </TableHead>
                <TableHead>Length</TableHead>
                <TableHead
                  className={NUM}
                  sort={sortable(ConversationSort.Median)}
                >
                  Median time
                </TableHead>
                <TableHead
                  className={NUM}
                  sort={sortable(ConversationSort.Fastest)}
                >
                  Fastest
                </TableHead>
                <TableHead
                  className={NUM}
                  sort={sortable(ConversationSort.Slowest)}
                >
                  Slowest
                </TableHead>
                <TableHead actions>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortConversations(conversations.data ?? [], sort).map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs">{c.id}</TableCell>
                  <TableCell>{label(c.category)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDateTime(c.uploadedAt)}
                  </TableCell>
                  <TableCell className={NUM}>
                    {c.reviews} of {c.reviewsPerTranscript}
                  </TableCell>
                  <TableCell className={NUM}>
                    {formatCount(c.wordCount)}
                  </TableCell>
                  <TableCell>{c.long && <Badge>Long</Badge>}</TableCell>
                  <TableCell className={NUM}>
                    {duration(c.medianTimeMs)}
                  </TableCell>
                  <TableCell className={NUM}>{duration(c.minTimeMs)}</TableCell>
                  <TableCell className={NUM}>{duration(c.maxTimeMs)}</TableCell>
                  <TableCell actions>
                    <Button
                      size="small"
                      variant={ButtonVariant.Default}
                      aria-label={`Preview: ${c.id}`}
                      onClick={() => setPreviewing(c.id)}
                    >
                      Preview
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ContentState>
      {previewing && (
        <ConversationPreviewDialog
          id={previewing}
          onClose={() => setPreviewing(null)}
        />
      )}
    </Panel>
  );
}
