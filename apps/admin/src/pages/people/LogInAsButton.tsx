import { ExternalLink } from "lucide-react";
import { getApiUrl } from "../../lib/config";
import Button, { type ButtonSize, ButtonVariant } from "../../ui/Button";

/** Opens the member app in a new tab, signed in as the member. */
export function LogInAsButton({
  userId,
  name,
  label,
  size,
}: {
  userId: number;
  name: string;
  label: string;
  size?: ButtonSize;
}) {
  return (
    <Button
      variant={ButtonVariant.Default}
      size={size}
      className="whitespace-nowrap"
      aria-label={`${label}: ${name}`}
      title={`Opens the member app in a new tab, signed in as ${name}`}
      onClick={() =>
        window.open(`${getApiUrl()}/auth/impersonate/${userId}`, "_blank")
      }
    >
      {label}
      <ExternalLink aria-hidden="true" className="size-4 text-fg-muted" />
    </Button>
  );
}
