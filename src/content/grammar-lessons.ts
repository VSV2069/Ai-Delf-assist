import type { LearningMaterialSeed } from "@/domain/materials";

/** Grammar lessons with exercises. Original content written for DELF AI Examiner. */
export const GRAMMAR_LESSONS: LearningMaterialSeed[] = [
  {
    slug: "a1-accord-des-adjectifs",
    level: "A1",
    title: "L’accord des adjectifs",
    summary: "Make adjectives agree in gender and number with the noun.",
    tags: ["adjectives", "agreement"],
    estimatedMinutes: 10,
    content: {
      type: "grammar_lesson",
      ruleKey: "adjectives.agreement",
      explanationEn:
        "In French, an adjective takes the gender and number of the noun it describes. Add -e for the feminine and -s for the plural (if the adjective does not already end in -e or -s). Some adjectives change more: beau → belle, gentil → gentille, sportif → sportive, heureux → heureuse.",
      examples: [
        { fr: "un garçon grand / une fille grande", en: "a tall boy / a tall girl" },
        { fr: "des amis sympathiques", en: "nice friends" },
        { fr: "une voiture neuve", en: "a new car" },
        { fr: "des femmes heureuses", en: "happy women" },
      ],
      commonMistakes: [
        { wrong: "une maison grand", right: "une maison grande", whyEn: "Maison is feminine." },
        {
          wrong: "des livres intéressant",
          right: "des livres intéressants",
          whyEn: "Livres is plural.",
        },
      ],
      exercises: [
        {
          type: "fill_blank",
          promptFr: "Ma sœur est très ___ (petit).",
          answer: "petite",
          acceptedAnswers: [],
          explanationEn: "Sœur is feminine singular: petit + e.",
        },
        {
          type: "fill_blank",
          promptFr: "Ils sont ___ (content) de te voir.",
          answer: "contents",
          acceptedAnswers: [],
          explanationEn: "Ils is masculine plural: content + s.",
        },
        {
          type: "multiple_choice",
          promptFr: "C’est une ___ idée !",
          options: ["bon", "bonne", "bons"],
          answerIndex: 1,
          explanationEn: "Idée is feminine: bon becomes bonne (double n).",
        },
        {
          type: "multiple_choice",
          promptFr: "Mes parents sont très ___.",
          options: ["sportif", "sportive", "sportifs"],
          answerIndex: 2,
          explanationEn: "Parents is masculine plural: sportif + s.",
        },
      ],
    },
  },
  {
    slug: "a2-passe-compose-etre-ou-avoir",
    level: "A2",
    title: "Passé composé : être ou avoir ?",
    summary: "Choose the right auxiliary and agree the past participle with être.",
    tags: ["past", "verbs"],
    estimatedMinutes: 12,
    content: {
      type: "grammar_lesson",
      ruleKey: "passe_compose.auxiliary_etre",
      explanationEn:
        "Most verbs form the passé composé with avoir. About fifteen verbs of movement or change of state use être: aller, venir, arriver, partir, entrer, sortir, monter, descendre, naître, mourir, rester, tomber, retourner, passer, devenir (and their compounds such as revenir). All pronominal verbs (se lever, s’amuser) also use être. With être, the past participle agrees with the subject: elle est partie, ils sont arrivés.",
      examples: [
        { fr: "J’ai mangé une crêpe.", en: "I ate a crêpe." },
        { fr: "Je suis allé(e) à Lyon.", en: "I went to Lyon." },
        { fr: "Elle est née en 1998.", en: "She was born in 1998." },
        { fr: "Nous nous sommes promenés au parc.", en: "We went for a walk in the park." },
      ],
      commonMistakes: [
        {
          wrong: "J’ai allé au cinéma.",
          right: "Je suis allé(e) au cinéma.",
          whyEn: "Aller uses être.",
        },
        {
          wrong: "Elle est parti.",
          right: "Elle est partie.",
          whyEn: "With être, the participle agrees with elle.",
        },
        {
          wrong: "Je me suis levé à sept heures (said by a woman).",
          right: "Je me suis levée à sept heures.",
          whyEn: "Pronominal verbs use être and agree with the subject.",
        },
      ],
      exercises: [
        {
          type: "multiple_choice",
          promptFr: "Hier, nous ___ au restaurant.",
          options: ["avons allé", "sommes allés", "sommes allé"],
          answerIndex: 1,
          explanationEn: "Aller uses être, and the participle agrees with nous (plural).",
        },
        {
          type: "fill_blank",
          promptFr: "Marie ___ (arriver) à huit heures.",
          answer: "est arrivée",
          acceptedAnswers: [],
          explanationEn: "Arriver uses être; agree with Marie (feminine): arrivée.",
        },
        {
          type: "fill_blank",
          promptFr: "Ils ___ (regarder) un film.",
          answer: "ont regardé",
          acceptedAnswers: [],
          explanationEn: "Regarder uses avoir; no agreement with the subject.",
        },
        {
          type: "multiple_choice",
          promptFr: "Elle ___ dans l’escalier.",
          options: ["a tombé", "est tombé", "est tombée"],
          answerIndex: 2,
          explanationEn: "Tomber uses être; the participle agrees with elle.",
        },
      ],
    },
  },
  {
    slug: "a2-articles-partitifs",
    level: "A2",
    title: "Les articles partitifs : du, de la, des",
    summary: "Talk about an unspecified quantity of food and drink.",
    tags: ["articles", "food"],
    estimatedMinutes: 10,
    content: {
      type: "grammar_lesson",
      ruleKey: "articles.partitive",
      explanationEn:
        "Use du (masculine), de la (feminine), de l’ (before a vowel) and des (plural) for an unspecified quantity: Je bois du café. After a negation, or after an expression of quantity (beaucoup, un kilo, un peu), they all become de / d’: Je ne bois pas de café. Un kilo de pommes.",
      examples: [
        { fr: "Je voudrais du pain.", en: "I would like some bread." },
        { fr: "Tu prends de la salade ?", en: "Are you having some salad?" },
        { fr: "Il n’y a pas de lait.", en: "There is no milk." },
        { fr: "Beaucoup d’eau, s’il vous plaît.", en: "Lots of water, please." },
      ],
      commonMistakes: [
        {
          wrong: "Je ne mange pas du fromage.",
          right: "Je ne mange pas de fromage.",
          whyEn: "After a negation, du becomes de.",
        },
        {
          wrong: "un kilo des tomates",
          right: "un kilo de tomates",
          whyEn: "After a quantity, use de.",
        },
      ],
      exercises: [
        {
          type: "fill_blank",
          promptFr: "Le matin, je bois ___ thé.",
          answer: "du",
          acceptedAnswers: [],
          explanationEn: "Thé is masculine: du.",
        },
        {
          type: "fill_blank",
          promptFr: "Nous n’avons plus ___ farine.",
          answer: "de",
          acceptedAnswers: [],
          explanationEn: "After the negation ne… plus, use de.",
        },
        {
          type: "multiple_choice",
          promptFr: "Tu veux ___ eau ?",
          options: ["du", "de la", "de l’"],
          answerIndex: 2,
          explanationEn: "Eau starts with a vowel: de l’.",
        },
        {
          type: "multiple_choice",
          promptFr: "Achète un paquet ___ biscuits.",
          options: ["des", "de", "du"],
          answerIndex: 1,
          explanationEn: "After an expression of quantity (un paquet), use de.",
        },
      ],
    },
  },
  {
    slug: "b1-imparfait-ou-passe-compose",
    level: "B1",
    title: "Imparfait ou passé composé ?",
    summary: "Separate background description from completed events in a story.",
    tags: ["past", "storytelling"],
    estimatedMinutes: 15,
    content: {
      type: "grammar_lesson",
      ruleKey: "imparfait_vs_passe_compose",
      explanationEn:
        "Use the imparfait for background and habits: descriptions, feelings, weather, what used to happen, an action in progress. Use the passé composé for completed events that move the story forward, especially with a precise moment (un jour, soudain, à 8 h). A typical pattern: an action in progress (imparfait) is interrupted by an event (passé composé).",
      examples: [
        { fr: "Il pleuvait quand je suis sorti(e).", en: "It was raining when I went out." },
        {
          fr: "Quand j’étais enfant, je jouais au foot tous les samedis.",
          en: "When I was a child, I played football every Saturday.",
        },
        { fr: "Soudain, le téléphone a sonné.", en: "Suddenly, the phone rang." },
        { fr: "J’étais fatigué(e), alors je suis rentré(e).", en: "I was tired, so I went home." },
      ],
      commonMistakes: [
        {
          wrong: "Quand j’ai été petit, j’ai habité à Lyon.",
          right: "Quand j’étais petit, j’habitais à Lyon.",
          whyEn: "Background and long-lasting situations take the imparfait.",
        },
        {
          wrong: "Je dormais quand le réveil sonnait.",
          right: "Je dormais quand le réveil a sonné.",
          whyEn: "The alarm is a single event interrupting the action.",
        },
      ],
      exercises: [
        {
          type: "multiple_choice",
          promptFr: "Hier soir, je ___ la télévision quand mon frère est arrivé.",
          options: ["ai regardé", "regardais", "regarde"],
          answerIndex: 1,
          explanationEn: "An action in progress interrupted by an event: imparfait.",
        },
        {
          type: "multiple_choice",
          promptFr: "Un jour, nous ___ un chat dans le jardin.",
          options: ["avons trouvé", "trouvions", "trouvons"],
          answerIndex: 0,
          explanationEn: "A single event with un jour: passé composé.",
        },
        {
          type: "fill_blank",
          promptFr: "Chaque été, ma grand-mère ___ (faire) des confitures.",
          answer: "faisait",
          acceptedAnswers: [],
          explanationEn: "A repeated habit in the past: imparfait.",
        },
        {
          type: "fill_blank",
          promptFr: "Il faisait beau, alors nous ___ (décider) d’aller à la plage.",
          answer: "avons décidé",
          acceptedAnswers: [],
          explanationEn: "The decision is an event that moves the story forward: passé composé.",
        },
      ],
    },
  },
  {
    slug: "b1-pronoms-relatifs",
    level: "B1",
    title: "Les pronoms relatifs : qui, que, où, dont",
    summary: "Link ideas in one sentence instead of repeating nouns.",
    tags: ["pronouns", "syntax"],
    estimatedMinutes: 15,
    content: {
      type: "grammar_lesson",
      ruleKey: "pronouns.relative",
      explanationEn:
        "Qui replaces the subject of the verb that follows (la femme qui parle). Que replaces the direct object (le livre que je lis). Où replaces a place or a time (la ville où je suis né, le jour où il est arrivé). Dont replaces a complement introduced by de (le film dont je t’ai parlé — parler de; l’ami dont le frère est médecin).",
      examples: [
        { fr: "C’est un professeur qui explique bien.", en: "He is a teacher who explains well." },
        {
          fr: "La chanson que tu écoutes est magnifique.",
          en: "The song you are listening to is beautiful.",
        },
        {
          fr: "Je me souviens du jour où nous nous sommes rencontrés.",
          en: "I remember the day we met.",
        },
        { fr: "C’est le livre dont j’ai besoin.", en: "It’s the book I need." },
      ],
      commonMistakes: [
        {
          wrong: "Le film que je t’ai parlé.",
          right: "Le film dont je t’ai parlé.",
          whyEn: "Parler de → dont.",
        },
        {
          wrong: "La personne que habite ici.",
          right: "La personne qui habite ici.",
          whyEn: "The pronoun is the subject of habite → qui.",
        },
      ],
      exercises: [
        {
          type: "multiple_choice",
          promptFr: "C’est la ville ___ j’ai grandi.",
          options: ["que", "où", "dont"],
          answerIndex: 1,
          explanationEn: "A place: où.",
        },
        {
          type: "multiple_choice",
          promptFr: "Voici le collègue ___ je t’ai parlé.",
          options: ["dont", "que", "qui"],
          answerIndex: 0,
          explanationEn: "Parler de quelqu’un → dont.",
        },
        {
          type: "fill_blank",
          promptFr: "Le gâteau ___ tu as préparé est délicieux.",
          answer: "que",
          acceptedAnswers: ["qu’"],
          explanationEn: "Gâteau is the direct object of préparer → que.",
        },
        {
          type: "fill_blank",
          promptFr: "J’ai un ami ___ parle cinq langues.",
          answer: "qui",
          acceptedAnswers: [],
          explanationEn: "The pronoun is the subject of parle → qui.",
        },
      ],
    },
  },
  {
    slug: "b2-subjonctif-apres-expressions",
    level: "B2",
    title: "Le subjonctif après les expressions de nécessité, d’émotion et de doute",
    summary: "Use the subjunctive after il faut que, je doute que, bien que…",
    tags: ["subjunctive", "argumentation"],
    estimatedMinutes: 18,
    content: {
      type: "grammar_lesson",
      ruleKey: "subjunctive.after_expressions",
      explanationEn:
        "The subjunctive follows que after expressions of necessity (il faut que, il est essentiel que), will (je veux que), emotion (je suis content que), doubt (je doute que, je ne pense pas que) and certain conjunctions (bien que, pour que, avant que, à condition que). Expressions of certainty (je pense que, il est sûr que) take the indicative. If both clauses share the same subject, use an infinitive instead: je veux partir, not je veux que je parte.",
      examples: [
        { fr: "Il faut que nous agissions rapidement.", en: "We need to act quickly." },
        {
          fr: "Je doute que cette mesure soit efficace.",
          en: "I doubt this measure is effective.",
        },
        { fr: "Bien qu’il fasse froid, ils sortent.", en: "Although it is cold, they go out." },
        { fr: "Je pense que c’est une bonne idée.", en: "I think it’s a good idea. (indicative)" },
      ],
      commonMistakes: [
        {
          wrong: "Il faut que tu viens.",
          right: "Il faut que tu viennes.",
          whyEn: "Il faut que takes the subjunctive.",
        },
        {
          wrong: "Je pense que ce soit vrai.",
          right: "Je pense que c’est vrai.",
          whyEn: "Affirmative penser que expresses certainty → indicative.",
        },
        {
          wrong: "Je veux que je réussisse.",
          right: "Je veux réussir.",
          whyEn: "Same subject in both clauses → infinitive.",
        },
      ],
      exercises: [
        {
          type: "fill_blank",
          promptFr: "Il est essentiel que chacun ___ (faire) un effort.",
          answer: "fasse",
          acceptedAnswers: [],
          explanationEn: "Il est essentiel que → subjunctive of faire: fasse.",
        },
        {
          type: "multiple_choice",
          promptFr: "Je ne crois pas qu’il ___ raison.",
          options: ["a", "ait", "aura"],
          answerIndex: 1,
          explanationEn: "Negative croire que expresses doubt → subjunctive: ait.",
        },
        {
          type: "multiple_choice",
          promptFr: "Je suis sûr qu’elle ___ demain.",
          options: ["vienne", "viendra", "venir"],
          answerIndex: 1,
          explanationEn: "Être sûr que expresses certainty → indicative.",
        },
        {
          type: "fill_blank",
          promptFr: "Je t’explique pour que tu ___ (comprendre).",
          answer: "comprennes",
          acceptedAnswers: [],
          explanationEn: "Pour que → subjunctive: comprennes.",
        },
      ],
    },
  },
];
