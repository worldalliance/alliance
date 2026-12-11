import { setEnv } from "@alliance/common/set-env";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { testConnectionOptions } from "./dataSourceTest";

describe("testConnectionOptions", () => {
  let savedPort: string | undefined;

  beforeEach(() => {
    savedPort = process.env.DB_PORT;
  });

  afterEach(() => setEnv("DB_PORT", savedPort));

  it("connects to the port DB_PORT names", () => {
    setEnv("DB_PORT", "6543");

    const options = testConnectionOptions();

    // Comparing the whole object would print DB_PASSWORD on failure.
    expect("port" in options && options.port).toBe(6543);
  });
});
