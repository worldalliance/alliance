import { deploymentFromArgv } from "./deployed-config-arg";

console.log(deploymentFromArgv().config.DB_NAME);
