import type { LearningMaterialSeed } from "@/domain/materials";

import { listeningTest, q } from "./bank-helpers";

/** Listening practice tests, A1–A2 (original scripts, read by text-to-speech). */
export const LISTENING_BANK_A: LearningMaterialSeed[] = [
  // ── A1 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "a1-annonce-gare-quai",
    level: "A1",
    title: "Une annonce à la gare",
    summary: "A short station announcement about a train.",
    tags: ["travel", "announcements"],
    minutes: 5,
    contextEn: "You are at the train station. Listen to the announcement about your train.",
    script:
      "Mesdames et messieurs, votre attention, s’il vous plaît. Le train numéro 4512 à destination de Bordeaux partira du quai numéro 3 à 14 h 25. Ce train a un retard de dix minutes. La voiture-bar se trouve au milieu du train, voiture 4. Nous vous rappelons que le billet doit être validé avant de monter dans le train. Merci et bon voyage.",
    questions: [
      q("Où va le train ?", ["À Bordeaux", "À Lyon", "À Paris"], 0, "“À destination de Bordeaux.”"),
      q("De quel quai part le train ?", ["Quai 4", "Quai 3", "Quai 25"], 1, "“Du quai numéro 3.”"),
      q(
        "Combien de minutes de retard a le train ?",
        ["Cinq", "Dix", "Vingt-cinq"],
        1,
        "“Un retard de dix minutes.”",
      ),
      q(
        "Où est la voiture-bar ?",
        ["Au début du train", "Au milieu du train", "À la fin du train"],
        1,
        "“Au milieu du train, voiture 4.”",
      ),
    ],
    glossary: [
      ["le quai", "the platform"],
      ["valider", "to validate (a ticket)"],
    ],
  }),
  listeningTest({
    slug: "a1-message-anniversaire",
    level: "A1",
    title: "Une invitation d’anniversaire",
    summary: "A voicemail inviting you to a birthday party.",
    tags: ["invitations", "messages"],
    minutes: 5,
    contextEn: "Your friend Inès leaves you a voicemail. Listen and note the details of the party.",
    script:
      "Coucou, c’est Inès ! Samedi, c’est mon anniversaire, j’ai vingt-cinq ans ! Je fais une petite fête chez moi, à partir de 20 heures. Mon adresse, c’est 12, rue des Lilas, au deuxième étage. Il y a de la musique et des pizzas. Tu peux venir avec ton frère, pas de problème ! Pas besoin de cadeau, mais si tu veux, apporte un dessert. Réponds-moi par message avant jeudi. Bisous !",
    questions: [
      q(
        "Quel âge a Inès samedi ?",
        ["Vingt ans", "Vingt-deux ans", "Vingt-cinq ans"],
        2,
        "“J’ai vingt-cinq ans !”",
      ),
      q(
        "À quelle heure commence la fête ?",
        ["À 18 heures", "À 20 heures", "À 22 heures"],
        1,
        "“À partir de 20 heures.”",
      ),
      q(
        "Avec qui pouvez-vous venir ?",
        ["Avec votre frère", "Avec votre chien", "Avec vos parents"],
        0,
        "“Tu peux venir avec ton frère.”",
      ),
      q(
        "Qu’est-ce que vous pouvez apporter ?",
        ["Un cadeau", "Une pizza", "Un dessert"],
        2,
        "“Si tu veux, apporte un dessert.”",
      ),
    ],
    glossary: [
      ["coucou", "hi (informal)"],
      ["un cadeau", "a present"],
    ],
  }),
  listeningTest({
    slug: "a1-supermarche-promotions",
    level: "A1",
    title: "Les promotions du supermarché",
    summary: "A supermarket announcement about today’s offers.",
    tags: ["shopping", "announcements"],
    minutes: 5,
    contextEn:
      "You are shopping in a supermarket. Listen to the announcement about today’s special offers.",
    script:
      "Chers clients, bienvenue dans votre supermarché ! Aujourd’hui, profitez de nos promotions. Les fraises sont à 2 euros la barquette. Au rayon boulangerie, deux baguettes achetées, la troisième est gratuite. Le café est à moitié prix jusqu’à 18 heures. Et n’oubliez pas : le magasin ferme exceptionnellement à 19 heures ce soir. Merci de votre visite et bonnes courses !",
    questions: [
      q(
        "Combien coûtent les fraises ?",
        ["1 euro la barquette", "2 euros la barquette", "3 euros la barquette"],
        1,
        "“Les fraises sont à 2 euros la barquette.”",
      ),
      q(
        "Quelle offre y a-t-il pour les baguettes ?",
        ["La troisième est gratuite", "Elles sont à moitié prix", "Elles coûtent 1 euro"],
        0,
        "“Deux baguettes achetées, la troisième est gratuite.”",
      ),
      q(
        "Qu’est-ce qui est à moitié prix ?",
        ["Le café", "Le thé", "Le lait"],
        0,
        "“Le café est à moitié prix.”",
      ),
      q(
        "À quelle heure le magasin ferme-t-il ce soir ?",
        ["À 18 heures", "À 19 heures", "À 20 heures"],
        1,
        "“Le magasin ferme exceptionnellement à 19 heures.”",
      ),
    ],
    glossary: [
      ["une barquette", "a punnet / small tray"],
      ["à moitié prix", "half price"],
    ],
  }),
  listeningTest({
    slug: "a1-presentation-classe",
    level: "A1",
    title: "Une étudiante se présente",
    summary: "A new student introduces herself to the class.",
    tags: ["introductions", "school"],
    minutes: 5,
    contextEn: "It is the first day of a French class. A new student introduces herself. Listen.",
    script:
      "Bonjour à tous ! Je m’appelle Sofia, j’ai vingt et un ans et je suis portugaise. J’habite à Lisbonne, mais maintenant je suis à Paris pour mes études. J’étudie l’architecture. J’ai un frère et une sœur. Le week-end, j’aime aller au musée et faire du vélo. Je parle portugais, anglais et un peu français. Je voudrais parler mieux français pour travailler en France. Merci !",
    questions: [
      q(
        "Quelle est la nationalité de Sofia ?",
        ["Espagnole", "Portugaise", "Italienne"],
        1,
        "“Je suis portugaise.”",
      ),
      q(
        "Qu’étudie-t-elle ?",
        ["La médecine", "L’architecture", "Le français"],
        1,
        "“J’étudie l’architecture.”",
      ),
      q(
        "Qu’aime-t-elle faire le week-end ?",
        ["Aller au musée et faire du vélo", "Cuisiner", "Regarder la télévision"],
        0,
        "“J’aime aller au musée et faire du vélo.”",
      ),
      q(
        "Pourquoi veut-elle mieux parler français ?",
        ["Pour voyager", "Pour travailler en France", "Pour sa famille"],
        1,
        "“Pour travailler en France.”",
      ),
    ],
    glossary: [
      ["les études", "studies"],
      ["mieux", "better"],
    ],
  }),
  listeningTest({
    slug: "a1-meteo-radio-matin",
    level: "A1",
    title: "La météo du jour",
    summary: "A short radio weather forecast.",
    tags: ["weather", "radio"],
    minutes: 4,
    contextEn:
      "You are listening to the radio in the morning. Listen to the weather forecast for today.",
    script:
      "Bonjour, voici la météo pour aujourd’hui, mardi. Ce matin, il fait froid : trois degrés seulement à Lille et à Paris. Dans le sud, à Marseille, il fait beau et il y a du soleil. Cet après-midi, il pleut dans l’ouest, à Nantes et à Rennes. Le soir, il y a beaucoup de vent sur la mer. Prenez votre parapluie et un manteau chaud ! Bonne journée.",
    questions: [
      q("Quel jour sommes-nous ?", ["Lundi", "Mardi", "Mercredi"], 1, "“Pour aujourd’hui, mardi.”"),
      q(
        "Quel temps fait-il à Marseille ?",
        ["Il pleut", "Il fait beau", "Il neige"],
        1,
        "“À Marseille, il fait beau et il y a du soleil.”",
      ),
      q(
        "Où pleut-il cet après-midi ?",
        ["Dans l’ouest", "Dans le sud", "À Paris"],
        0,
        "“Cet après-midi, il pleut dans l’ouest.”",
      ),
      q(
        "Qu’est-ce que la radio conseille d’emporter ?",
        ["Des lunettes de soleil", "Un parapluie et un manteau", "Un maillot de bain"],
        1,
        "“Prenez votre parapluie et un manteau chaud !”",
      ),
    ],
    glossary: [
      ["un parapluie", "an umbrella"],
      ["le vent", "the wind"],
    ],
  }),
  listeningTest({
    slug: "a1-rendez-vous-medecin",
    level: "A1",
    title: "Un rendez-vous chez le médecin",
    summary: "A doctor’s office confirms an appointment by phone.",
    tags: ["health", "messages"],
    minutes: 5,
    contextEn: "The doctor’s office leaves you a message about your appointment. Listen.",
    script:
      "Bonjour, ici le cabinet du docteur Moreau. Je vous appelle pour votre rendez-vous. Votre rendez-vous n’est pas lundi, il est mercredi 15 mai à 10 h 30. Merci d’arriver dix minutes avant. N’oubliez pas votre carte Vitale et votre ordonnance. Le cabinet est au 5, avenue de la République, au premier étage. Si vous ne pouvez pas venir, appelez-nous au 01 43 22 18 90. Au revoir.",
    questions: [
      q(
        "Quel jour est le rendez-vous ?",
        ["Lundi", "Mercredi", "Vendredi"],
        1,
        "“Il est mercredi 15 mai.”",
      ),
      q(
        "À quelle heure est le rendez-vous ?",
        ["À 10 h", "À 10 h 30", "À 15 h"],
        1,
        "“À 10 h 30.”",
      ),
      q(
        "Quand faut-il arriver ?",
        ["Dix minutes avant", "À l’heure exacte", "Une heure avant"],
        0,
        "“Merci d’arriver dix minutes avant.”",
      ),
      q(
        "Qu’est-ce qu’il faut apporter ?",
        ["La carte Vitale et l’ordonnance", "Une photo", "De l’argent liquide seulement"],
        0,
        "“N’oubliez pas votre carte Vitale et votre ordonnance.”",
      ),
    ],
    glossary: [
      ["le cabinet", "the (doctor’s) practice"],
      ["une ordonnance", "a prescription"],
    ],
  }),
  listeningTest({
    slug: "a1-visite-appartement",
    level: "A1",
    title: "La visite d’un appartement",
    summary: "An estate agent describes a small flat.",
    tags: ["housing"],
    minutes: 5,
    contextEn: "You are looking for a flat. An estate agent describes an apartment to you. Listen.",
    script:
      "Alors, voici l’appartement. Il est au quatrième étage, mais il y a un ascenseur. Ici, c’est le salon : il est grand et très clair, avec deux fenêtres. La cuisine est à gauche, elle est petite mais moderne. Il y a une chambre et une salle de bains avec une douche. Le loyer est de 650 euros par mois, avec les charges. L’appartement est libre le premier juin. Les animaux sont acceptés.",
    questions: [
      q(
        "À quel étage est l’appartement ?",
        ["Au deuxième", "Au quatrième", "Au rez-de-chaussée"],
        1,
        "“Il est au quatrième étage.”",
      ),
      q(
        "Comment est le salon ?",
        ["Petit et sombre", "Grand et clair", "Sans fenêtre"],
        1,
        "“Il est grand et très clair.”",
      ),
      q("Combien de chambres y a-t-il ?", ["Une", "Deux", "Trois"], 0, "“Il y a une chambre.”"),
      q(
        "Quand l’appartement est-il libre ?",
        ["Le premier mai", "Le premier juin", "Tout de suite"],
        1,
        "“L’appartement est libre le premier juin.”",
      ),
    ],
    glossary: [
      ["un ascenseur", "a lift"],
      ["le loyer", "the rent"],
      ["les charges", "service charges"],
    ],
  }),
  listeningTest({
    slug: "a1-programme-sortie-scolaire",
    level: "A1",
    title: "Une sortie scolaire",
    summary: "A teacher explains the plan for a school trip.",
    tags: ["school", "plans"],
    minutes: 5,
    contextEn: "A teacher explains a school trip to the parents. Listen to the plan for the day.",
    script:
      "Bonjour à tous les parents. Jeudi prochain, la classe va au zoo. Le bus part de l’école à 8 h 30. Les enfants doivent arriver à 8 h 15. Le matin, nous visitons le zoo avec un guide. À midi, nous mangeons au parc : chaque enfant apporte un pique-nique et une bouteille d’eau. L’après-midi, il y a un atelier sur les oiseaux. Nous revenons à l’école à 16 h 30. Merci !",
    questions: [
      q("Où va la classe ?", ["Au musée", "Au zoo", "À la piscine"], 1, "“La classe va au zoo.”"),
      q(
        "À quelle heure les enfants doivent-ils arriver ?",
        ["À 8 h 15", "À 8 h 30", "À 9 h"],
        0,
        "“Les enfants doivent arriver à 8 h 15.”",
      ),
      q(
        "Qu’est-ce que les enfants apportent ?",
        ["Un pique-nique et de l’eau", "De l’argent", "Un livre"],
        0,
        "“Chaque enfant apporte un pique-nique et une bouteille d’eau.”",
      ),
      q(
        "Sur quoi est l’atelier de l’après-midi ?",
        ["Les poissons", "Les oiseaux", "Les arbres"],
        1,
        "“Il y a un atelier sur les oiseaux.”",
      ),
    ],
    glossary: [
      ["une sortie scolaire", "a school trip"],
      ["un atelier", "a workshop"],
    ],
  }),
  listeningTest({
    slug: "a1-commande-cafe",
    level: "A1",
    title: "Une commande au café",
    summary: "A customer orders breakfast in a café.",
    tags: ["food", "café"],
    minutes: 4,
    contextEn: "You are in a café. Listen to a customer explaining what she wants for breakfast.",
    script:
      "Bonjour monsieur ! Alors, pour moi, un grand café au lait, s’il vous plaît. Et je voudrais aussi un croissant et un jus d’orange pressé. Ah non, pas de croissant finalement : une tartine avec du beurre et de la confiture. Mon ami arrive dans cinq minutes, il prend un thé à la menthe. Je peux payer par carte ? Merci beaucoup !",
    questions: [
      q(
        "Quelle boisson chaude prend la cliente ?",
        ["Un thé", "Un café au lait", "Un chocolat chaud"],
        1,
        "“Un grand café au lait.”",
      ),
      q(
        "Que mange-t-elle finalement ?",
        ["Un croissant", "Une tartine", "Un gâteau"],
        1,
        "“Pas de croissant finalement : une tartine…”",
      ),
      q(
        "Que prend son ami ?",
        ["Un jus d’orange", "Un thé à la menthe", "Un café"],
        1,
        "“Il prend un thé à la menthe.”",
      ),
      q(
        "Comment veut-elle payer ?",
        ["Par carte", "En espèces", "Par chèque"],
        0,
        "“Je peux payer par carte ?”",
      ),
    ],
    glossary: [
      ["une tartine", "a slice of bread with spread"],
      ["pressé", "freshly squeezed"],
    ],
  }),

  // ── A2 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "a2-repondeur-garage",
    level: "A2",
    title: "Un message du garage",
    summary: "A mechanic calls about a car repair.",
    tags: ["services", "messages"],
    minutes: 6,
    contextEn:
      "The garage that is repairing your car leaves you a voicemail. Listen and find out what the problem is.",
    script:
      "Bonjour, madame Petit, c’est Marc, du garage Dubois. J’ai regardé votre voiture ce matin. Le problème ne vient pas de la batterie, comme on le pensait, mais des freins arrière. Il faut changer les plaquettes, c’est important pour votre sécurité. La réparation coûte 180 euros, pièces et main-d’œuvre comprises. On doit commander les pièces, donc la voiture sera prête jeudi en fin d’après-midi, pas mercredi. Si vous êtes d’accord, rappelez-moi avant midi pour que je passe la commande. On ferme à 18 h 30. Bonne journée !",
    questions: [
      q(
        "D’où vient le problème de la voiture ?",
        ["De la batterie", "Des freins arrière", "Du moteur"],
        1,
        "“Mais des freins arrière.”",
      ),
      q(
        "Combien coûte la réparation ?",
        ["108 euros", "180 euros", "1 800 euros"],
        1,
        "“La réparation coûte 180 euros.”",
      ),
      q(
        "Pourquoi la voiture ne sera-t-elle pas prête mercredi ?",
        ["Le mécanicien est malade", "Il faut commander les pièces", "Le garage est fermé"],
        1,
        "“On doit commander les pièces.”",
      ),
      q(
        "Que doit faire Mme Petit ?",
        ["Rappeler avant midi", "Venir au garage ce soir", "Envoyer un courriel"],
        0,
        "“Rappelez-moi avant midi.”",
      ),
    ],
    glossary: [
      ["les freins", "the brakes"],
      ["la main-d’œuvre", "labour"],
    ],
  }),
  listeningTest({
    slug: "a2-guide-visite-chateau",
    level: "A2",
    title: "La visite guidée d’un château",
    summary: "A guide explains the visit of a castle.",
    tags: ["tourism", "culture"],
    minutes: 7,
    contextEn:
      "You are visiting a castle with a group. Listen to the guide at the start of the visit.",
    script:
      "Bonjour et bienvenue au château de Montclair ! Je m’appelle Hugo et je suis votre guide aujourd’hui. La visite dure environ une heure et quart. Nous commençons par la grande salle, où les seigneurs recevaient leurs invités. Ensuite, nous monterons dans la tour : attention, il y a 120 marches et l’escalier est étroit. Les photos sont autorisées, mais sans flash, pour protéger les tableaux. À la fin de la visite, vous êtes libres de vous promener dans les jardins jusqu’à 18 heures. La boutique et le salon de thé se trouvent près de la sortie. Des questions ? Alors, suivez-moi !",
    questions: [
      q(
        "Combien de temps dure la visite ?",
        ["Une heure", "Environ une heure et quart", "Deux heures"],
        1,
        "“La visite dure environ une heure et quart.”",
      ),
      q(
        "Que faisaient les seigneurs dans la grande salle ?",
        ["Ils dormaient", "Ils recevaient leurs invités", "Ils cuisinaient"],
        1,
        "“Où les seigneurs recevaient leurs invités.”",
      ),
      q(
        "Pourquoi le flash est-il interdit ?",
        ["Pour protéger les tableaux", "Pour ne pas gêner le guide", "Parce que c’est payant"],
        0,
        "“Sans flash, pour protéger les tableaux.”",
      ),
      q(
        "Que peut-on faire après la visite ?",
        [
          "Visiter la cuisine",
          "Se promener dans les jardins",
          "Monter une deuxième fois dans la tour",
        ],
        1,
        "“Vous êtes libres de vous promener dans les jardins.”",
      ),
    ],
    glossary: [
      ["un seigneur", "a lord"],
      ["une marche", "a step"],
      ["étroit", "narrow"],
    ],
  }),
  listeningTest({
    slug: "a2-podcast-routine-matin",
    level: "A2",
    title: "Ma routine du matin",
    summary: "A short podcast about a morning routine.",
    tags: ["daily life", "podcast"],
    minutes: 6,
    contextEn: "Listen to a short podcast in which Léo describes how his mornings have changed.",
    script:
      "Salut, c’est Léo ! Aujourd’hui, je vous parle de mes matins. Avant, je me levais à 7 h 45, je buvais un café debout et je partais en courant. J’étais toujours stressé. Depuis trois mois, j’ai changé mes habitudes. Je me lève à 6 h 45, une heure plus tôt. D’abord, je bois un grand verre d’eau. Ensuite, je fais quinze minutes de yoga. Je prends un vrai petit-déjeuner, assis, sans téléphone. Le plus difficile, c’était de me coucher plus tôt : maintenant, j’éteins les écrans à 22 h 30. Résultat : je suis plus calme au travail et je dors mieux. Et vous, comment sont vos matins ?",
    questions: [
      q(
        "Comment étaient les matins de Léo avant ?",
        ["Calmes", "Stressants", "Sportifs"],
        1,
        "“J’étais toujours stressé.”",
      ),
      q(
        "À quelle heure se lève-t-il maintenant ?",
        ["À 6 h 45", "À 7 h 45", "À 6 h 15"],
        0,
        "“Je me lève à 6 h 45.”",
      ),
      q(
        "Qu’est-ce qui a été le plus difficile ?",
        ["Faire du yoga", "Se coucher plus tôt", "Boire de l’eau"],
        1,
        "“Le plus difficile, c’était de me coucher plus tôt.”",
      ),
      q(
        "Quel est le résultat du changement ?",
        ["Il est plus calme et dort mieux", "Il arrive en retard", "Il boit plus de café"],
        0,
        "“Je suis plus calme au travail et je dors mieux.”",
      ),
    ],
    glossary: [
      ["une habitude", "a habit"],
      ["éteindre", "to switch off"],
    ],
  }),
  listeningTest({
    slug: "a2-annonce-aeroport-porte",
    level: "A2",
    title: "Un changement de porte à l’aéroport",
    summary: "An airport announcement about a gate change.",
    tags: ["travel", "announcements"],
    minutes: 5,
    contextEn:
      "You are at the airport waiting for your flight to Montréal. Listen to the announcement.",
    script:
      "Votre attention, s’il vous plaît. Les passagers du vol AF 346 à destination de Montréal sont informés d’un changement de porte. L’embarquement se fera porte 32, et non porte 18. L’embarquement commencera à 13 h 10 au lieu de 12 h 50, en raison de l’arrivée tardive de l’avion. Les familles avec de jeunes enfants et les personnes à mobilité réduite pourront embarquer en premier. Merci de préparer votre carte d’embarquement et votre passeport. Nous vous rappelons qu’un seul bagage à main est autorisé en cabine.",
    questions: [
      q(
        "Quelle est la nouvelle porte d’embarquement ?",
        ["Porte 18", "Porte 32", "Porte 346"],
        1,
        "“L’embarquement se fera porte 32.”",
      ),
      q(
        "Pourquoi l’embarquement est-il retardé ?",
        ["À cause de la météo", "L’avion est arrivé en retard", "Il y a une grève"],
        1,
        "“En raison de l’arrivée tardive de l’avion.”",
      ),
      q(
        "Qui peut embarquer en premier ?",
        ["Les familles avec de jeunes enfants", "Les passagers de la porte 18", "Les étudiants"],
        0,
        "“Les familles avec de jeunes enfants … pourront embarquer en premier.”",
      ),
      q(
        "Combien de bagages à main sont autorisés ?",
        ["Aucun", "Un seul", "Deux"],
        1,
        "“Un seul bagage à main est autorisé.”",
      ),
    ],
    glossary: [
      ["l’embarquement", "boarding"],
      ["à mobilité réduite", "with reduced mobility"],
    ],
  }),
  listeningTest({
    slug: "a2-temoignage-colocation",
    level: "A2",
    title: "La vie en colocation",
    summary: "A student talks about sharing a flat.",
    tags: ["housing", "students"],
    minutes: 6,
    contextEn:
      "A student, Camille, talks about living in a shared flat. Listen to what she likes and dislikes.",
    script:
      "J’habite en colocation avec trois autres étudiants depuis septembre. Au début, j’avais un peu peur, parce que je ne les connaissais pas. Mais finalement, ça se passe très bien. Ce que j’aime, c’est qu’on n’est jamais seul : le soir, on cuisine souvent ensemble et on regarde des films. C’est aussi moins cher : je paie 380 euros par mois, alors qu’un studio coûte au moins 600 euros dans ma ville. Le seul problème, c’est le ménage. Un de mes colocataires ne fait jamais la vaisselle ! Alors on a fait un planning avec les tâches de chacun, et ça va mieux.",
    questions: [
      q(
        "Comment se sentait Camille au début ?",
        ["Très heureuse", "Un peu inquiète", "En colère"],
        1,
        "“Au début, j’avais un peu peur.”",
      ),
      q(
        "Que font souvent les colocataires le soir ?",
        [
          "Ils sortent en boîte",
          "Ils cuisinent et regardent des films",
          "Ils étudient à la bibliothèque",
        ],
        1,
        "“On cuisine souvent ensemble et on regarde des films.”",
      ),
      q(
        "Combien paie Camille par mois ?",
        ["380 euros", "600 euros", "300 euros"],
        0,
        "“Je paie 380 euros par mois.”",
      ),
      q(
        "Comment ont-ils résolu le problème du ménage ?",
        [
          "Ils ont pris une femme de ménage",
          "Ils ont fait un planning des tâches",
          "Le colocataire est parti",
        ],
        1,
        "“On a fait un planning avec les tâches de chacun.”",
      ),
    ],
    glossary: [
      ["une colocation", "a flat share"],
      ["le ménage", "housework"],
      ["la vaisselle", "the dishes"],
    ],
  }),
  listeningTest({
    slug: "a2-radio-festival-ete",
    level: "A2",
    title: "Un festival d’été",
    summary: "A local radio presents a summer festival.",
    tags: ["culture", "events", "radio"],
    minutes: 6,
    contextEn:
      "A local radio station presents a summer music festival. Listen for the practical information.",
    script:
      "Et maintenant, une bonne nouvelle pour les amateurs de musique : le festival « Les Nuits du Lac » revient du 8 au 11 juillet ! Cette année, une vingtaine de groupes vont jouer sur deux scènes, au bord du lac. Les concerts commencent tous les soirs à 19 heures. Nouveauté cette année : le samedi après-midi, un espace est réservé aux enfants avec des ateliers de percussions. Le billet coûte 25 euros par soir ou 70 euros pour le festival entier. C’est gratuit pour les moins de douze ans. Conseil important : il y a peu de places de parking, alors prenez les navettes gratuites depuis la gare.",
    questions: [
      q(
        "Combien de jours dure le festival ?",
        ["Deux jours", "Quatre jours", "Une semaine"],
        1,
        "From 8 to 11 July: four days.",
      ),
      q(
        "Quelle est la nouveauté de cette année ?",
        ["Une troisième scène", "Un espace pour les enfants le samedi", "Des concerts le matin"],
        1,
        "“Un espace est réservé aux enfants avec des ateliers de percussions.”",
      ),
      q(
        "Combien coûte le festival entier ?",
        ["25 euros", "70 euros", "100 euros"],
        1,
        "“70 euros pour le festival entier.”",
      ),
      q(
        "Que conseille la radio pour venir ?",
        ["Venir en voiture", "Prendre les navettes gratuites", "Venir à pied"],
        1,
        "“Prenez les navettes gratuites depuis la gare.”",
      ),
    ],
    glossary: [
      ["une scène", "a stage"],
      ["une navette", "a shuttle bus"],
    ],
  }),
  listeningTest({
    slug: "a2-consignes-cours-cuisine",
    level: "A2",
    title: "Un cours de cuisine",
    summary: "A chef gives instructions at the start of a cooking class.",
    tags: ["food", "instructions"],
    minutes: 6,
    contextEn:
      "You are taking a cooking class. Listen to the chef’s instructions at the beginning.",
    script:
      "Bonsoir à tous ! Ce soir, nous préparons une quiche aux poireaux et une mousse au chocolat. D’abord, lavez-vous bien les mains et mettez votre tablier. Chaque binôme a un plan de travail avec tous les ingrédients. Ne commencez pas la pâte tout de suite : on va d’abord couper les poireaux ensemble, je vais vous montrer la technique. Attention aux couteaux, ils coupent très bien ! Pendant que la quiche cuit, quarante minutes, on prépare la mousse. À la fin du cours, vous repartez avec vos plats, alors n’oubliez pas les boîtes que je vous ai demandé d’apporter.",
    questions: [
      q(
        "Qu’est-ce qu’on prépare ce soir ?",
        [
          "Une soupe et un gâteau",
          "Une quiche et une mousse au chocolat",
          "Une pizza et une salade",
        ],
        1,
        "“Une quiche aux poireaux et une mousse au chocolat.”",
      ),
      q(
        "Par quoi faut-il commencer ?",
        ["La pâte", "Se laver les mains et mettre son tablier", "La mousse"],
        1,
        "“D’abord, lavez-vous bien les mains et mettez votre tablier.”",
      ),
      q(
        "Combien de temps cuit la quiche ?",
        ["Vingt minutes", "Quarante minutes", "Une heure"],
        1,
        "“Pendant que la quiche cuit, quarante minutes…”",
      ),
      q(
        "Pourquoi faut-il des boîtes ?",
        ["Pour emporter les plats", "Pour ranger les couteaux", "Pour les ingrédients"],
        0,
        "“Vous repartez avec vos plats.”",
      ),
    ],
    glossary: [
      ["un poireau", "a leek"],
      ["un tablier", "an apron"],
      ["un binôme", "a pair"],
    ],
  }),
  listeningTest({
    slug: "a2-message-agence-voyage",
    level: "A2",
    title: "Un message de l’agence de voyages",
    summary: "A travel agency calls about changes to a trip.",
    tags: ["travel", "messages"],
    minutes: 6,
    contextEn:
      "Your travel agency leaves you a voicemail about your trip to Morocco. Listen to the changes.",
    script:
      "Bonjour monsieur Garnier, c’est Lucie de l’agence Horizons. Je vous appelle à propos de votre voyage au Maroc. Il y a deux changements. Premièrement, votre vol de retour du 22 avril part maintenant à 16 h 10 au lieu de 11 h 40 : c’est plutôt une bonne nouvelle, vous aurez votre dernière matinée libre. Deuxièmement, l’hôtel de Fès est complet, alors nous vous proposons un riad dans la vieille ville, de la même catégorie, sans supplément. Le petit-déjeuner est toujours inclus. Pouvez-vous me confirmer par courriel que ces changements vous conviennent ? Je vous envoie les nouveaux documents dès votre réponse.",
    questions: [
      q(
        "Combien de changements y a-t-il ?",
        ["Un", "Deux", "Trois"],
        1,
        "“Il y a deux changements.”",
      ),
      q(
        "À quelle heure part maintenant le vol de retour ?",
        ["À 11 h 40", "À 16 h 10", "À 22 h"],
        1,
        "“Part maintenant à 16 h 10.”",
      ),
      q(
        "Pourquoi l’hôtel de Fès est-il changé ?",
        ["Il est fermé", "Il est complet", "Il est trop cher"],
        1,
        "“L’hôtel de Fès est complet.”",
      ),
      q(
        "Que doit faire M. Garnier ?",
        ["Confirmer par courriel", "Passer à l’agence", "Payer un supplément"],
        0,
        "“Pouvez-vous me confirmer par courriel…”",
      ),
    ],
    glossary: [
      ["un riad", "a traditional Moroccan house-hotel"],
      ["un supplément", "an extra charge"],
    ],
  }),
];
