// eslint-disable-next-line api-client/named-hooks-only -- the route loader runs on the server, outside any query cache
import { shareCardsFindPublic } from "@alliance/shared/client";
import { cn } from "@alliance/shared/styles/util";
import { data, useLoaderData } from "react-router";
import {
  INVITE_PREVIEW_DESCRIPTION,
  socialPreviewMeta,
} from "../../lib/socialPreviewMeta";
import { NotFoundSource } from "../../site/NotFoundPage";
import { PageShell } from "../../site/PageShell";
import { SITE_COL } from "../../site/ui";

export async function loader({ params }: { params: { token: string } }) {
  const { data: card } = await shareCardsFindPublic({
    path: { token: params.token },
  });
  if (!card) throw data(NotFoundSource.MissingRecord, { status: 404 });
  return card;
}

export function meta({ data }: { data: Awaited<ReturnType<typeof loader>> }) {
  return socialPreviewMeta({
    title: `Join ${data.memberName} in the Alliance`,
    description: INVITE_PREVIEW_DESCRIPTION,
    image: data.imageUrl,
  });
}

export default function SharedCardPage() {
  const card = useLoaderData<typeof loader>();
  return (
    <PageShell
      title={`${card.memberName} is part of the Alliance`}
      showJoinCta={false}
    >
      <div className={cn(SITE_COL, "pt-12 pb-20")}>
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6">
          <img
            src={card.imageUrl}
            alt={`${card.memberName}'s Alliance card`}
            className="aspect-square w-full rounded-lg"
          />
          <a
            href={card.inviteUrl}
            className="rounded-md bg-green px-6 py-3 text-lg font-semibold text-white hover:bg-[#4d8c1d]"
          >
            Join the Alliance
          </a>
        </div>
      </div>
    </PageShell>
  );
}
