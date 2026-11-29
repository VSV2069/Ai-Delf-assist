import type { LearningMaterialSeed } from "@/domain/materials";

/** Pronunciation practice: minimal pairs and sentences, with a model voice and local recording. */
export const PRONUNCIATION: LearningMaterialSeed[] = [
  {
    slug: "a1-u-ou",
    level: "A1",
    title: "u ou ou ? (tu / tout)",
    summary: "Tell apart the French u and ou — a difference that changes meaning.",
    tags: ["vowels"],
    estimatedMinutes: 8,
    content: {
      type: "pronunciation",
      focus: "u_ou",
      explanationEn:
        "French has two vowels that English speakers often merge. For “ou” (tout, vous) the tongue is back and the lips rounded. For “u” (tu, vu) the tongue is forward, as for “i”, while the lips stay rounded as for “ou”.",
      tipsEn: [
        "Say “i”, keep your tongue where it is, then round your lips: that is “u”.",
        "Exaggerate the lip rounding at first; it can relax later.",
        "Check meaning: “dessus” (on top) and “dessous” (underneath) are opposites.",
      ],
      minimalPairs: [
        { a: "tu", b: "tout" },
        { a: "vu", b: "vous" },
        { a: "rue", b: "roue" },
        { a: "dessus", b: "dessous" },
        { a: "pur", b: "pour" },
      ],
      practiceSentencesFr: [
        "Tu as vu tout le monde dans la rue ?",
        "Le chat est dessus, pas dessous.",
      ],
    },
  },
  {
    slug: "a2-voyelles-nasales",
    level: "A2",
    title: "Les voyelles nasales (an, on, in)",
    summary: "Practise the three main nasal vowels and keep them apart.",
    tags: ["vowels", "nasal"],
    estimatedMinutes: 10,
    content: {
      type: "pronunciation",
      focus: "nasal_vowels",
      explanationEn:
        "In a nasal vowel the air goes through the mouth and the nose, and the final n or m is not pronounced. “an/en” (vent) is open, “on” (vont) is rounded and back, and “in/ain” (vin) is spread and further forward.",
      tipsEn: [
        "Do not pronounce the n: say “vent”, not “ven-n”.",
        "For “on”, round your lips; for “an”, open your mouth wider.",
        "Hold your nose lightly: you should feel the vibration on nasal vowels.",
      ],
      minimalPairs: [
        { a: "vent", b: "vont", noteEn: "an / on" },
        { a: "vont", b: "vin", noteEn: "on / in" },
        { a: "blanc", b: "blond" },
        { a: "lent", b: "long" },
        { a: "pain", b: "pont" },
      ],
      practiceSentencesFr: ["Mon enfant mange du pain blanc.", "Le vent est lent sur le pont."],
    },
  },
  {
    slug: "b1-e-ferme-ouvert",
    level: "B1",
    title: "é ou è ? (été / était)",
    summary: "Closed é and open è — key for tenses like the imparfait.",
    tags: ["vowels", "tenses"],
    estimatedMinutes: 10,
    content: {
      type: "pronunciation",
      focus: "e_sounds",
      explanationEn:
        "“é” (été, j’ai) is closed: lips spread, mouth almost closed. “è” (était, lait) is open: the jaw drops a little. The difference often marks grammar: “j’ai mangé” (passé composé) versus “je mangeais” (imparfait).",
      tipsEn: [
        "Smile slightly for é; relax and open the jaw for è.",
        "Endings -ais, -ait, -aient (imparfait) are pronounced è.",
        "Listen to the pairs and repeat them slowly before speeding up.",
      ],
      minimalPairs: [
        { a: "été", b: "était" },
        { a: "les", b: "lait" },
        { a: "fée", b: "fait" },
        { a: "j’ai mangé", b: "je mangeais", noteEn: "passé composé / imparfait" },
      ],
      practiceSentencesFr: [
        "L’été dernier, il faisait très beau.",
        "J’ai parlé à ma mère pendant qu’elle préparait le café.",
      ],
    },
  },
];
