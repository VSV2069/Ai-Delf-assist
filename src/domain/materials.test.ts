import { describe, expect, it } from "vitest";

import { materialContentSchema } from "./materials";

const writing = {
  type: "writing",
  taskFr: "Écrivez un message à un ami pour l’inviter à votre fête.",
  taskEn: "Write a message to a friend inviting them to your party.",
  minWords: 40,
  maxWords: 80,
  criteriaEn: ["Gives the date and place", "Asks for a reply"],
  usefulPhrases: [
    { fr: "Je t’invite à…", en: "I’m inviting you to…" },
    { fr: "Réponds-moi", en: "Let me know" },
    { fr: "À bientôt", en: "See you soon" },
  ],
};

describe("writing content", () => {
  it("still parses rows stored before model answers existed", () => {
    // Hosted rows seeded earlier have no modelAnswerFr: the page must not 404 on them.
    expect(materialContentSchema.safeParse(writing).success).toBe(true);
  });

  it("accepts a model answer and rejects a too-short one", () => {
    const modelAnswerFr =
      "Salut Hugo ! Samedi, je fais une fête chez moi à 19 heures. Tu viens ? Réponds-moi vite !";
    expect(materialContentSchema.safeParse({ ...writing, modelAnswerFr }).success).toBe(true);
    expect(
      materialContentSchema.safeParse({ ...writing, modelAnswerFr: "Trop court." }).success,
    ).toBe(false);
  });
});
