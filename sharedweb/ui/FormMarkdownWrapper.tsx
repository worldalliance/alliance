import { linkHints } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import React, { useMemo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { useMarkdownUrlTransform } from "../lib/markdownUrl";
import ActionLink, { getActionIdFromHref } from "./ActionLink";
import ExternalLinkPreview from "./ExternalLinkPreview";
import NewTabMark from "./NewTabMark";

// An in-page anchor would open a blank tab, and a mailto: hands the href to
// the mail client, so neither is a new tab to open or to announce.
const opensNewTab = (href: string | undefined) =>
  href !== undefined && !href.startsWith("#") && !href.startsWith("mailto:");

interface FormMarkdownWrapper {
  markdownContent: string;
  inline?: boolean;
  /** Light-on-dark rendering */
  inverted?: boolean;
}

const FormMarkdownWrapper: React.FC<FormMarkdownWrapper> = ({
  markdownContent,
  inline = false,
  inverted = false,
}) => {
  const urlTransform = useMarkdownUrlTransform();
  // A stable components object keeps react-markdown from remounting links,
  // which would close any hover preview they hold.
  const components = useMemo((): Components => {
    const inlineClass = inline ? "inline" : "";
    const textClass = inverted ? "text-white" : "text-zinc-800";
    const codeBgClass = inverted ? "bg-white/20" : "bg-zinc-100";

    return {
      h1: ({ ...props }) => (
        <h1
          className={cn("!font-semibold first:mt-0 mt-6", inlineClass)}
          {...props}
        />
      ),
      h2: ({ ...props }) => (
        <h2
          className={cn("!font-semibold first:mt-0 mt-6", inlineClass)}
          {...props}
        />
      ),
      h3: ({ ...props }) => (
        <h3
          className={cn("!font-semibold first:mt-0 mt-6", inlineClass)}
          {...props}
        />
      ),
      strong: ({ ...props }) => (
        <strong className={cn("!font-semibold", inlineClass)} {...props} />
      ),
      p: ({ ...props }) => (
        <p
          className={cn(textClass, "first:mt-0 mt-4", inlineClass)}
          {...props}
        />
      ),
      ol: ({ ...props }) => (
        <ol
          className={cn(textClass, "list-decimal list-outside pl-6")}
          {...props}
        />
      ),
      ul: ({ ...props }) => (
        <ul
          className={cn(textClass, "list-disc list-outside pl-6")}
          {...props}
        />
      ),
      li: ({ ...props }) => (
        <li className={cn(textClass, "my-1 [&>p]:my-0")} {...props} />
      ),
      // The ! on text-white is load-bearing: the link components apply
      // `text-link`, a raw unlayered CSS class (apps' index.css) that
      // outranks every layered Tailwind utility in the cascade — only an
      // !important utility reliably overrides its green.
      a: ({ node: _node, children, ...props }) => {
        const newTab = opensNewTab(props.href);
        const tab = newTab
          ? ({ target: "_blank", rel: "noreferrer" } as const)
          : {};
        // An action link already ends in its flag, so a second glyph beside
        // it would read as a rendering fault; it gets the words instead.
        return getActionIdFromHref(props.href) != null ? (
          <ActionLink
            className={cn(
              inverted ? "!text-white underline" : undefined,
              inlineClass,
            )}
            {...props}
            {...tab}
          >
            {children}
            {newTab ? (
              <span className="sr-only"> {linkHints.opensInNewTab}</span>
            ) : null}
          </ActionLink>
        ) : (
          <ExternalLinkPreview
            className={cn(
              inverted ? "!text-white underline" : "text-link",
              inlineClass,
            )}
            {...props}
            {...tab}
          >
            {children}
            {newTab ? <NewTabMark /> : null}
          </ExternalLinkPreview>
        );
      },
      code: ({ node: _node, className: _className, ...props }) => (
        <code
          className={cn(
            "rounded px-1 py-0.5 font-mono text-[0.9em]",
            codeBgClass,
            inlineClass,
          )}
          {...props}
        />
      ),
      pre: ({ node: _node, ...props }) => (
        <pre
          className={cn(
            "my-4 overflow-x-auto rounded p-3 font-mono text-[0.85em] [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[1em]",
            codeBgClass,
          )}
          {...props}
        />
      ),
      blockquote: ({ node: _node, ...props }) => (
        <blockquote
          className={cn(
            "border-l-2 pl-4 my-4",
            textClass,
            inverted ? "border-white/40" : "border-zinc-300",
          )}
          {...props}
        />
      ),
    };
  }, [inline, inverted]);
  return (
    <ReactMarkdown components={components} urlTransform={urlTransform}>
      {markdownContent}
    </ReactMarkdown>
  );
};

export default FormMarkdownWrapper;
