import type { SQL } from "bun";
import { day, friendships, members, posts } from "./build";
import { insert, type Row } from "./database";
import type { WrittenUpdate } from "./write-actions";

export async function writeSocial(tx: SQL, updates: WrittenUpdate[]) {
  const notifications: Row[] = [
    ...(await writeForum(tx)),
    ...(await writeFriendships(tx)),
    ...updates.flatMap((update) =>
      members.map((m) => ({
        category: "action_update",
        message: update.title,
        webAppLocation: `/actions/${update.actionId}`,
        mobileAppLocation: `/actions/${update.actionId}`,
        actionUpdateId: update.id,
        userId: m.id,
        createdAt: update.date,
        updatedAt: update.date,
        sendTime: update.date,
        readAt: m.id % 3 === 0 ? null : update.date,
      })),
    ),
  ];
  const columns = [
    ...new Set(notifications.flatMap((row) => Object.keys(row))),
  ];
  await insert(
    tx,
    "notification",
    notifications.map((row) =>
      Object.fromEntries(columns.map((c) => [c, row[c] ?? null])),
    ),
  );
}

async function writeForum(tx: SQL): Promise<Row[]> {
  const notifications: Row[] = [];
  let contentId = 1000;
  let commentId = 1000;
  for (const post of posts) {
    const author = members[post.author];
    const created = day(post.day, 15);
    await insert(tx, "editable_content", [
      {
        id: contentId,
        body: post.body,
        createdAt: created,
        updatedAt: created,
      },
    ]);
    await insert(tx, "post", [
      {
        id: post.id,
        title: post.title,
        authorId: author.id,
        editableContentId: contentId++,
        createdAt: created,
        updatedAt: created,
        visibleAt: created,
        pinned: post.pinned ?? false,
      },
    ]);
    await insert(tx, "post_authors_user", [
      { postId: post.id, userId: author.id },
    ]);
    await insert(
      tx,
      "post_likes_user",
      members
        .filter((m) => (m.id + post.id) % 6 === 0)
        .map((m) => ({ postId: post.id, userId: m.id })),
    );
    const ids: number[] = [];
    // A recent post's replies squeeze together to stay before the reference date.
    const replyGap = Math.min(0.5, (-0.7 - post.day) / post.comments.length);
    for (const [n, comment] of post.comments.entries()) {
      const by = members[comment.by];
      const at = day(post.day + replyGap * (n + 1), 15);
      const parentId =
        comment.replyTo === undefined ? null : ids[comment.replyTo];
      const likers = members.filter(
        (m) => (m.id * 3 + commentId) % 11 === 0 && m.id !== by.id,
      );
      await insert(tx, "editable_content", [
        { id: contentId, body: comment.text, createdAt: at, updatedAt: at },
      ]);
      await insert(tx, "comment", [
        {
          id: commentId,
          authorId: by.id,
          parentObjectType: "post",
          parentObjectId: post.id,
          parentId,
          editableContentId: contentId++,
          likesCount: likers.length,
          createdAt: at,
          updatedAt: at,
        },
      ]);
      await insert(
        tx,
        "comment_likes_user",
        likers.map((m) => ({ commentId, userId: m.id })),
      );
      const parent =
        comment.replyTo === undefined
          ? author
          : members[post.comments[comment.replyTo].by];
      if (parent.id !== by.id) {
        notifications.push({
          category: "forum_reply",
          message: `New reply from ${by.name}`,
          webAppLocation: `/forum/post/${post.id}?replyId=${commentId}`,
          mobileAppLocation: `/forum/post/${post.id}?replyId=${commentId}`,
          userId: parent.id,
          commentId,
          createdAt: at,
          updatedAt: at,
          sendTime: at,
          readAt: n % 2 === 0 ? at : null,
        });
      }
      ids.push(commentId++);
    }
  }
  return notifications;
}

async function writeFriendships(tx: SQL): Promise<Row[]> {
  const friends = friendships().map((f, n) => ({
    ...f,
    at: day(-40 + n * 0.8, 20),
  }));
  await insert(
    tx,
    "friend",
    friends.map(({ requester, addressee, accepted, at }, n) => ({
      id: 100 + n,
      status: accepted ? "accepted" : "pending",
      createdAt: at,
      updatedAt: at,
      acceptedAt: accepted ? at : null,
      requesterId: requester.id,
      addresseeId: addressee.id,
    })),
  );
  return friends.map(({ requester, addressee, accepted, at }) =>
    accepted
      ? {
          category: "friend_request_accepted",
          message: `${addressee.name} accepted your friend request`,
          webAppLocation: `/member/${addressee.id}`,
          userId: requester.id,
          createdAt: at,
          updatedAt: at,
          sendTime: at,
          readAt: at,
        }
      : {
          category: "friend_request",
          message: `${requester.name} wants to be friends`,
          webAppLocation: `/member/${requester.id}`,
          userId: addressee.id,
          createdAt: at,
          updatedAt: at,
          sendTime: at,
          readAt: null,
        },
  );
}
