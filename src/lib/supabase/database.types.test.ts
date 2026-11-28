import { createClient } from "@supabase/supabase-js";
import { describe, expectTypeOf, it } from "vitest";

import { CEFR_LEVELS } from "@/domain/cefr";

import { Constants, type Database, type Tables } from "./database.types";

// Type-level contract between the generated types and supabase-js.
// `npm run typecheck` fails if the generated file drifts from the client's
// expectations; the runtime assertions cover the exported constants.
const client = createClient<Database>("http://localhost:54321", "test-publishable-key");

describe("generated database types", () => {
  it("type a select with enums and nullable columns", () => {
    const query = client.from("learning_sessions").select("id, kind, level, ended_at").single();
    expectTypeOf(query).toBeObject();
    type Row = NonNullable<Awaited<typeof query>["data"]>;
    expectTypeOf<Row["kind"]>().toEqualTypeOf<"lesson" | "practice" | "exam" | "placement">();
    expectTypeOf<Row["level"]>().toEqualTypeOf<"A1" | "A2" | "B1" | "B2" | "C1" | "C2">();
    expectTypeOf<Row["ended_at"]>().toEqualTypeOf<string | null>();
  });

  it("type RPC arguments and results", () => {
    const call = client.rpc("consume_rate_limit", {
      p_bucket: "realtime:client_secret",
      p_limit: 10,
      p_window_seconds: 60,
    });
    expectTypeOf(call).toBeObject();
    type Result = NonNullable<Awaited<typeof call>["data"]>;
    expectTypeOf<Result[number]["allowed"]>().toEqualTypeOf<boolean>();
  });

  it("exposes table row helpers", () => {
    expectTypeOf<Tables<"profiles">["onboarding_completed_at"]>().toEqualTypeOf<string | null>();
  });

  it("exports enum constants that match the domain", () => {
    expectTypeOf(Constants.public.Enums.cefr_level).toMatchTypeOf<readonly string[]>();
    if (Constants.public.Enums.cefr_level.join() !== CEFR_LEVELS.join()) {
      throw new Error("cefr_level constants drifted from src/domain/cefr.ts");
    }
  });
});
