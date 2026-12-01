import { publicDisplayName } from "@alliance/common/displayName";
import type { ImageField } from "@alliance/common/forms/form-schema";
import type { UserDto } from "@alliance/shared/client";
import { markdownAccessibleName } from "@alliance/shared/forms/markdownAccessibleName";
import { shownProfilePicture } from "@alliance/shared/forms/shownProfilePicture";
import { cancelImageUpload, profilePhoto } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import { X } from "lucide-react-native";
import { Image, TouchableOpacity, View } from "react-native";
import ProfileImage, { profileImageBox } from "../ProfileImage";
import Button, { ButtonColor } from "../system/Button";
import Text, { FontWeight } from "../system/Text";
import {
  RenderLabel,
  renderValidationMessage,
  type FieldInputProps,
} from "./fieldParts";
import { useImagePick, type FileFieldUploadProps } from "./useImagePick";

/** Shows the photo as other members see it, beside the member's name. */
export function ImageUploadField({
  field,
  value,
  disabled,
  errorMessage,
  isOutputView,
  hideLabel,
  required,
  fileUpload,
  fileUploadSlot,
  user,
}: FieldInputProps<ImageField> &
  FileFieldUploadProps & { user?: Omit<UserDto, "email"> }) {
  const hasError = Boolean(errorMessage);
  const { pick, preview, uploading, error, cancel } = useImagePick({
    field,
    value,
    disabled,
    fileUpload,
    fileUploadSlot,
  });
  const locked = disabled || isOutputView;
  const current = shownProfilePicture({
    field,
    profilePicture: user?.profilePicture,
    locked: !!locked,
    required,
  });
  const action = (preview ?? current) ? profilePhoto.change : profilePhoto.add;

  return (
    <View>
      <RenderLabel
        field={field}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <View
        className={cn(
          "flex-row items-center gap-x-3 rounded-lg border bg-white p-3",
          hasError ? "border-red-500" : "border-zinc-200",
        )}
      >
        {/* An upload has no thumbnail until it becomes the profile picture. */}
        {preview ? (
          <Image
            source={{ uri: preview }}
            className="shrink-0"
            style={profileImageBox("larger")}
            resizeMode="cover"
          />
        ) : (
          <ProfileImage pfp={current} size="larger" />
        )}
        <Text
          numberOfLines={1}
          weight={FontWeight.Medium}
          className="min-w-0 flex-1 text-zinc-900"
        >
          {user && !isOutputView ? publicDisplayName(user) : null}
        </Text>
        {uploading && (
          <View className="flex-row items-center">
            <Text accessibilityLiveRegion="polite" className="text-zinc-600">
              Uploading...
            </Text>
            <TouchableOpacity
              onPress={cancel}
              accessibilityRole="button"
              accessibilityLabel={cancelImageUpload}
              hitSlop={8}
              className="p-2"
            >
              <X size={20} color="#71717a" />
            </TouchableOpacity>
          </View>
        )}
        {!locked && !uploading && (
          <Button
            onPress={pick}
            color={ButtonColor.White}
            title={action}
            className="min-h-12"
            accessibilityRole="button"
            accessibilityLabel={
              field.label === null
                ? action
                : `${markdownAccessibleName(field.label)}, ${action}`
            }
          />
        )}
      </View>
      {error ? (
        <Text accessibilityRole="alert" className="mt-1 text-red-500">
          {error}
        </Text>
      ) : null}
      {renderValidationMessage(errorMessage)}
    </View>
  );
}
