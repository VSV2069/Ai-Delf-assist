import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { suggestedTargetLevel } from "@/domain/onboarding";
import { MicrophoneCheck } from "@/features/classroom/microphone-check";
import { AccountSection } from "@/features/settings/account-section";
import { LearningProfileForm } from "@/features/settings/learning-profile-form";
import { PreferencesForm } from "@/features/settings/preferences-form";
import { getServerEnv } from "@/lib/env/server";
import { requireUser } from "@/server/auth/session";
import { getActiveGoal, getPreferences } from "@/server/learner";
import { getProfile } from "@/server/profiles";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsContent() {
  const user = await requireUser("/settings");
  const [profile, goal, prefs] = await Promise.all([
    getProfile(user),
    getActiveGoal(user),
    getPreferences(user),
  ]);
  const currentLevel = profile?.current_level ?? "A1";

  return (
    <div className="space-y-6">
      <LearningProfileForm
        initial={{
          currentLevel,
          targetLevel: profile?.target_level ?? suggestedTargetLevel(currentLevel),
          objective: goal?.objective ?? "personal",
          intensity: goal?.intensity ?? "regular",
          mainDifficulty: goal?.main_difficulty ?? "speaking_fluency",
          conversationStyle: prefs?.conversation_style ?? "balanced",
          targetExamDate: goal?.target_exam_date ?? "",
        }}
      />
      <PreferencesForm
        initial={{
          teacherMode: prefs?.teacher_mode ?? "friendly",
          supportLanguage: prefs?.support_language === "fr" ? "fr" : "en",
          speechSpeed: Number(prefs?.speech_speed ?? 1),
          subtitlesEnabled: prefs?.subtitles_enabled ?? true,
          pauseNudgeSeconds: prefs?.pause_nudge_seconds ?? 8,
          pauseHelpSeconds: prefs?.pause_help_seconds ?? 20,
          storeTranscripts: prefs?.store_transcripts ?? true,
          cameraAnalysisEnabled: prefs?.camera_analysis_enabled ?? false,
          dataRetentionDays: prefs?.data_retention_days ?? null,
        }}
      />
      <MicrophoneCheck />
      <AccountSection
        displayName={profile?.display_name ?? ""}
        email={user.email}
        accountDeletionAvailable={Boolean(getServerEnv().SUPABASE_SECRET_KEY)}
      />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading settings">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-56 rounded-2xl" />
      ))}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <h1 className="font-display text-display-lg">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Your learning profile, classroom defaults, privacy and account.
          </p>
        </header>
        <Suspense fallback={<SettingsSkeleton />}>
          <SettingsContent />
        </Suspense>
      </div>
    </div>
  );
}
