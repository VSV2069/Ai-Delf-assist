import "server-only";

import type { CefrLevel } from "@/domain/cefr";
import type { LearnKind } from "@/domain/learn";
import { materialContentSchema, type MaterialContent } from "@/domain/materials";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface MaterialSummary {
  id: string;
  slug: string;
  kind: LearnKind;
  level: CefrLevel;
  title: string;
  summary: string;
  estimatedMinutes: number | null;
}

export interface MaterialDetail extends MaterialSummary {
  content: MaterialContent;
}

const SUMMARY_COLUMNS = "id, slug, kind, level, title, summary, estimated_minutes";

function toSummary(row: {
  id: string;
  slug: string;
  kind: string;
  level: CefrLevel;
  title: string;
  summary: string;
  estimated_minutes: number | null;
}): MaterialSummary {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind as LearnKind,
    level: row.level,
    title: row.title,
    summary: row.summary,
    estimatedMinutes: row.estimated_minutes,
  };
}

/** Published catalogue materials (RLS returns published rows only). */
export async function listMaterials(kinds: readonly LearnKind[]): Promise<MaterialSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_materials")
    .select(SUMMARY_COLUMNS)
    .in("kind", [...kinds])
    .eq("is_published", true)
    .order("level", { ascending: true })
    .order("slug", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toSummary);
}

/** One published material with validated content, or null. */
export async function getMaterial(kind: LearnKind, slug: string): Promise<MaterialDetail | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_materials")
    .select(`${SUMMARY_COLUMNS}, content`)
    .eq("kind", kind)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const content = materialContentSchema.safeParse(data.content);
  if (!content.success || content.data.type !== kind) return null;
  return { ...toSummary(data), content: content.data };
}
