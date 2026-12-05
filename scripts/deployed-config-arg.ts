import { basename } from "node:path";
import { z } from "zod";
import {
  Deployment,
  deploymentSpec,
  type DeploymentSpec,
} from "../common/src/deployed-config";

export function deploymentFromArgv(): DeploymentSpec {
  const [arg, ...rest] = process.argv.slice(2);
  const deployment = z.enum(Deployment).safeParse(arg);
  if (!deployment.success || rest.length) {
    console.error(
      `usage: bun scripts/${basename(process.argv[1])} <${Object.values(Deployment).join("|")}>`,
    );
    process.exit(2);
  }
  return deploymentSpec(deployment.data);
}
