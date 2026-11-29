import { vi } from "vitest";

type Op = "select" | "insert" | "update" | "upsert" | "delete";
type Result = { data: unknown; error: unknown };

export interface RecordedCall {
  table: string;
  op: Op;
  payload?: unknown;
  options?: unknown;
  filters: [string, string, unknown][];
}

/**
 * Minimal programmable stand-in for the supabase-js query builder, for unit
 * tests of server modules. Queue results per `${table}:${op}`; every executed
 * query is recorded with its filters.
 */
export function createFakeSupabase() {
  const calls: RecordedCall[] = [];
  const queues = new Map<string, Result[]>();
  const rpcResults = new Map<string, Result>();

  function from(table: string) {
    const call: RecordedCall = { table, op: "select", filters: [] };
    const run = () => {
      calls.push(call);
      const result = queues.get(`${table}:${call.op}`)?.shift() ?? { data: null, error: null };
      return Promise.resolve(result);
    };
    const builder = {
      select: () => builder,
      insert: (payload: unknown) => ((call.op = "insert"), (call.payload = payload), builder),
      update: (payload: unknown) => ((call.op = "update"), (call.payload = payload), builder),
      upsert: (payload: unknown, options?: unknown) => (
        (call.op = "upsert"),
        (call.payload = payload),
        (call.options = options),
        builder
      ),
      delete: () => ((call.op = "delete"), builder),
      eq: (column: string, value: unknown) => (call.filters.push(["eq", column, value]), builder),
      gte: (column: string, value: unknown) => (call.filters.push(["gte", column, value]), builder),
      in: (column: string, value: unknown) => (call.filters.push(["in", column, value]), builder),
      is: (column: string, value: unknown) => (call.filters.push(["is", column, value]), builder),
      not: (column: string, op: string, value: unknown) => (
        call.filters.push([`not.${op}`, column, value]),
        builder
      ),
      order: () => builder,
      limit: () => builder,
      maybeSingle: run,
      single: run,
      then: (resolve: (value: Result) => unknown, reject?: (reason: unknown) => unknown) =>
        run().then(resolve, reject),
    };
    return builder;
  }

  const rpc = vi.fn(
    async (fn: string, args?: unknown) => (
      void args,
      rpcResults.get(fn) ?? { data: null, error: null }
    ),
  );

  return {
    client: { from, rpc },
    calls,
    queue(table: string, op: Op, ...results: Result[]) {
      queues.set(`${table}:${op}`, [...(queues.get(`${table}:${op}`) ?? []), ...results]);
    },
    rpcResult(fn: string, result: Result) {
      rpcResults.set(fn, result);
    },
  };
}
