"use client";

import { CircleAlert, ShieldCheck } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import {
  TEACHER_MODE_INFO,
  TEACHER_MODES,
  type SupportLanguage,
  type TeacherMode,
} from "@/domain/learning";
import {
  PAUSE_HELP_OPTIONS,
  PAUSE_NUDGE_OPTIONS,
  RETENTION_OPTIONS,
  SPEECH_SPEED_OPTIONS,
  SUPPORT_LANGUAGE_LABELS,
  type PreferencesInput,
} from "@/domain/preferences";

import { updatePreferencesAction } from "./actions";

export type PreferencesValues = {
  teacherMode: TeacherMode;
  supportLanguage: SupportLanguage;
  speechSpeed: number;
  subtitlesEnabled: boolean;
  pauseNudgeSeconds: number;
  pauseHelpSeconds: number;
  storeTranscripts: boolean;
  cameraAnalysisEnabled: boolean;
  dataRetentionDays: number | null;
};

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description: React.ReactNode;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6 py-4 first:pt-0 last:pb-0">
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <p id={`${id}-desc`} className="text-sm text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby={`${id}-desc`}
      />
    </div>
  );
}

/** Classroom and privacy preferences (both saved to user_preferences). */
export function PreferencesForm({ initial }: { initial: PreferencesValues }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<string, string[]>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof PreferencesValues>(key: K, value: PreferencesValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const save = (section: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await updatePreferencesAction(values satisfies PreferencesInput);
      if (result.ok) {
        setErrors({});
        toast.success(`${section} saved`);
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
      }
    });
  };

  const errorAlert = message ? (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription className="text-foreground">{message}</AlertDescription>
    </Alert>
  ) : null;

  return (
    <>
      <Card id="classroom">
        <CardHeader>
          <CardTitle>Classroom</CardTitle>
          <CardDescription>
            Defaults for every new session. You can still change them in the classroom.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="pref-mode"
            label="Default teacher"
            hint={TEACHER_MODE_INFO[values.teacherMode].summary}
            errors={errors.teacherMode}
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={values.teacherMode}
                onChange={(event) => set("teacherMode", event.target.value as TeacherMode)}
              >
                {TEACHER_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {TEACHER_MODE_INFO[mode].label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <FormField
            id="pref-support"
            label="Explanations in"
            hint="Conversations stay in French; this is for explanations you ask for."
            errors={errors.supportLanguage}
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={values.supportLanguage}
                onChange={(event) => set("supportLanguage", event.target.value as SupportLanguage)}
              >
                {(Object.keys(SUPPORT_LANGUAGE_LABELS) as SupportLanguage[]).map((language) => (
                  <option key={language} value={language}>
                    {SUPPORT_LANGUAGE_LABELS[language]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <FormField id="pref-speed" label="Teacher speaking speed" errors={errors.speechSpeed}>
            {(control) => (
              <NativeSelect
                {...control}
                value={String(values.speechSpeed)}
                onChange={(event) => set("speechSpeed", Number(event.target.value))}
              >
                {SPEECH_SPEED_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <div className="flex items-end">
            <div className="w-full rounded-xl border px-4 py-3">
              <ToggleRow
                label="Subtitles"
                description="Show what your teacher says on screen."
                checked={values.subtitlesEnabled}
                onCheckedChange={(checked) => set("subtitlesEnabled", checked)}
              />
            </div>
          </div>
          <FormField
            id="pref-nudge"
            label="Gentle encouragement after"
            hint="If you haven’t started answering."
            errors={errors.pauseNudgeSeconds}
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={String(values.pauseNudgeSeconds)}
                onChange={(event) => set("pauseNudgeSeconds", Number(event.target.value))}
              >
                {PAUSE_NUDGE_OPTIONS.map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds} seconds
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <FormField
            id="pref-help"
            label="Offer help after"
            hint="Your teacher rephrases or gives an example."
            errors={errors.pauseHelpSeconds}
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={String(values.pauseHelpSeconds)}
                onChange={(event) => set("pauseHelpSeconds", Number(event.target.value))}
              >
                {PAUSE_HELP_OPTIONS.map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds} seconds
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          {errorAlert ? <div className="sm:col-span-2">{errorAlert}</div> : null}
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button onClick={() => save("Classroom settings")} loading={pending}>
            Save classroom settings
          </Button>
        </CardFooter>
      </Card>

      <Card id="privacy">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-brand" aria-hidden="true" /> Privacy
          </CardTitle>
          <CardDescription>
            Raw audio and video are never stored. These choices are enforced by the database, not
            just the app.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="divide-y">
            <ToggleRow
              label="Keep conversation transcripts"
              description="Needed for reports that quote what you said and for your session history. When off, transcripts are not saved."
              checked={values.storeTranscripts}
              onCheckedChange={(checked) => set("storeTranscripts", checked)}
            />
            <ToggleRow
              label="Camera observations"
              description="Simple on-device measurements (such as staying in frame) added to your report. Video never leaves your device and is never used for scoring."
              checked={values.cameraAnalysisEnabled}
              onCheckedChange={(checked) => set("cameraAnalysisEnabled", checked)}
            />
          </div>
          <FormField
            id="pref-retention"
            label="Delete transcripts automatically after"
            hint="Your progress statistics and reports are kept."
            errors={errors.dataRetentionDays}
            className="max-w-sm"
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={values.dataRetentionDays === null ? "" : String(values.dataRetentionDays)}
                onChange={(event) =>
                  set(
                    "dataRetentionDays",
                    event.target.value === "" ? null : Number(event.target.value),
                  )
                }
              >
                {RETENTION_OPTIONS.map((option) => (
                  <option key={option.label} value={option.value ?? ""}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          {errorAlert}
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button onClick={() => save("Privacy settings")} loading={pending}>
            Save privacy settings
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}
