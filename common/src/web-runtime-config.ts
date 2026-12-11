import { z } from "zod";
import { Deployment, deploymentSpec } from "./deployed-config";
import { parseNodeEnv } from "./node-env";
import { R, type Result } from "./result";
import { type WebRuntimeConfig, webRuntimeConfigSchema } from "./web-env";
import { describeSchemaIssues } from "./zod-issues";

/** The runtime config a web app serves in `mode`, a deployment or a NodeEnv,
 * from the committed deployed config. Development and test carry only their
 * environment and run without PostHog: development reads its URLs from the dev
 * ports, and a test supplies its own. */
export function webRuntimeConfigFor(
  mode: string | undefined,
): Result<WebRuntimeConfig, string[]> {
  const deployment = z.enum(Deployment).safeParse(mode);
  const spec = deployment.success ? deploymentSpec(deployment.data) : undefined;
  const nodeEnv = spec ? R.success(spec.nodeEnv) : parseNodeEnv(mode);
  if (!nodeEnv.ok) return R.failure([nodeEnv.error.message]);
  const environment = nodeEnv.value;
  const parsed = webRuntimeConfigSchema.safeParse(
    spec
      ? {
          environment,
          VITE_API_URL: `https://${spec.config.DOMAIN_NAME}`,
          VITE_ALT_APP_URL: `https://${spec.config.ALT_DOMAIN_NAME}`,
          VITE_PUBLIC_POSTHOG_KEY: spec.config.POSTHOG_KEY,
          VITE_PUBLIC_POSTHOG_HOST: `https://${spec.config.DOMAIN_NAME}/events/`,
          passwordlessLogin: spec.passwordlessLogin,
        }
      : { environment },
  );
  return parsed.success
    ? R.success(parsed.data)
    : R.failure(describeSchemaIssues(parsed.error));
}
