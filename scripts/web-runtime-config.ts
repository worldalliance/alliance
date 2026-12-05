import { z } from "zod";
import { Deployment } from "../common/src/deployed-config";
import { webRuntimeConfigFor } from "../common/src/web-runtime-config";

const [arg, ...rest] = process.argv.slice(2);
const deployment = z.enum(Deployment).safeParse(arg);
if (!deployment.success || rest.length) {
  console.error(
    `usage: bun scripts/web-runtime-config.ts <${Object.values(Deployment).join("|")}>`,
  );
  process.exit(2);
}
const config = webRuntimeConfigFor(deployment.data);
if (!config.ok) {
  console.error(config.error.join("\n"));
  process.exit(1);
}
console.log(JSON.stringify(config.value));
