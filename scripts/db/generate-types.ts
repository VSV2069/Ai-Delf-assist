// Generates src/lib/supabase/database.types.ts by introspecting the local
// test database (scripts/db/local.sh). Output follows the shape produced by
// `supabase gen types typescript`, so either tool can be used:
//
//   npm run db:reset && npm run db:types                       # no Docker
//   npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

interface ColumnInfo {
  name: string;
  typname: string;
  typtype: string;
  elemtypname: string | null;
  elemtyptype: string | null;
  nullable: boolean;
  hasDefault: boolean;
  generated: boolean;
}

interface ForeignKeyInfo {
  name: string;
  columns: string[];
  refSchema: string;
  refTable: string;
  refColumns: string[];
  oneToOne: boolean;
}

interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  fks: ForeignKeyInfo[] | null;
}

interface FunctionInfo {
  name: string;
  args: { name: string; typname: string }[] | null;
  /** Number of trailing arguments that have defaults (optional in RPC calls). */
  defaultCount: number;
  returnsSet: boolean;
  returnTypname: string;
  outColumns: { name: string; typname: string }[] | null;
}

interface Introspection {
  tables: TableInfo[];
  enums: Record<string, string[]>;
  functions: FunctionInfo[] | null;
}

const QUERY = `
select json_build_object(
  'tables', (
    select json_agg(t order by t.name) from (
      select
        c.relname as name,
        (
          select json_agg(json_build_object(
            'name', a.attname,
            'typname', ty.typname,
            'typtype', ty.typtype,
            'elemtypname', et.typname,
            'elemtyptype', et.typtype,
            'nullable', not a.attnotnull,
            'hasDefault', a.atthasdef or a.attidentity <> '',
            'generated', a.attgenerated <> ''
          ) order by a.attnum)
          from pg_attribute a
          join pg_type ty on ty.oid = a.atttypid
          left join pg_type et on et.oid = ty.typelem and ty.typcategory = 'A'
          where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
        ) as columns,
        (
          select json_agg(json_build_object(
            'name', con.conname,
            'columns', (
              select json_agg(att.attname order by k.ord)
              from unnest(con.conkey) with ordinality k(attnum, ord)
              join pg_attribute att on att.attrelid = con.conrelid and att.attnum = k.attnum
            ),
            'refSchema', rn.nspname,
            'refTable', rc.relname,
            'refColumns', (
              select json_agg(att.attname order by k.ord)
              from unnest(con.confkey) with ordinality k(attnum, ord)
              join pg_attribute att on att.attrelid = con.confrelid and att.attnum = k.attnum
            ),
            'oneToOne', exists (
              select 1 from pg_constraint u
              where u.conrelid = con.conrelid and u.contype in ('p', 'u')
                and (select array_agg(x order by x) from unnest(u.conkey) x)
                  = (select array_agg(x order by x) from unnest(con.conkey) x)
            )
          ) order by con.conname)
          from pg_constraint con
          join pg_class rc on rc.oid = con.confrelid
          join pg_namespace rn on rn.oid = rc.relnamespace
          where con.conrelid = c.oid and con.contype = 'f'
        ) as fks
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p')
    ) t
  ),
  'enums', (
    select json_object_agg(t.typname, (
      select json_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid
    ))
    from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typtype = 'e'
  ),
  'functions', (
    select json_agg(json_build_object(
      'name', p.proname,
      'defaultCount', p.pronargdefaults,
      'args', (
        select json_agg(json_build_object(
          'name', p.proargnames[i],
          'typname', (select typname from pg_type where oid = p.proargtypes[i - 1])
        ) order by i)
        from generate_series(1, p.pronargs) i
      ),
      'returnsSet', p.proretset,
      'returnTypname', rt.typname,
      'outColumns', (
        select json_agg(json_build_object(
          'name', p.proargnames[i],
          'typname', (select typname from pg_type where oid = p.proallargtypes[i])
        ) order by i)
        from generate_series(1, coalesce(array_length(p.proallargtypes, 1), 0)) i
        where p.proargmodes[i] in ('o', 't')
      )
    ) order by p.proname)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_type rt on rt.oid = p.prorettype
    where n.nspname = 'public' and p.prokind = 'f' and rt.typname <> 'trigger'
  )
)`;

