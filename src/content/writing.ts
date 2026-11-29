import type { LearningMaterialSeed } from "@/domain/materials";

/** Writing practice: original tasks with AI feedback. */
export const WRITING: LearningMaterialSeed[] = [
  {
    slug: "a2-invitation-ami",
    level: "A2",
    title: "Inviter un ami",
    summary: "Write a short message inviting a friend to an event.",
    tags: ["messages", "everyday life"],
    estimatedMinutes: 15,
    content: {
      type: "writing",
      taskFr:
        "Vous organisez une petite fête pour votre anniversaire. Écrivez un message à un ami pour l’inviter : dites quand et où, ce que vous allez faire, et demandez-lui de répondre.",
      taskEn:
        "You are organising a small party for your birthday. Write a message to a friend inviting them: say when and where, what you will do, and ask them to reply.",
      minWords: 60,
      maxWords: 90,
      criteriaEn: [
        "Gives the date, time and place",
        "Says what will happen",
        "Asks for a reply",
        "Uses simple sentences correctly (present, futur proche)",
      ],
      usefulPhrases: [
        { fr: "Je t’invite à…", en: "I’m inviting you to…" },
        { fr: "Ça te dit de venir ?", en: "Do you fancy coming?" },
        { fr: "On va + infinitif", en: "We’re going to…" },
        { fr: "Réponds-moi avant…", en: "Let me know before…" },
      ],
    },
  },
  {
    slug: "b1-avis-reseaux-sociaux",
    level: "B1",
    title: "Donner son avis sur un forum",
    summary: "Give and justify your opinion on social media for teenagers.",
    tags: ["opinion", "society"],
    estimatedMinutes: 25,
    content: {
      type: "writing",
      taskFr:
        "Sur un forum, des parents se demandent si les réseaux sociaux devraient être interdits aux moins de quinze ans. Donnez votre avis et justifiez-le avec des exemples.",
      taskEn:
        "On a forum, parents wonder whether social media should be banned for under-fifteens. Give your opinion and justify it with examples.",
      minWords: 160,
      maxWords: 200,
      criteriaEn: [
        "States a clear opinion",
        "Gives at least two arguments with examples",
        "Links ideas with connectors (d’abord, de plus, cependant, donc)",
        "Controls past and present tenses and agreements",
      ],
      usefulPhrases: [
        { fr: "À mon avis, …", en: "In my opinion, …" },
        { fr: "D’un côté… de l’autre…", en: "On the one hand… on the other…" },
        { fr: "Par exemple, …", en: "For example, …" },
        { fr: "C’est pourquoi je pense que…", en: "That’s why I think that…" },
      ],
    },
  },
  {
    slug: "b2-lettre-maire",
    level: "B2",
    title: "Lettre formelle au maire",
    summary: "Propose a concrete improvement for your town in a formal letter.",
    tags: ["formal writing", "argumentation"],
    estimatedMinutes: 35,
    content: {
      type: "writing",
      taskFr:
        "Votre ville souhaite améliorer la vie des habitants. Écrivez une lettre formelle au maire pour proposer un projet précis (transport, espaces verts, culture…). Présentez le problème, votre proposition et ses avantages, et répondez à une objection possible.",
      taskEn:
        "Your town wants to improve residents’ lives. Write a formal letter to the mayor proposing a specific project. Present the problem, your proposal and its benefits, and answer a possible objection.",
      minWords: 250,
      maxWords: 300,
      criteriaEn: [
        "Respects the formal letter format and register",
        "Presents a structured argument with a counter-argument",
        "Uses a varied, precise vocabulary",
        "Controls complex sentences (relative clauses, subjunctive, concession)",
      ],
      usefulPhrases: [
        { fr: "Je me permets de vous écrire afin de…", en: "I am writing to you in order to…" },
        { fr: "Il me semble essentiel que + subjonctif", en: "It seems essential to me that…" },
        { fr: "Certes…, mais…", en: "Admittedly…, but…" },
        {
          fr: "Je vous prie d’agréer, Monsieur le Maire, l’expression de mes salutations distinguées.",
          en: "Yours faithfully (formal closing)",
        },
      ],
    },
  },
];
