import type {
  ActionDto,
  ActionReviewerIcon,
  ProfileDto,
} from "@alliance/shared/client/types.gen";
import { shuffledAuthors } from "@alliance/shared/lib/actionUtils";
import { nameListSeparator } from "@alliance/shared/lib/nameList";
import AppMarkdownWrapper from "@alliance/sharedweb/ui/AppMarkdownWrapper";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import ExternalLinkPreview from "@alliance/sharedweb/ui/ExternalLinkPreview";
import LinkedInIcon from "@alliance/sharedweb/ui/icons/LinkedInIcon";
import { Fragment, useMemo, type ReactNode } from "react";
import { Link, href } from "react-router";

const ReviewerIcon = ({ icon }: { icon: ActionReviewerIcon }) => {
  switch (icon) {
    case "linkedin":
      return (
        <span className="inline-block align-[-2px] mr-1">
          <LinkedInIcon size="medium" />
        </span>
      );
    default:
      icon satisfies never;
      return null;
  }
};

/** Name list with separators, optionally prefixed (e.g. "Reviewed by"). */
const NameList = ({ label, items }: { label?: string; items: ReactNode[] }) => (
  <div className="flex flex-row flex-wrap gap-x-1">
    {label && <p>{label}</p>}
    {items.map((item, i) => (
      <span key={i} className="text-nowrap">
        {item}
        {nameListSeparator(i, items.length)}
      </span>
    ))}
  </div>
);

/** An action page's image, project and title, with `children` under the title. */
export function ActionHeader({
  action,
  showImage = true,
  titleAside,
  children,
}: {
  action: ActionDto;
  showImage?: boolean;
  titleAside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      {showImage && action.image && (
        <img
          src={action.image}
          className="w-full h-auto rounded-md border border-zinc-300 max-h-[200px] object-cover mb-5"
        />
      )}
      <div className="flex flex-col gap-y-3 w-full mb-6">
        {action.project && (
          <p className="text-lg font-semibold text-green-800">
            {action.project.name}
          </p>
        )}
        <div className="flex flex-row justify-between items-start gap-x-4">
          <h1 className="text-title">{action.name}</h1>
          {titleAside}
        </div>
        {children}
      </div>
    </>
  );
}

/** An action page's Description and Contributors sections. */
export function ActionAbout({ action }: { action: ActionDto }) {
  const authors = useMemo(
    () => shuffledAuthors({ id: action.id, authors: action.authors }),
    [action.authors, action.id],
  );
  return (
    <>
      <div id="description">
        <p className="text-title-small mb-4">Description</p>
        <AppMarkdownWrapper
          markdownContent={action?.body}
          distinguishActionLinks={true}
        />
      </div>

      {(!!authors.length || !!action.reviewers?.length) && (
        <div>
          <p className="text-title-small mb-4">Contributors</p>
          <div className="flex flex-col gap-y-2">
            {!!authors.length && (
              <div className="flex flex-row flex-wrap gap-x-3 gap-y-1.5">
                {authors.map((author: ProfileDto) => (
                  <Link
                    key={author.id}
                    to={href("/member/:id", {
                      id: author.id.toString(),
                    })}
                    className="flex items-center gap-x-1.5 hover:underline"
                  >
                    <AvatarProfile
                      pfp={author.profilePicture}
                      size="override"
                      thumbnail
                      className="w-5 h-5 rounded"
                    />
                    <span>{author.displayName}</span>
                  </Link>
                ))}
              </div>
            )}
            {!!action.reviewers?.length && (
              <NameList
                label="Reviewed by"
                items={action.reviewers.map((reviewer, i) =>
                  reviewer.url ? (
                    <ExternalLinkPreview
                      key={i}
                      href={reviewer.url}
                      className="underline text-inherit"
                    >
                      {reviewer.icon && <ReviewerIcon icon={reviewer.icon} />}
                      {reviewer.name}
                    </ExternalLinkPreview>
                  ) : (
                    <Fragment key={i}>
                      {reviewer.icon && <ReviewerIcon icon={reviewer.icon} />}
                      {reviewer.name}
                    </Fragment>
                  ),
                )}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
