"use client";

import { CircleAlert } from "lucide-react";
import { useState, useTransition } from "react";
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
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { CEFR_LEVEL_INFO, CEFR_LEVELS, cefrRank, type CefrLevel } from "@/domain/cefr";
import {
  CONVERSATION_STYLE_LABELS,
  CONVERSATION_STYLES,
  LEARNING_INTENSITIES,
  LEARNING_INTENSITY_INFO,
  LEARNING_OBJECTIVE_LABELS,
  LEARNING_OBJECTIVES,
  MAIN_DIFFICULTIES,
  MAIN_DIFFICULTY_LABELS,
  type ConversationStyle,
  type LearningIntensity,
  type LearningObjective,
  type MainDifficulty,
} from "@/domain/learning";
import { examFamilyHint, isExamObjective, isoDateDaysFromToday } from "@/domain/onboarding";
import { saveLearningProfileAction } from "@/features/onboarding/actions";

export interface LearningProfileValues {
  currentLevel: CefrLevel;
  targetLevel: CefrLevel;
  objective: LearningObjective;
  intensity: LearningIntensity;
  mainDifficulty: MainDifficulty;
  conversationStyle: ConversationStyle;
  targetExamDate: string;
}

export function LearningProfileForm({ initial }: { initial: LearningProfileValues }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<string, string[]>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof LearningProfileValues>(key: K, value: LearningProfileValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await saveLearningProfileAction(
        {
          ...values,
          targetExamDate:
            isExamObjective(values.objective) && values.targetExamDate
              ? values.targetExamDate
              : undefined,
        },
        "settings",
      );
      if (result.ok) {
        setErrors({});
        toast.success("Learning profile saved", {
          description: "Your teacher will adapt from the next session.",
        });
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
      }
    });
  };

  const hint = examFamilyHint(values.objective, values.targetLevel);

  return (
    <Card id="learning-profile">
      <CardHeader>
        <CardTitle>Learning profile</CardTitle>
        <CardDescription>Your level and goals decide how Camille speaks to you.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-2">
        <FormField id="lp-current" label="Current level" errors={errors.currentLevel}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.currentLevel}
              onChange={(event) => {
                const level = event.target.value as CefrLevel;
                set("currentLevel", level);
                if (cefrRank(values.targetLevel) < cefrRank(level)) set("targetLevel", level);
              }}
            >
              {CEFR_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level} · {CEFR_LEVEL_INFO[level].name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="lp-target" label="Target level" errors={errors.targetLevel}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.targetLevel}
              onChange={(event) => set("targetLevel", event.target.value as CefrLevel)}
            >
              {CEFR_LEVELS.filter((level) => cefrRank(level) >= cefrRank(values.currentLevel)).map(
                (level) => (
                  <option key={level} value={level}>
                    {level} · {CEFR_LEVEL_INFO[level].diploma}
                  </option>
                ),
              )}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="lp-objective" label="Main goal" errors={errors.objective}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.objective}
              onChange={(event) => set("objective", event.target.value as LearningObjective)}
            >
              {LEARNING_OBJECTIVES.map((objective) => (
                <option key={objective} value={objective}>
                  {LEARNING_OBJECTIVE_LABELS[objective]}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        {isExamObjective(values.objective) ? (
          <FormField id="lp-exam-date" label="Exam date (optional)" errors={errors.targetExamDate}>
            {(control) => (
              <Input
                {...control}
                type="date"
                min={isoDateDaysFromToday(0)}
                value={values.targetExamDate}
                onChange={(event) => set("targetExamDate", event.target.value)}
              />
            )}
          </FormField>
        ) : (
          <div className="hidden sm:block" />
        )}
        <FormField id="lp-intensity" label="Practice rhythm" errors={errors.intensity}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.intensity}
              onChange={(event) => set("intensity", event.target.value as LearningIntensity)}
            >
              {LEARNING_INTENSITIES.map((intensity) => (
                <option key={intensity} value={intensity}>
                  {LEARNING_INTENSITY_INFO[intensity].label} —{" "}
                  {LEARNING_INTENSITY_INFO[intensity].description}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="lp-difficulty" label="What you find hardest" errors={errors.mainDifficulty}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.mainDifficulty}
              onChange={(event) => set("mainDifficulty", event.target.value as MainDifficulty)}
            >
              {MAIN_DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {MAIN_DIFFICULTY_LABELS[difficulty]}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField
          id="lp-style"
          label="Conversation style"
          errors={errors.conversationStyle}
          className="sm:col-span-2"
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={values.conversationStyle}
              onChange={(event) =>
                set("conversationStyle", event.target.value as ConversationStyle)
              }
            >
              {CONVERSATION_STYLES.map((style) => (
                <option key={style} value={style}>
                  {CONVERSATION_STYLE_LABELS[style]}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        {hint || message ? (
          <div className="space-y-3 sm:col-span-2">
            {hint ? (
              <Alert variant="info">
                <CircleAlert />
                <AlertDescription className="text-foreground">{hint}</AlertDescription>
              </Alert>
            ) : null}
            {message ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription className="text-foreground">{message}</AlertDescription>
              </Alert>
            ) : null}
          </div>
        ) : null}
      </CardContent>
      <CardFooter className="justify-end border-t">
        <Button onClick={save} loading={pending}>
          Save learning profile
        </Button>
      </CardFooter>
    </Card>
  );
}
