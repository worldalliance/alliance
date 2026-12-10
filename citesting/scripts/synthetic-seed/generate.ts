// Replaces the seed's people and content with the synthetic set in this
// directory, in a database already loaded with the seed. regenerate.sh runs
// it between the load and the dump. Kept: the onboarding actions, the CI test
// action and their forms, the Staff, Action testing and All Members groups,
// the non-US tag, custom validators and the contract.
//
//   bun citesting/scripts/synthetic-seed/generate.ts <database>
import { SQL } from "bun";
import { actions, day, members, posts } from "./build";
import { backdateDefaults, clearContent, resetSequences } from "./database";
import { writeActions } from "./write-actions";
import { writePeople } from "./write-people";
import { writeSocial } from "./write-social";

const database = process.argv[2];
if (!database) throw new Error("usage: generate.ts <database>");

const sql = new SQL({
  hostname: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? "postgres",
  password: process.env.DB_PASSWORD ?? "postgres",
  database,
});

await sql.begin(async (tx) => {
  await tx.unsafe(`SET LOCAL session_replication_role = replica`);
  await clearContent(tx, database);
  await resetSequences(tx);
  await writePeople(tx);
  const updates = await writeActions(tx);
  await writeSocial(tx, updates);
  await backdateDefaults(tx, day(-45));
  await resetSequences(tx);
});

await sql.end();
console.log(
  `${members.length} members, ${actions.length} actions and ${posts.length} posts written to ${database}`,
);
