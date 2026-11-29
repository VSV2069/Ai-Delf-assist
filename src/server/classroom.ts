import "server-only";

import { isLanguageRuleKey, LANGUAGE_RULES } from "@/domain/language-rules";

import { z } from "zod";

import type { Expression } from "@/ai/analysis/expressions";
import type { AvatarKind } from "@/lib/avatar/types";
import { materialContentSchema } from "@/domain/materials";
import type { SessionDto } from "@/domain/sessions";
import { getServerEnv } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { preferredAvatar } from "./avatar";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { getOwnSession, toSessionDto } from "./sessions";

export interface ClassroomData {
  session: SessionDto;
  title: string;
  /** What the lesson is about, for the header. */
  subtitle: string;
  storeTranscripts: boolean;
  subtitlesEnabled: boolean;
  supportLanguage: "en" | "fr";
  /** "Expressions to try" for the assistant panel (catalogue content). */
  expressions: Expression[];
  avatar: AvatarKind;
  /** False when OPENAI_API_KEY is missing: the page shows an explicit state. */
  teacherAvailable: boolean;
  /** The learner opted in to on-device camera observations (lessons only). */
  cameraAnalysis: boolean;
}

const KIND_LABELS: Record<SessionDto["kind"], string> = {
  lesson: "Lesson",
  practice: "Speaking practice",
  placement: "Placement conversation",
  exam: "Exam simulation",
};

/** Returns null when the id is malformed or the session is not the learner's. */
export async function loadClassroom(
  user: SessionUser,
  sessionId: string,
): Promise<ClassroomData | null> {
  if (!z.uuid().safeParse(sessionId).success) return null;
  let session: SessionDto;
  try {
    session = toSessionDto(await getOwnSession(user, sessionId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }

  const supabase = await createSupabaseServerClient();
  const [preferences, material] = await Promise.all([
    getPreferences(user),
    session.materialId
      ? supabase
          .from("learning_materials")
          .select("title, summary, content")
          .eq("id", session.materialId)
          .maybeSingle()
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          })
      : Promise.resolve(null),
  ]);

  const focus =
    session.focusRuleKey && isLanguageRuleKey(session.focusRuleKey)
      ? LANGUAGE_RULES[session.focusRuleKey].label
      : null;
  const title =
    material?.title ??
    (focus ? `Practice: ${focus}` : session.topic ? session.topic : KIND_LABELS[session.kind]);
  const subtitle =
    material?.summary ??
    (focus
      ? "A conversation that works on a point from your mistakes"
      : session.topic
        ? KIND_LABELS[session.kind]
        : "");
  return {
    session,
    title,
    subtitle,
    storeTranscripts: preferences?.store_transcripts ?? true,
    subtitlesEnabled: preferences?.subtitles_enabled ?? true,
    supportLanguage: preferences?.support_language === "fr" ? "fr" : "en",
    expressions: expressionsOf(material?.content),
    avatar: preferredAvatar(),
    teacherAvailable: Boolean(getServerEnv().OPENAI_API_KEY),
    cameraAnalysis: session.kind !== "exam" && (preferences?.camera_analysis_enabled ?? false),
  };
}

function expressionsOf(content: unknown): Expression[] {
  if (!content) return [];
  const parsed = materialContentSchema.safeParse(content);
  if (!parsed.success) return [];
  if (parsed.data.type === "speaking_topic") return parsed.data.usefulExpressions.slice(0, 8);
  if (parsed.data.type === "grammar_lesson") return parsed.data.examples.slice(0, 6);
  return [];
}
