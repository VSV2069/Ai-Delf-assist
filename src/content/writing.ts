import type { LearningMaterialSeed } from "@/domain/materials";

import { WRITING_BANK_A } from "./writing-bank-1";
import { WRITING_BANK_B } from "./writing-bank-2";
import { WRITING_BANK_C } from "./writing-bank-3";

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
      modelAnswerFr:
        "Salut Hugo !\nSamedi 14 juin, je fête mon anniversaire et je t’invite ! La fête commence à 19 heures chez moi, 12 rue des Lilas. On va manger un grand gâteau au chocolat, écouter de la musique et danser dans le jardin s’il fait beau. Tu peux venir avec ta sœur, si tu veux. Apporte seulement ta bonne humeur !\nRéponds-moi avant jeudi, s’il te plaît, pour savoir combien de pizzas commander.\nÀ bientôt,\nClara",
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
      modelAnswerFr:
        "À mon avis, interdire complètement les réseaux sociaux aux moins de quinze ans n’est pas une bonne solution, même si je comprends l’inquiétude des parents.\nD’abord, ces applications ne servent pas seulement à se distraire : beaucoup d’adolescents les utilisent pour garder le contact avec leurs amis, s’organiser pour les devoirs ou découvrir des passions. Par exemple, mon neveu a appris à jouer de la guitare grâce à des vidéos partagées par d’autres jeunes.\nDe plus, une interdiction serait facile à contourner. Les jeunes créeraient des comptes avec une fausse date de naissance et les parents perdraient tout contrôle.\nCependant, il est vrai que les réseaux sociaux présentent des dangers : le harcèlement, les fausses informations ou le temps passé devant l’écran au lieu de dormir. C’est pourquoi je pense qu’il vaut mieux accompagner les enfants : limiter le temps d’écran, parler avec eux de ce qu’ils voient et leur apprendre à protéger leurs données.\nDonc, plutôt qu’interdire, éduquons : c’est plus difficile, mais beaucoup plus efficace.",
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
      modelAnswerFr:
        "Monsieur le Maire,\n\nJe me permets de vous écrire afin de vous proposer un projet qui, me semble-t-il, améliorerait sensiblement la vie des habitants de notre quartier : la transformation du parking situé derrière la médiathèque en jardin partagé.\n\nAujourd’hui, ce parking reste presque vide en dehors du marché du samedi, alors que les familles du centre-ville manquent cruellement d’espaces verts. Les enfants jouent sur les trottoirs et les personnes âgées n’ont guère d’endroits ombragés où se reposer pendant l’été, de plus en plus chaud.\n\nUn jardin partagé offrirait des parcelles cultivées par des associations et des écoles, quelques bancs et une aire de jeux. Outre son intérêt écologique, puisqu’il rafraîchirait le quartier, il favoriserait les rencontres entre générations, que la municipalité cherche justement à encourager.\n\nCertes, on m’objectera que les commerçants du marché ont besoin de places de stationnement. Il me semble toutefois essentiel que cette question soit résolue autrement : le parking de la gare, à cinq minutes à pied, reste largement disponible le samedi matin, et une navette pourrait y être mise en place à moindre coût.\n\nEnfin, ce projet pourrait être réalisé progressivement et à un coût limité : une première partie du parking serait aménagée dès le printemps, à titre d’essai, puis le jardin serait agrandi si les habitants s’en emparent. Un bilan public, au bout d’un an, permettrait de décider de la suite en toute transparence.\n\nJe serais heureux de présenter ce projet plus en détail lors d’une prochaine réunion du conseil de quartier, avec plusieurs habitants déjà prêts à s’y investir.\n\nJe vous prie d’agréer, Monsieur le Maire, l’expression de mes salutations distinguées.\n\nJulien Morel",
    },
  },
  ...WRITING_BANK_A,
  ...WRITING_BANK_B,
  ...WRITING_BANK_C,
];
