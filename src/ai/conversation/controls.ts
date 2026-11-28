import type { CefrLevel } from "@/domain/cefr";
import type { SupportLanguage, TeacherMode } from "@/domain/learning";

import { LEVEL_PROFILES } from "./level-profiles";
import { MODE_POLICIES } from "./mode-policies";

/**
 * Out-of-band instructions sent with `response.create` when the learner uses
 * a classroom control or a pause threshold is reached. Each returns null when
 * the action is not allowed in the current mode.
 */
export type ClassroomControl =
  "repeat_question" | "slow_down" | "explain" | "pause_nudge" | "pause_help" | "wrap_up";

export interface ControlContext {
  mode: TeacherMode;
  level: CefrLevel;
  supportLanguage: SupportLanguage;
  /** Current teacher speed; used to compute the slowed-down speed. */
  speechSpeed: number;
}

export interface ControlInstruction {
  instructions: string;
  /** New speaking speed to apply with session.update, when relevant. */
  speechSpeed?: number;
}

export const SLOW_DOWN_FACTOR = 0.85;
export const MIN_SPEECH_SPEED = 0.6;

export function controlInstruction(
  control: ClassroomControl,
  ctx: ControlContext,
): ControlInstruction | null {
  const policy = MODE_POLICIES[ctx.mode];
  const profile = LEVEL_PROFILES[ctx.level];

  switch (control) {
    case "repeat_question":
      return {
        instructions:
          ctx.mode === "examiner"
            ? "The candidate asked you to repeat. Repeat your last question word for word, calmly. Add nothing."
            : `The learner asked you to repeat. Repeat your last question more slowly and more simply (${profile.sentenceLength}), keeping the same meaning. Do not add a new question.`,
      };

    case "slow_down": {
      const speechSpeed = Math.max(
        MIN_SPEECH_SPEED,
        Math.round(ctx.speechSpeed * SLOW_DOWN_FACTOR * 100) / 100,
      );
      return {
        speechSpeed,
        instructions:
          "The learner asked you to speak more slowly. From now on speak more slowly, articulate clearly and use shorter sentences. Say a very short acknowledgement in French (for example « Bien sûr, je ralentis. ») and repeat your last question.",
      };
    }

    case "explain":
      if (policy.explanations === "deferred") return null;
      return {
        instructions:
          ctx.supportLanguage === "en"
            ? "The learner asked for an explanation. Briefly explain, in simple English (two or three sentences), the last correction or the point they found difficult, with one French example. Then switch back to French and continue the conversation with one question."
            : "The learner asked for an explanation. Briefly explain, in very simple French (two or three sentences), the last correction or difficult point, with one example. Then continue the conversation with one question.",
      };

    case "pause_nudge":
      return {
        instructions: `The learner has been silent for a while after your question. Say only one short, gentle encouragement in French, such as « ${policy.silencePhrases[0]} » Do not ask a new question and do not answer for them.`,
      };

    case "pause_help":
      return ctx.mode === "examiner"
        ? {
            instructions:
              "The candidate has been silent for a long time. Say only « Prenez votre temps. » or repeat your question word for word. Give no hint.",
          }
        : {
            instructions:
              "The learner seems stuck. Offer help in French: rephrase your question more simply and suggest how they could start their answer (one example opening or two options). Keep it short and end with the simpler question.",
          };

    case "wrap_up":
      return {
        instructions:
          ctx.mode === "examiner"
            ? "Time is up. Thank the candidate neutrally and tell them the simulation is over and their report will appear on screen. Do not comment on their performance."
            : "The session is ending. In French, thank the learner warmly, mention one thing they did well, and say goodbye. Do not ask another question.",
      };
  }
}