const SCALARS: Record<string, string> = {
  bool: "boolean",
  int2: "number",
  int4: "number",
  int8: "number",
  float4: "number",
  float8: "number",
  numeric: "number",
  text: "string",
  varchar: "string",
  bpchar: "string",
  uuid: "string",
  date: "string",
  time: "string",
  timetz: "string",
  timestamp: "string",
  timestamptz: "string",
  interval: "string",
  json: "Json",
  jsonb: "Json",
  void: "undefined",
};

function tsType(typname: string, enums: Record<string, string[]>): string {
  if (Object.hasOwn(enums, typname)) return `Database["public"]["Enums"]["${typname}"]`;
  return SCALARS[typname] ?? "unknown";
}

function columnType(column: ColumnInfo, enums: Record<string, string[]>): string {
  const base = column.elemtypname
    ? `${tsType(column.elemtypname, enums)}[]`
    : tsType(column.typname, enums);
  return column.nullable ? `${base} | null` : base;
}

function introspect(): Introspection {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const output = execFileSync(
    `${root}scripts/db/local.sh`,
    ["psql", "-At", "-c", QUERY.replace(/\s+/g, " ")],
    { encoding: "utf8" },
  );
  return JSON.parse(output.trim()) as Introspection;
}

function render(db: Introspection): string {
  const enums = db.enums ?? {};
  const tables = db.tables.map((table) => {
    const row = table.columns.map((c) => `          ${c.name}: ${columnType(c, enums)}`);
    const insertable = table.columns.filter((c) => !c.generated);
    const insert = insertable.map((c) => {
      const optional = c.nullable || c.hasDefault;
      return `          ${c.name}${optional ? "?" : ""}: ${columnType(c, enums)}`;
    });
    const update = insertable.map((c) => `          ${c.name}?: ${columnType(c, enums)}`);
    const relationships = (table.fks ?? [])
      .filter((fk) => fk.refSchema === "public")
      .map(
        (fk) => `          {
            foreignKeyName: "${fk.name}"
            columns: [${fk.columns.map((c) => `"${c}"`).join(", ")}]
            isOneToOne: ${fk.oneToOne}
            referencedRelation: "${fk.refTable}"
            referencedColumns: [${fk.refColumns.map((c) => `"${c}"`).join(", ")}]
          },`,
      );
    return `      ${table.name}: {
        Row: {
${row.join("\n")}
        }
        Insert: {
${insert.join("\n")}
        }
        Update: {
${update.join("\n")}
        }
        Relationships: [
${relationships.join("\n")}
        ]
      }`;
  });

  const functions = (db.functions ?? []).map((fn) => {
    const firstOptional = (fn.args?.length ?? 0) - fn.defaultCount;
    const args =
      fn.args && fn.args.length > 0
        ? `{ ${fn.args
            .map((a, i) => `${a.name}${i >= firstOptional ? "?" : ""}: ${tsType(a.typname, enums)}`)
            .join("; ")} }`
        : "never";
    let returns: string;
    if (fn.outColumns && fn.outColumns.length > 0) {
      returns = `{ ${fn.outColumns.map((c) => `${c.name}: ${tsType(c.typname, enums)}`).join("; ")} }[]`;
    } else {
      returns = tsType(fn.returnTypname, enums) + (fn.returnsSet ? "[]" : "");
    }
    return `      ${fn.name}: {
        Args: ${args}
        Returns: ${returns}
      }`;
  });

  const enumTypes = Object.entries(enums)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, labels]) => `      ${name}: ${labels.map((l) => `"${l}"`).join(" | ")}`);
  const enumConstants = Object.entries(enums)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, labels]) => `      ${name}: [${labels.map((l) => `"${l}"`).join(", ")}],`);

  return `// GENERATED FILE — do not edit by hand.
// Source: supabase/migrations (introspected). Regenerate: npm run db:reset && npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13"
  }
  public: {
    Tables: {
${tables.join("\n")}
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
${functions.join("\n")}
    }
    Enums: {
${enumTypes.join("\n")}
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
${enumConstants.join("\n")}
    },
  },
} as const
`;
}

const target = fileURLToPath(new URL("../../src/lib/supabase/database.types.ts", import.meta.url));
writeFileSync(target, render(introspect()));
console.log(`wrote ${target}`);
