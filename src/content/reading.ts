import type { LearningMaterialSeed } from "@/domain/materials";

import { READING_BANK_A } from "./reading-bank-1";
import { READING_BANK_B } from "./reading-bank-2";
import { READING_BANK_C } from "./reading-bank-3";

/** Reading practice: original texts with comprehension questions. */
export const READING: LearningMaterialSeed[] = [
  {
    slug: "a2-annonce-colocation",
    level: "A2",
    title: "Une annonce de colocation",
    summary: "Read a flat-share advert and find the key information.",
    tags: ["housing"],
    estimatedMinutes: 8,
    content: {
      type: "reading",
      textTitleFr: "Chambre libre dans une colocation à Nantes",
      textFr:
        "Bonjour ! Nous sommes deux étudiants, Léo et Inès, et nous cherchons une troisième personne pour notre appartement près du centre-ville de Nantes. La chambre fait douze mètres carrés, elle est meublée et donne sur un petit jardin. Le loyer est de 380 euros par mois, charges comprises (eau, électricité et internet). La cuisine et la salle de bains sont partagées. L’appartement est à cinq minutes à pied du tramway et à dix minutes de l’université. Nous sommes calmes pendant la semaine, mais nous aimons cuisiner ensemble le dimanche soir. Les animaux ne sont pas acceptés, car Inès est allergique aux chats. La chambre est libre à partir du 1er septembre. Pour visiter, envoyez-nous un message avec une courte présentation.",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Combien coûte la chambre par mois ?",
          options: ["380 euros, charges comprises", "380 euros, plus l’électricité", "312 euros"],
          answerIndex: 0,
          explanationEn: "“Le loyer est de 380 euros par mois, charges comprises.”",
        },
        {
          promptFr: "Qu’est-ce qui est partagé ?",
          options: ["La chambre", "La cuisine et la salle de bains", "Le jardin seulement"],
          answerIndex: 1,
          explanationEn: "“La cuisine et la salle de bains sont partagées.”",
        },
        {
          promptFr: "Pourquoi les animaux ne sont-ils pas acceptés ?",
          options: [
            "Parce que l’appartement est trop petit",
            "Parce qu’Inès est allergique aux chats",
            "Parce que le propriétaire refuse",
          ],
          answerIndex: 1,
          explanationEn: "“Inès est allergique aux chats.”",
        },
        {
          promptFr: "Que faut-il faire pour visiter ?",
          options: [
            "Téléphoner le dimanche soir",
            "Envoyer un message avec une courte présentation",
            "Aller directement à l’université",
          ],
          answerIndex: 1,
          explanationEn: "“Envoyez-nous un message avec une courte présentation.”",
        },
      ],
      glossary: [
        { fr: "une colocation", en: "a flat share" },
        { fr: "meublé(e)", en: "furnished" },
        { fr: "charges comprises", en: "bills included" },
      ],
    },
  },
  {
    slug: "b1-courriel-reclamation",
    level: "B1",
    title: "Un courriel de réclamation",
    summary: "A customer complains about a delayed and damaged order.",
    tags: ["shopping", "formal writing"],
    estimatedMinutes: 10,
    content: {
      type: "reading",
      textTitleFr: "Objet : commande n° 48213 — livraison en retard et produit abîmé",
      textFr:
        "Madame, Monsieur,\n\nLe 3 octobre, j’ai commandé sur votre site une lampe de bureau, livrée en principe sous cinq jours ouvrés. Or, je ne l’ai reçue que le 21 octobre, soit plus de deux semaines après la date prévue, sans aucune information de votre part malgré deux messages envoyés à votre service client.\n\nDe plus, à l’ouverture du colis, j’ai constaté que le pied de la lampe était fissuré. Je vous joins deux photos qui le montrent clairement. L’emballage, lui, ne présentait aucun dommage, ce qui laisse penser que le produit était déjà abîmé au moment de l’expédition.\n\nJe vous demande donc soit l’envoi d’une lampe neuve dans les plus brefs délais, soit le remboursement complet de ma commande, frais de livraison inclus. Je reste disponible pour vous renvoyer l’article si nécessaire, à condition que les frais de retour soient à votre charge.\n\nDans l’attente de votre réponse, je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.\n\nPaul Renaud",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Quel est le premier problème mentionné ?",
          options: [
            "La lampe ne fonctionne pas",
            "La livraison est arrivée très en retard",
            "Le site a refusé la commande",
          ],
          answerIndex: 1,
          explanationEn: "Ordered on 3 October, received on 21 October.",
        },
        {
          promptFr: "Pourquoi Paul pense-t-il que la lampe était abîmée avant l’envoi ?",
          options: [
            "Parce que l’emballage n’était pas abîmé",
            "Parce que le livreur l’a dit",
            "Parce que la lampe était d’occasion",
          ],
          answerIndex: 0,
          explanationEn: "“L’emballage… ne présentait aucun dommage.”",
        },
        {
          promptFr: "Que demande Paul ?",
          options: [
            "Une réduction sur sa prochaine commande",
            "Une lampe neuve ou un remboursement complet",
            "Seulement le remboursement des frais de livraison",
          ],
          answerIndex: 1,
          explanationEn: "“Soit l’envoi d’une lampe neuve… soit le remboursement complet.”",
        },
        {
          promptFr: "À quelle condition accepte-t-il de renvoyer la lampe ?",
          options: [
            "Si l’entreprise paie les frais de retour",
            "Si on lui envoie d’abord une nouvelle lampe",
            "Il refuse de la renvoyer",
          ],
          answerIndex: 0,
          explanationEn: "“À condition que les frais de retour soient à votre charge.”",
        },
      ],
      glossary: [
        { fr: "une réclamation", en: "a complaint" },
        { fr: "jours ouvrés", en: "working days" },
        { fr: "à votre charge", en: "at your expense" },
      ],
    },
  },
  {
    slug: "b2-cafes-reparation",
    level: "B2",
    title: "Les cafés de réparation",
    summary: "An article about repair cafés and what they say about consumption.",
    tags: ["environment", "society"],
    estimatedMinutes: 12,
    content: {
      type: "reading",
      textTitleFr: "Réparer plutôt que jeter : le succès discret des cafés de réparation",
      textFr:
        "Un samedi après-midi, dans une salle municipale, une dizaine de personnes attendent leur tour, un grille-pain ou une radio sous le bras. Autour des tables, des bénévoles — retraités, étudiants, bricoleurs passionnés — démontent, testent, soudent. Le principe des cafés de réparation est simple : on n’y vient pas pour faire réparer son objet, mais pour apprendre à le réparer soi-même, accompagné de quelqu’un qui sait faire.\n\nCe détail change tout. Les organisateurs insistent : il ne s’agit pas de concurrencer les artisans réparateurs, mais de redonner aux habitants une compétence qu’ils ont perdue. Beaucoup découvrent qu’une panne qui semblait définitive tient parfois à un simple fusible ou à un câble mal fixé. Selon les associations, près de deux objets sur trois repartent en état de marche.\n\nLe succès de ces initiatives ne s’explique pas seulement par l’argent économisé. Les participants évoquent aussi le plaisir de la rencontre et une forme de fierté retrouvée. Certains y voient même une critique implicite de l’obsolescence programmée, c’est-à-dire de produits conçus pour durer peu.\n\nReste une limite : sans pièces détachées disponibles à un prix raisonnable, la bonne volonté ne suffit pas. C’est pourquoi plusieurs associations demandent aux fabricants de rendre les manuels de réparation accessibles à tous.",
      sourceLabel: "Original practice text written for DELF AI Examiner",
      questions: [
        {
          promptFr: "Quel est le principe d’un café de réparation ?",
          options: [
            "Faire réparer son objet gratuitement par un professionnel",
            "Apprendre à réparer soi-même avec l’aide d’un bénévole",
            "Acheter des objets d’occasion",
          ],
          answerIndex: 1,
          explanationEn:
            "“Pour apprendre à le réparer soi-même, accompagné de quelqu’un qui sait faire.”",
        },
        {
          promptFr: "Quelle est la position des organisateurs vis-à-vis des artisans ?",
          options: [
            "Ils veulent les remplacer",
            "Ils ne veulent pas leur faire concurrence",
            "Ils travaillent pour eux",
          ],
          answerIndex: 1,
          explanationEn: "“Il ne s’agit pas de concurrencer les artisans réparateurs.”",
        },
        {
          promptFr: "Selon le texte, le succès s’explique aussi par…",
          options: [
            "le plaisir de la rencontre et la fierté",
            "l’obligation imposée par la mairie",
            "la vente des objets réparés",
          ],
          answerIndex: 0,
          explanationEn: "“Le plaisir de la rencontre et une forme de fierté retrouvée.”",
        },
        {
          promptFr: "Quelle limite le texte mentionne-t-il ?",
          options: [
            "Le manque de bénévoles",
            "Le manque de pièces détachées à un prix raisonnable",
            "Le manque de salles municipales",
          ],
          answerIndex: 1,
          explanationEn:
            "“Sans pièces détachées disponibles à un prix raisonnable, la bonne volonté ne suffit pas.”",
        },
      ],
      glossary: [
        { fr: "un bénévole", en: "a volunteer" },
        { fr: "l’obsolescence programmée", en: "planned obsolescence" },
        { fr: "une pièce détachée", en: "a spare part" },
      ],
    },
  },
  ...READING_BANK_A,
  ...READING_BANK_B,
  ...READING_BANK_C,
];
