import type { StageMaterial } from "./schema";

/**
 * What the candidate may see for each task: their card or document, never
 * the examiner's question list, hidden role or stance.
 */
export type CandidateMaterial =
  | { type: "role_play"; situationFr: string; situationEn: string; goalsEn: string[] }
  | { type: "keyword_cards"; cardsFr: string[] }
  | { type: "topic"; subjectFr: string }
  | { type: "document"; title: string; body: string; sourceLabel: string; taskFr: string }
  | {
      type: "dossier";
      themeFr: string;
      questionFr: string;
      documents: { title: string; body: string; sourceLabel: string }[];
    }
  | { type: "audio_document"; titleFr: string; taskFr: string };

export function candidateMaterial(material: StageMaterial | undefined): CandidateMaterial | null {
  if (!material) return null;
  switch (material.type) {
    case "questions":
      return null;
    case "keyword_cards":
      return { type: "keyword_cards", cardsFr: material.cardsFr };
    case "role_play":
      return {
        type: "role_play",
        situationFr: material.situationFr,
        situationEn: material.situationEn,
        goalsEn: material.candidateGoalsEn,
      };
    case "topic":
      return { type: "topic", subjectFr: material.subjectFr };
    case "document":
      return { type: "document", ...material.document, taskFr: material.taskFr };
    case "dossier":
      return {
        type: "dossier",
        themeFr: material.themeFr,
        questionFr: material.questionFr,
        documents: material.documents,
      };
    case "audio_document":
      return { type: "audio_document", titleFr: material.titleFr, taskFr: material.taskFr };
  }
}
