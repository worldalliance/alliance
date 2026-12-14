import { z } from "zod";

/** Whether a filesystem error means the path doesn't exist. */
export const isMissing = (error: unknown) =>
  z.object({ code: z.literal("ENOENT") }).safeParse(error).success;
