import type { LearningMaterialSeed } from "@/domain/materials";

/**
 * Speaking topics — three per CEFR level. Original content written for
 * DELF AI Examiner. Each topic gives the AI teacher an opening question,
 * follow-ups and the expressions the learner should try to use.
 */
export const SPEAKING_TOPICS: LearningMaterialSeed[] = [
  // ── A1 ───────────────────────────────────────────────────────────────────
  {
    slug: "a1-se-presenter",
    level: "A1",
    title: "Se présenter",
    summary: "Say who you are, where you live and what you like.",
    tags: ["identity", "first-steps"],
    estimatedMinutes: 8,
    content: {
      type: "speaking_topic",
      briefEn:
        "Your teacher wants to get to know you. Say your name, where you are from, where you live and one thing you like.",
      openingQuestionFr: "Bonjour ! Comment vous appelez-vous ?",
      followUpQuestionsFr: [
        "Vous habitez où ?",
        "Vous êtes de quelle nationalité ?",
        "Qu’est-ce que vous aimez faire le week-end ?",
        "Vous parlez quelles langues ?",
      ],
      objectivesEn: ["Introduce yourself in simple sentences", "Answer basic personal questions"],
      usefulExpressions: [
        { fr: "Je m’appelle…", en: "My name is…" },
        { fr: "J’habite à…", en: "I live in…" },
        { fr: "Je suis + nationalité", en: "I am + nationality" },
        { fr: "J’aime + infinitif / nom", en: "I like + verb / noun" },
      ],
      grammarFocus: ["present.irregular_verbs", "adjectives.agreement"],
    },
  },
  {
    slug: "a1-ma-famille",
    level: "A1",
    title: "Ma famille",
    summary: "Describe the people in your family.",
    tags: ["family", "description"],
    estimatedMinutes: 8,
    content: {
      type: "speaking_topic",
      briefEn:
        "Talk about your family: who they are, how old they are and one thing about each person.",
      openingQuestionFr: "Parlez-moi de votre famille. Vous avez des frères et sœurs ?",
      followUpQuestionsFr: [
        "Comment s’appelle votre frère ou votre sœur ?",
        "Il ou elle a quel âge ?",
        "Vos parents habitent où ?",
        "Vous avez un animal ?",
      ],
      objectivesEn: ["Describe family members", "Use possessive adjectives"],
      usefulExpressions: [
        { fr: "J’ai un frère et deux sœurs.", en: "I have a brother and two sisters." },
        { fr: "Il a vingt ans.", en: "He is twenty years old." },
        { fr: "Ma mère est professeure.", en: "My mother is a teacher." },
        { fr: "Je n’ai pas d’animal.", en: "I don’t have a pet." },
      ],
      grammarFocus: ["adjectives.agreement", "negation.de_after_negation"],
    },
  },
  {
    slug: "a1-au-cafe",
    level: "A1",
    title: "Commander au café",
    summary: "Order a drink and something to eat, and ask for the bill.",
    tags: ["everyday", "role-play"],
    estimatedMinutes: 6,
    content: {
      type: "speaking_topic",
      briefEn:
        "Role-play: your teacher is the waiter in a Parisian café. Order a drink and a snack, ask the price and pay.",
      openingQuestionFr: "Bonjour ! Qu’est-ce que je vous sers ?",
      followUpQuestionsFr: [
        "Vous voulez quelque chose à manger ?",
        "Sur place ou à emporter ?",
        "Autre chose ?",
        "Vous payez par carte ou en espèces ?",
      ],
      objectivesEn: ["Order politely", "Ask for prices and the bill"],
      usefulExpressions: [
        { fr: "Je voudrais un café, s’il vous plaît.", en: "I would like a coffee, please." },
        { fr: "C’est combien ?", en: "How much is it?" },
        { fr: "L’addition, s’il vous plaît.", en: "The bill, please." },
        { fr: "Par carte, merci.", en: "By card, thank you." },
      ],
      grammarFocus: ["articles.partitive"],
    },
  },

  // ── A2 ───────────────────────────────────────────────────────────────────
  {
    slug: "a2-mon-week-end",
    level: "A2",
    title: "Raconter son week-end",
    summary: "Tell what you did last weekend using the passé composé.",
    tags: ["past", "storytelling"],
    estimatedMinutes: 10,
    content: {
      type: "speaking_topic",
      briefEn:
        "Tell your teacher about last weekend: where you went, who you were with and what you did.",
      openingQuestionFr: "Alors, qu’est-ce que vous avez fait le week-end dernier ?",
      followUpQuestionsFr: [
        "Avec qui êtes-vous sorti(e) ?",
        "Qu’est-ce que vous avez mangé ?",
        "C’était comment ?",
        "Et dimanche, vous vous êtes reposé(e) ?",
      ],
      objectivesEn: ["Narrate past events in order", "Choose être or avoir in the passé composé"],
      usefulExpressions: [
        { fr: "Samedi matin, je suis allé(e)…", en: "On Saturday morning, I went…" },
        { fr: "Ensuite, nous avons…", en: "Then, we…" },
        { fr: "C’était génial / un peu ennuyeux.", en: "It was great / a bit boring." },
        { fr: "Je suis resté(e) à la maison.", en: "I stayed at home." },
      ],
      grammarFocus: ["passe_compose.auxiliary_etre"],
    },
  },
  {
    slug: "a2-au-marche",
    level: "A2",
    title: "Faire ses courses au marché",
    summary: "Buy fruit and vegetables, ask for quantities and compare.",
    tags: ["everyday", "role-play", "food"],
    estimatedMinutes: 8,
    content: {
      type: "speaking_topic",
      briefEn:
        "Role-play at an open-air market. Your teacher runs a stall. Buy what you need for a dinner for four people.",
      openingQuestionFr: "Bonjour ! Qu’est-ce qu’il vous faut aujourd’hui ?",
      followUpQuestionsFr: [
        "Vous en voulez combien ?",
        "Ils sont bien mûrs, vous voulez goûter ?",
        "Je n’ai plus de fraises. Je vous propose des framboises ?",
        "Ça fera douze euros cinquante. Autre chose ?",
      ],
      objectivesEn: ["Ask for quantities", "Use partitive articles and the pronoun en"],
      usefulExpressions: [
        { fr: "Je voudrais un kilo de tomates.", en: "I’d like a kilo of tomatoes." },
        { fr: "J’en prends trois.", en: "I’ll take three (of them)." },
        { fr: "C’est un peu cher.", en: "It’s a bit expensive." },
        { fr: "Ce sera tout, merci.", en: "That will be all, thank you." },
      ],
      grammarFocus: ["articles.partitive", "pronouns.y_en"],
    },
  },
  {
    slug: "a2-organiser-une-sortie",
    level: "A2",
    title: "Organiser une sortie",
    summary: "Make plans with a friend: suggest, accept, refuse politely.",
    tags: ["interaction", "plans"],
    estimatedMinutes: 8,
    content: {
      type: "speaking_topic",
      briefEn:
        "Your teacher plays a friend. Agree on an activity for Saturday: what, where, when and how you get there.",
      openingQuestionFr: "Salut ! Tu es libre samedi ? On pourrait faire quelque chose ensemble.",
      followUpQuestionsFr: [
        "Qu’est-ce que tu proposes ?",
        "Ah, je n’aime pas trop ça… Tu as une autre idée ?",
        "On se retrouve à quelle heure ?",
        "On y va comment ?",
      ],
      objectivesEn: ["Suggest and react to plans", "Use the futur proche and tu forms"],
      usefulExpressions: [
        { fr: "Ça te dit d’aller au cinéma ?", en: "Do you fancy going to the cinema?" },
        { fr: "Bonne idée !", en: "Good idea!" },
        { fr: "Désolé(e), je ne peux pas.", en: "Sorry, I can’t." },
        { fr: "On se retrouve devant la gare.", en: "Let’s meet in front of the station." },
      ],
      grammarFocus: ["register.tu_vous"],
    },
  },

  // ── B1 ───────────────────────────────────────────────────────────────────
  {
    slug: "b1-souvenirs-d-enfance",
    level: "B1",
    title: "Souvenirs d’enfance",
    summary: "Describe your childhood and tell a memorable story.",
    tags: ["past", "storytelling"],
    estimatedMinutes: 12,
    content: {
      type: "speaking_topic",
      briefEn:
        "Describe what your life was like as a child, then tell one specific memory. Mix description (imparfait) and events (passé composé).",
      openingQuestionFr: "Où est-ce que vous habitiez quand vous étiez enfant ?",
      followUpQuestionsFr: [
        "Qu’est-ce que vous aimiez faire après l’école ?",
        "Racontez-moi un souvenir qui vous a marqué.",
        "Qu’est-ce qui s’est passé ensuite ?",
        "Est-ce que votre enfance était très différente de celle des enfants d’aujourd’hui ?",
      ],
      objectivesEn: [
        "Contrast background description and events",
        "Tell a short story with a beginning, middle and end",
      ],
      usefulExpressions: [
        { fr: "Quand j’étais petit(e), …", en: "When I was little, …" },
        { fr: "Tous les étés, nous allions…", en: "Every summer, we used to go…" },
        { fr: "Un jour, il s’est passé quelque chose…", en: "One day, something happened…" },
        { fr: "Je m’en souviens très bien.", en: "I remember it very well." },
      ],
      grammarFocus: ["imparfait_vs_passe_compose"],
    },
  },
  {
    slug: "b1-etudier-a-l-etranger",
    level: "B1",
    title: "Étudier ou travailler à l’étranger",
    summary: "Discuss the advantages and difficulties of living abroad.",
    tags: ["opinion", "experience"],
    estimatedMinutes: 12,
    content: {
      type: "speaking_topic",
      briefEn:
        "Discuss whether studying or working abroad is a good idea. Give your opinion, reasons and an example.",
      openingQuestionFr:
        "Est-ce que vous avez déjà vécu à l’étranger, ou est-ce que vous aimeriez le faire ?",
      followUpQuestionsFr: [
        "Quels sont les avantages, à votre avis ?",
        "Et les difficultés ?",
        "Si vous pouviez partir demain, où iriez-vous ? Pourquoi ?",
        "Qu’est-ce que vous conseilleriez à un ami qui hésite ?",
      ],
      objectivesEn: ["Give and justify an opinion", "Use si + imparfait / conditionnel"],
      usefulExpressions: [
        { fr: "À mon avis, …", en: "In my opinion, …" },
        { fr: "D’un côté… de l’autre…", en: "On the one hand… on the other…" },
        { fr: "Si je pouvais, je partirais…", en: "If I could, I would go…" },
        { fr: "Le plus difficile, c’est de…", en: "The hardest part is…" },
      ],
      grammarFocus: ["conditional.si_clauses", "prepositions.places"],
    },
  },
  {
    slug: "b1-reseaux-sociaux",
    level: "B1",
    title: "Les réseaux sociaux",
    summary: "Share your habits and opinion about social media.",
    tags: ["opinion", "society"],
    estimatedMinutes: 12,
    content: {
      type: "speaking_topic",
      briefEn:
        "Talk about how you use social media and whether it has a positive or negative influence on daily life.",
      openingQuestionFr: "Quels réseaux sociaux utilisez-vous, et pour quoi faire ?",
      followUpQuestionsFr: [
        "Combien de temps y passez-vous par jour, à peu près ?",
        "Est-ce que les réseaux sociaux rapprochent les gens, selon vous ?",
        "Quels sont les dangers pour les adolescents ?",
        "Est-ce que vous pourriez vous en passer pendant un mois ?",
      ],
      objectivesEn: ["Describe habits", "Express agreement, disagreement and nuance"],
      usefulExpressions: [
        { fr: "Je m’en sers surtout pour…", en: "I mainly use it to…" },
        { fr: "Je ne suis pas tout à fait d’accord.", en: "I don’t completely agree." },
        { fr: "Ça dépend de…", en: "It depends on…" },
        { fr: "Par exemple, …", en: "For example, …" },
      ],
      grammarFocus: ["pronouns.y_en", "pronouns.relative"],
    },
  },

  // ── B2 ───────────────────────────────────────────────────────────────────
  {
    slug: "b2-teletravail",
    level: "B2",
    title: "Le télétravail : progrès ou isolement ?",
    summary: "Argue for or against working from home.",
    tags: ["debate", "work"],
    estimatedMinutes: 15,
    content: {
      type: "speaking_topic",
      briefEn:
        "Take a clear position on remote work, structure your argument and defend it when your teacher challenges you.",
      openingQuestionFr:
        "Beaucoup d’entreprises demandent à leurs salariés de revenir au bureau. Qu’en pensez-vous ?",
      followUpQuestionsFr: [
        "Quels sont, selon vous, les arguments les plus solides en faveur du télétravail ?",
        "Certains disent que le télétravail isole les salariés. Que leur répondriez-vous ?",
        "Le télétravail est-il équitable pour tous les métiers ?",
        "Quelle organisation idéale proposeriez-vous ?",
      ],
      objectivesEn: ["Build a structured argument", "Concede a point and counter-argue"],
      usefulExpressions: [
        { fr: "Il est indéniable que…", en: "It is undeniable that…" },
        { fr: "Certes…, mais…", en: "Admittedly…, but…" },
        { fr: "Il faudrait que les entreprises…", en: "Companies would need to…" },
        { fr: "En définitive, …", en: "Ultimately, …" },
      ],
      grammarFocus: ["connectors.argumentation", "subjunctive.after_expressions"],
    },
  },
  {
    slug: "b2-ecologie-au-quotidien",
    level: "B2",
    title: "L’écologie au quotidien",
    summary: "Discuss individual versus collective responsibility for the environment.",
    tags: ["debate", "environment"],
    estimatedMinutes: 15,
    content: {
      type: "speaking_topic",
      briefEn:
        "Discuss whether protecting the environment depends mainly on individual choices or on governments and companies.",
      openingQuestionFr:
        "Selon vous, est-ce que nos gestes quotidiens peuvent vraiment changer quelque chose pour la planète ?",
      followUpQuestionsFr: [
        "Quels efforts êtes-vous prêt(e) à faire, et lesquels vous semblent trop contraignants ?",
        "Faut-il interdire certains produits ou plutôt sensibiliser la population ?",
        "Quel rôle les entreprises devraient-elles jouer ?",
        "Pensez-vous que les jeunes générations soient plus engagées ?",
      ],
      objectivesEn: [
        "Weigh several viewpoints",
        "Express necessity and doubt with the subjunctive",
      ],
      usefulExpressions: [
        { fr: "Il est essentiel que chacun…", en: "It is essential that everyone…" },
        { fr: "Je doute que…", en: "I doubt that…" },
        { fr: "Non seulement…, mais aussi…", en: "Not only…, but also…" },
        { fr: "Cela dit, …", en: "That said, …" },
      ],
      grammarFocus: ["subjunctive.after_expressions", "connectors.argumentation"],
    },
  },
  {
    slug: "b2-intelligence-artificielle-et-emploi",
    level: "B2",
    title: "L’intelligence artificielle et l’emploi",
    summary: "Debate whether AI will create or destroy jobs.",
    tags: ["debate", "technology"],
    estimatedMinutes: 15,
    content: {
      type: "speaking_topic",
      briefEn:
        "Debate the impact of artificial intelligence on work. Give concrete examples and anticipate counter-arguments.",
      openingQuestionFr:
        "On entend souvent que l’intelligence artificielle va remplacer de nombreux métiers. Partagez-vous cette inquiétude ?",
      followUpQuestionsFr: [
        "Quels métiers vous semblent les plus menacés ? Et les plus protégés ?",
        "L’école prépare-t-elle suffisamment les jeunes à ces changements ?",
        "Faudrait-il encadrer l’utilisation de l’IA dans les entreprises ?",
        "Comment voyez-vous votre propre métier dans dix ans ?",
      ],
      objectivesEn: ["Speculate about the future", "Support claims with examples"],
      usefulExpressions: [
        { fr: "Il est fort probable que…", en: "It is very likely that…" },
        { fr: "Prenons l’exemple de…", en: "Let’s take the example of…" },
        { fr: "On pourrait objecter que…", en: "One could object that…" },
        { fr: "À long terme, …", en: "In the long term, …" },
      ],
      grammarFocus: ["future.futur_simple", "connectors.argumentation"],
    },
  },

  // ── C1 ───────────────────────────────────────────────────────────────────
  {
    slug: "c1-la-ville-de-demain",
    level: "C1",
    title: "La ville de demain",
    summary: "Discuss urban planning, mobility and quality of life.",
    tags: ["society", "exposé"],
    estimatedMinutes: 20,
    content: {
      type: "speaking_topic",
      briefEn:
        "Present your vision of a liveable city in 2050 and discuss the trade-offs between density, mobility and nature.",
      openingQuestionFr:
        "À quoi ressemblerait, selon vous, une ville véritablement agréable à vivre en 2050 ?",
      followUpQuestionsFr: [
        "Faut-il restreindre la place de la voiture en centre-ville, quitte à mécontenter certains habitants ?",
        "La densification est-elle compatible avec le bien-être des citadins ?",
        "Quelles inégalités les grands projets urbains risquent-ils de creuser ?",
        "Quelle ville connaissez-vous qui vous paraît exemplaire, et pourquoi ?",
      ],
      objectivesEn: ["Develop a nuanced argument at length", "Use precise, varied vocabulary"],
      usefulExpressions: [
        { fr: "Il convient de distinguer…", en: "One should distinguish…" },
        { fr: "Force est de constater que…", en: "One has to acknowledge that…" },
        { fr: "Loin de moi l’idée de…", en: "Far be it from me to…" },
        { fr: "Tout bien considéré, …", en: "All things considered, …" },
      ],
      grammarFocus: ["concordance.des_temps", "subjunctive.after_expressions"],
    },
  },
  {
    slug: "c1-information-et-desinformation",
    level: "C1",
    title: "S’informer à l’ère de la désinformation",
    summary: "Discuss news, trust in media and fake news.",
    tags: ["media", "society"],
    estimatedMinutes: 20,
    content: {
      type: "speaking_topic",
      briefEn:
        "Discuss how you get your news, why misinformation spreads and who should be responsible for fighting it.",
      openingQuestionFr:
        "Comment vous informez-vous au quotidien, et à quelles sources faites-vous confiance ?",
      followUpQuestionsFr: [
        "Pourquoi les fausses informations circulent-elles plus vite que les vraies, à votre avis ?",
        "Les plateformes devraient-elles être tenues responsables des contenus qu’elles diffusent ?",
        "L’éducation aux médias suffit-elle ?",
        "Comment concilier lutte contre la désinformation et liberté d’expression ?",
      ],
      objectivesEn: ["Discuss abstract issues precisely", "Balance competing principles"],
      usefulExpressions: [
        { fr: "Il serait réducteur de dire que…", en: "It would be simplistic to say that…" },
        { fr: "Cela soulève la question de…", en: "This raises the question of…" },
        { fr: "D’aucuns estiment que…", en: "Some believe that…" },
        { fr: "Il n’en demeure pas moins que…", en: "The fact remains that…" },
      ],
      grammarFocus: ["connectors.argumentation"],
    },
  },
  {
    slug: "c1-semaine-de-quatre-jours",
    level: "C1",
    title: "La semaine de quatre jours",
    summary: "Evaluate shorter working weeks for workers, companies and society.",
    tags: ["work", "debate"],
    estimatedMinutes: 20,
    content: {
      type: "speaking_topic",
      briefEn:
        "Assess the four-day working week from several perspectives and defend a reasoned recommendation.",
      openingQuestionFr:
        "Plusieurs entreprises expérimentent la semaine de quatre jours. Est-ce, selon vous, un modèle d’avenir ?",
      followUpQuestionsFr: [
        "Quels effets pourrait-elle avoir sur la productivité et sur la santé des salariés ?",
        "Ce modèle est-il transposable aux hôpitaux, aux écoles ou aux commerces ?",
        "Le temps libéré serait-il vraiment du temps libre ?",
        "Que recommanderiez-vous à un gouvernement tenté par cette réforme ?",
      ],
      objectivesEn: ["Compare perspectives", "Formulate a recommendation with conditions"],
      usefulExpressions: [
        { fr: "Sous réserve que…", en: "Provided that…" },
        { fr: "Il s’agit avant tout de…", en: "Above all, it is about…" },
        { fr: "On aurait tort de…", en: "It would be wrong to…" },
        { fr: "En somme, …", en: "In short, …" },
      ],
      grammarFocus: ["subjunctive.after_expressions", "conditional.si_clauses"],
    },
  },

  // ── C2 ───────────────────────────────────────────────────────────────────
  {
    slug: "c2-art-et-argent-public",
    level: "C2",
    title: "L’art doit-il être financé par l’État ?",
    summary: "Debate public funding of culture with nuance and rhetorical skill.",
    tags: ["culture", "debate"],
    estimatedMinutes: 25,
    content: {
      type: "speaking_topic",
      briefEn:
        "Defend a sophisticated position on public funding for the arts, handling objections with precision and rhetorical control.",
      openingQuestionFr:
        "En période de restrictions budgétaires, le financement public de la culture vous semble-t-il encore justifiable ?",
      followUpQuestionsFr: [
        "Qui devrait décider de ce qui mérite d’être financé ?",
        "Le mécénat privé menace-t-il l’indépendance des artistes ?",
        "La culture subventionnée profite-t-elle réellement à tous ?",
        "Quelle place accorder aux formes d’art populaires ou numériques ?",
      ],
      objectivesEn: ["Argue with nuance and implicit meaning", "Adapt register deliberately"],
      usefulExpressions: [
        {
          fr: "Il y a là un paradoxe qu’il faut assumer.",
          en: "There is a paradox here that must be faced.",
        },
        { fr: "Sans verser dans…", en: "Without falling into…" },
        { fr: "À supposer même que…", en: "Even supposing that…" },
        {
          fr: "C’est précisément là que le bât blesse.",
          en: "That is precisely where the problem lies.",
        },
      ],
      grammarFocus: ["concordance.des_temps"],
    },
  },
  {
    slug: "c2-ethique-du-progres-scientifique",
    level: "C2",
    title: "Faut-il limiter le progrès scientifique ?",
    summary: "Discuss ethics, responsibility and the limits of research.",
    tags: ["science", "ethics"],
    estimatedMinutes: 25,
    content: {
      type: "speaking_topic",
      briefEn:
        "Explore whether some scientific research should be restricted, drawing on examples and philosophical arguments.",
      openingQuestionFr:
        "La science doit-elle s’imposer des limites, ou toute connaissance est-elle bonne à prendre ?",
      followUpQuestionsFr: [
        "Qui est légitime pour fixer ces limites : les chercheurs, les citoyens, les États ?",
        "Le principe de précaution freine-t-il l’innovation ?",
        "Peut-on séparer la recherche fondamentale de ses applications ?",
        "Quel exemple historique éclaire le mieux ce débat, selon vous ?",
      ],
      objectivesEn: ["Handle abstract, philosophical argument", "Use precise connectors of logic"],
      usefulExpressions: [
        { fr: "On ne saurait réduire ce débat à…", en: "This debate cannot be reduced to…" },
        { fr: "Il importe de rappeler que…", en: "It is important to recall that…" },
        { fr: "Dès lors, …", en: "Consequently, …" },
        { fr: "Quand bien même…", en: "Even if…" },
      ],
      grammarFocus: ["connectors.argumentation", "concordance.des_temps"],
    },
  },
  {
    slug: "c2-identite-et-mondialisation",
    level: "C2",
    title: "Identité culturelle et mondialisation",
    summary: "Debate whether globalisation erodes or enriches cultural identity.",
    tags: ["culture", "society"],
    estimatedMinutes: 25,
    content: {
      type: "speaking_topic",
      briefEn:
        "Discuss the tension between global culture and local identity, including language, food and media.",
      openingQuestionFr:
        "La mondialisation uniformise-t-elle les cultures, ou leur offre-t-elle au contraire de nouveaux moyens d’exister ?",
      followUpQuestionsFr: [
        "Les langues régionales ou minoritaires ont-elles un avenir ?",
        "Faut-il protéger une culture par la loi, par exemple avec des quotas ?",
        "Votre propre identité culturelle a-t-elle évolué au contact d’autres cultures ?",
        "Le français lui-même est-il menacé par l’anglais ?",
      ],
      objectivesEn: [
        "Integrate personal experience into an abstract debate",
        "Show stylistic range",
      ],
      usefulExpressions: [
        { fr: "Il serait illusoire de croire que…", en: "It would be illusory to believe that…" },
        { fr: "Loin de s’opposer, …", en: "Far from being opposed, …" },
        { fr: "Ce qui est en jeu, c’est…", en: "What is at stake is…" },
        { fr: "Pour ma part, …", en: "For my part, …" },
      ],
      grammarFocus: ["connectors.argumentation"],
    },
  },
];
