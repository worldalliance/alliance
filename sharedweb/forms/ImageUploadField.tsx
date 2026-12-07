import { publicDisplayName } from "@alliance/common/displayName";
import type { ImageField } from "@alliance/common/forms/form-schema";
import type { UserDto } from "@alliance/shared/client";
import { shownProfilePicture } from "@alliance/shared/forms/shownProfilePicture";
import { cancelImageUpload, profilePhoto } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import { useId } from "react";
import { imageSrcFromKey } from "../lib/imageSrc";
import { AvatarProfile } from "../ui/Avatar";
import { BaseButtonVariant, baseButtonVariants } from "../ui/BaseButton";
import UploadingWithCancel from "../ui/UploadingWithCancel";
import {
  RenderLabel,
  useQuestionLabelId,
  ValidationMessage,
  type FieldInputProps,
} from "./fieldParts";
import { useImagePick, type FileFieldUploadProps } from "./useImagePick";

/** Shows the photo as other members see it, beside the member's name. */
export function ImageUploadField({
  field,
  value,
  disabled,
  errorMessage,
  labelRightAddon,
  isOutputView,
  hideLabel,
  required,
  fileUpload,
  fileUploadSlot,
  user,
}: FieldInputProps<ImageField> &
  FileFieldUploadProps & { user?: Omit<UserDto, "email"> }) {
  const labelId = useQuestionLabelId(field);
  const actionId = useId();
  const hasError = errorMessage !== null;
  const { pick, uploading, error, cancel } = useImagePick({
    field,
    disabled,
    fileUpload,
    fileUploadSlot,
  });
  const answer = typeof value === "string" && value ? value : null;
  const locked = disabled || isOutputView;
  const current = shownProfilePicture({
    field,
    profilePicture: user?.profilePicture,
    locked: !!locked,
    required,
  });

  return (
    <div className="space-y-1">
      <RenderLabel
        field={field}
        labelId={labelId}
        error={errorMessage}
        labelRightAddon={labelRightAddon}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <div
        className={cn(
          "flex items-center gap-3 rounded-md border bg-white p-3",
          hasError ? "border-red-500" : "border-zinc-300",
        )}
      >
        {answer ? (
          <img
            src={imageSrcFromKey(answer)}
            alt=""
            className="size-12 shrink-0 rounded object-cover"
          />
        ) : (
          <AvatarProfile
            pfp={current}
            size="override"
            className="size-12"
            alt=""
          />
        )}
        <span className="min-w-0 flex-1 truncate font-medium text-zinc-900">
          {user && !isOutputView && publicDisplayName(user)}
        </span>
        <span role="status" className="shrink-0">
          {uploading && (
            <UploadingWithCancel
              label="Uploading..."
              cancelLabel={cancelImageUpload}
              onCancel={cancel}
              className="text-zinc-600"
            />
          )}
        </span>
        {!locked && !uploading && (
          <label
            className={cn(
              baseButtonVariants({ variant: BaseButtonVariant.Grey }),
              "shrink-0 has-focus-visible:ring-2 has-focus-visible:ring-green has-focus-visible:ring-offset-2",
            )}
          >
            <input
              type="file"
              accept="image/*"
              onChange={pick}
              required={required && !answer}
              aria-labelledby={[labelId, actionId].filter(Boolean).join(" ")}
              aria-invalid={hasError}
              className="sr-only"
            />
            <span id={actionId}>
              {(answer ?? current) ? profilePhoto.change : profilePhoto.add}
            </span>
          </label>
        )}
      </div>
      <ValidationMessage message={errorMessage} />
      {error && (
        <p className="text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
