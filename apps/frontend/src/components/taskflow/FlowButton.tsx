import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { cn } from "@alliance/shared/styles/util";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
  baseButtonVariants,
  type BaseButtonProps,
} from "@alliance/sharedweb/ui/BaseButton";
import { LoaderCircle } from "lucide-react";

export { FlowButtonKind };

const KINDS: Record<
  FlowButtonKind,
  { variant: BaseButtonVariant; className: string }
> = {
  [FlowButtonKind.Primary]: { variant: BaseButtonVariant.Black, className: "" },
  [FlowButtonKind.Secondary]: {
    variant: BaseButtonVariant.Grey,
    className: "",
  },
  [FlowButtonKind.Icon]: {
    variant: BaseButtonVariant.Grey,
    className:
      "size-9 shrink-0 rounded-full p-0 bg-zinc-100 hover:bg-zinc-200 !text-zinc-600",
  },
};

const flowButtonClass = (kind: FlowButtonKind) =>
  cn(
    "h-11 rounded-md border-transparent text-base font-medium",
    KINDS[kind].className,
  );

/** The look of a `FlowButton`, for a link. */
export const flowLinkClass = (kind: FlowButtonKind) =>
  cn(
    baseButtonVariants({
      variant: KINDS[kind].variant,
      size: BaseButtonSize.Medium,
    }),
    flowButtonClass(kind),
  );

/** Every control in the task flow: borderless, with one radius and weight. */
export default function FlowButton({
  kind,
  loading = false,
  disabled,
  className,
  iconRight,
  children,
  ...props
}: Omit<BaseButtonProps, "variant" | "size"> & {
  kind: FlowButtonKind;
  loading?: boolean;
}) {
  return (
    <BaseButton
      variant={KINDS[kind].variant}
      size={BaseButtonSize.Medium}
      className={cn(
        flowButtonClass(kind),
        loading && "disabled:opacity-100",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading}
      iconRight={loading ? undefined : iconRight}
      {...props}
    >
      {loading ? (
        <>
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          <span className="sr-only">{children}</span>
        </>
      ) : (
        children
      )}
    </BaseButton>
  );
}
