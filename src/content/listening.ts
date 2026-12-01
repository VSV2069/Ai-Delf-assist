import type { LearningMaterialSeed } from "@/domain/materials";

import { LISTENING_BANK_A } from "./listening-bank-1";
import { LISTENING_BANK_B } from "./listening-bank-2";
import { LISTENING_BANK_C } from "./listening-bank-3";

/** Listening practice: original scripts, read by text-to-speech. */
export const LISTENING: LearningMaterialSeed[] = [
  {
    slug: "a2-message-repondeur",
    level: "A2",
    title: "Un message sur le répondeur",
    summary: "A friend leaves a voicemail about plans for Saturday.",
    tags: ["everyday life", "plans"],
    estimatedMinutes: 8,
    content: {
      type: "listening",
      contextEn:
        "Your friend Clara leaves you a voicemail. Listen and find out what she proposes and what you need to do.",
      scriptFr:
        "Salut, c’est Clara ! J’espère que tu vas bien. Je t’appelle pour samedi. Avec Thomas, on voudrait aller au marché le matin, vers dix heures, et ensuite pique-niquer au parc près de la rivière. Si tu viens, est-ce que tu peux apporter des boissons ? Moi, je prépare une salade et Thomas apporte du pain et du fromage. S’il pleut, on va plutôt au cinéma l’après-midi, il y a un film italien à quinze heures. Rappelle-moi avant vendredi soir, s’il te plaît, mon numéro, c’est toujours le même. Bisous, à bientôt !",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Quand Clara propose-t-elle d’aller au marché ?",
          options: ["Samedi vers dix heures", "Vendredi soir", "Samedi à quinze heures"],
          answerIndex: 0,
          explanationEn: "“Samedi… le matin, vers dix heures.”",
        },
        {
          promptFr: "Qu’est-ce que vous devez apporter ?",
          options: ["Une salade", "Des boissons", "Du pain et du fromage"],
          answerIndex: 1,
          explanationEn: "“Est-ce que tu peux apporter des boissons ?”",
        },
        {
          promptFr: "Que font-ils s’il pleut ?",
          options: ["Ils restent à la maison", "Ils vont au cinéma", "Ils vont au restaurant"],
          answerIndex: 1,
          explanationEn: "“S’il pleut, on va plutôt au cinéma.”",
        },
        {
          promptFr: "Avant quand faut-il rappeler Clara ?",
          options: ["Avant samedi matin", "Avant vendredi soir", "Avant dimanche"],
          answerIndex: 1,
          explanationEn: "“Rappelle-moi avant vendredi soir.”",
        },
      ],
      glossary: [
        { fr: "le répondeur", en: "voicemail" },
        { fr: "pique-niquer", en: "to have a picnic" },
        { fr: "plutôt", en: "rather, instead" },
      ],
    },
  },
  {
    slug: "b1-jardin-partage",
    level: "B1",
    title: "Un jardin partagé dans le quartier",
    summary: "A local radio report about a new community garden.",
    tags: ["city", "community"],
    estimatedMinutes: 10,
    content: {
      type: "listening",
      contextEn:
        "A short report on local radio about a community garden. Listen for who runs it, how it works and what problem it had.",
      scriptFr:
        "Dans le quartier de la gare, un ancien parking abandonné est devenu depuis le printemps un jardin partagé. L’idée vient de l’association des habitants, qui a obtenu l’accord de la mairie l’an dernier. Aujourd’hui, une quarantaine de familles cultivent des légumes et des herbes aromatiques sur de petites parcelles. Chaque membre paie une cotisation de quinze euros par an, et en échange, il s’engage à venir arroser au moins une fois par semaine. Au début, raconte Samira, la présidente de l’association, certains voisins avaient peur du bruit et des déchets. Pour les rassurer, le jardin ferme à vingt heures et un composteur collectif a été installé. Résultat : les plaintes ont presque disparu, et l’école voisine vient désormais une fois par mois avec les élèves pour apprendre à planter des tomates.",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Qu’est-ce qu’il y avait avant le jardin ?",
          options: ["Une école", "Un parking abandonné", "Un marché"],
          answerIndex: 1,
          explanationEn: "“Un ancien parking abandonné est devenu… un jardin partagé.”",
        },
        {
          promptFr: "Que doit faire chaque membre en échange de la cotisation ?",
          options: [
            "Venir arroser au moins une fois par semaine",
            "Vendre ses légumes au marché",
            "Nettoyer le quartier chaque mois",
          ],
          answerIndex: 0,
          explanationEn: "“Il s’engage à venir arroser au moins une fois par semaine.”",
        },
        {
          promptFr: "De quoi certains voisins avaient-ils peur au début ?",
          options: [
            "Du prix de la cotisation",
            "Du bruit et des déchets",
            "Des enfants de l’école",
          ],
          answerIndex: 1,
          explanationEn: "“Certains voisins avaient peur du bruit et des déchets.”",
        },
        {
          promptFr: "Quel est le résultat des mesures prises ?",
          options: [
            "Le jardin a fermé",
            "Les plaintes ont presque disparu",
            "La cotisation a augmenté",
          ],
          answerIndex: 1,
          explanationEn: "“Résultat : les plaintes ont presque disparu.”",
        },
      ],
      glossary: [
        { fr: "une parcelle", en: "a plot (of land)" },
        { fr: "une cotisation", en: "a membership fee" },
        { fr: "désormais", en: "from now on" },
      ],
    },
  },
  {
    slug: "b2-chronique-campagne",
    level: "B2",
    title: "Chronique : partir vivre à la campagne ?",
    summary: "A radio column on people who leave big cities, and the limits of the trend.",
    tags: ["society", "work"],
    estimatedMinutes: 12,
    content: {
      type: "listening",
      contextEn:
        "A radio columnist discusses people leaving big cities for the countryside. Listen for the reasons, the difficulties and the columnist’s conclusion.",
      scriptFr:
        "Depuis quelques années, on entend souvent parler de ces citadins qui quittent les grandes villes pour s’installer à la campagne. Le télétravail a évidemment accéléré le mouvement : si l’on peut travailler depuis chez soi trois jours par semaine, pourquoi payer un loyer très élevé pour un petit appartement ? Pourtant, les chiffres invitent à la prudence. Une partie de ces nouveaux habitants revient en ville au bout de deux ou trois ans. Les raisons sont souvent les mêmes : l’absence de transports en commun, les médecins difficiles à trouver, et un certain isolement social, surtout l’hiver. Les maires des petites communes, eux, sont partagés. Ils se réjouissent de voir les écoles rouvrir des classes, mais ils constatent aussi une hausse des prix de l’immobilier qui pénalise les habitants de longue date. Au fond, partir à la campagne n’est ni une fuite ni une utopie : c’est un projet qui se prépare, et qui réussit d’autant mieux qu’on s’implique dans la vie locale.",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Selon le chroniqueur, qu’est-ce qui a accéléré le mouvement ?",
          options: ["La baisse des loyers en ville", "Le télétravail", "La fermeture des écoles"],
          answerIndex: 1,
          explanationEn: "“Le télétravail a évidemment accéléré le mouvement.”",
        },
        {
          promptFr: "Pourquoi certains nouveaux habitants reviennent-ils en ville ?",
          options: [
            "À cause du manque de transports, de médecins et de l’isolement",
            "Parce que les maires les obligent à partir",
            "Parce que les loyers à la campagne sont trop chers",
          ],
          answerIndex: 0,
          explanationEn: "Transports, doctors and social isolation are named as the usual reasons.",
        },
        {
          promptFr: "Quel effet négatif les maires constatent-ils ?",
          options: [
            "La fermeture de classes",
            "Une hausse des prix de l’immobilier",
            "Une baisse du nombre d’habitants",
          ],
          answerIndex: 1,
          explanationEn:
            "“Une hausse des prix de l’immobilier qui pénalise les habitants de longue date.”",
        },
        {
          promptFr: "Quelle est la conclusion du chroniqueur ?",
          options: [
            "C’est une utopie qui échoue toujours",
            "C’est un projet qui se prépare et réussit mieux avec une implication locale",
            "Il faut interdire le télétravail",
          ],
          answerIndex: 1,
          explanationEn: "“C’est un projet qui se prépare… qu’on s’implique dans la vie locale.”",
        },
      ],
      glossary: [
        { fr: "un citadin", en: "a city dweller" },
        { fr: "se réjouir de", en: "to be glad about" },
        { fr: "de longue date", en: "long-standing" },
      ],
    },
  },
  ...LISTENING_BANK_A,
  ...LISTENING_BANK_B,
  ...LISTENING_BANK_C,
];
