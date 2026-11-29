import { describe, expect, it } from "vitest";

import { expressionKey, usedExpressions } from "./expressions";

describe("expressions", () => {
  it("builds a forgiving key", () => {
    expect(expressionKey("Samedi matin, je suis allé(e)…")).toBe("samedi matin je suis");
    expect(expressionKey("C’était génial / un peu ennuyeux.")).toBe("c'était génial");
    expect(expressionKey("Ensuite, nous avons…")).toBe("ensuite nous avons");
  });

  it("detects expressions the learner used, not partial words", () => {
    const expressions = [
      { fr: "Ensuite, nous avons…", en: "Then we…" },
      { fr: "C’était génial / un peu ennuyeux.", en: "It was great / a bit boring." },
      { fr: "Je suis resté(e) à la maison.", en: "I stayed home." },
    ];
    const used = usedExpressions(expressions, [
      "Samedi j'ai vu des amis. Ensuite nous avons mangé.",
      "C'ÉTAIT GÉNIAL !",
    ]);
    expect([...used]).toEqual(["Ensuite, nous avons…", "C’était génial / un peu ennuyeux."]);
    expect(usedExpressions(expressions, ["Je suis restée"]).size).toBe(0);
    expect(usedExpressions(expressions, ["Je suis resté à la maison hier"]).size).toBe(1);
  });
});
