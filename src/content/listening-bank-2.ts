import type { LearningMaterialSeed } from "@/domain/materials";

import { listeningTest, q } from "./bank-helpers";

/** Listening practice tests, B1–B2 (original scripts, read by text-to-speech). */
export const LISTENING_BANK_B: LearningMaterialSeed[] = [
  // ── B1 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "b1-reportage-repair-cafe",
    level: "B1",
    title: "Un Repair Café",
    summary: "A radio report about a volunteer repair workshop.",
    tags: ["environment", "community", "radio"],
    minutes: 8,
    contextEn: "Listen to a short radio report about a monthly repair workshop in a small town.",
    script:
      "Le premier samedi du mois, la salle des fêtes de Villeneuve se transforme en atelier. Sur les tables, des grille-pain, des lampes, des vélos, des vêtements déchirés. C’est le Repair Café, une initiative lancée il y a trois ans par Gérard, électricien à la retraite. « L’idée, c’est d’apprendre à réparer ensemble au lieu de jeter », explique-t-il. Ici, ce ne sont pas les bénévoles qui réparent à votre place : ils vous montrent comment faire. Martine, venue avec une machine à café en panne, est ravie : « En vingt minutes, on a trouvé le problème. C’était juste un tuyau bouché ! » Selon l’association, deux objets sur trois repartent réparés. Le service est gratuit, mais une boîte permet de laisser une petite contribution pour acheter des outils. Prochain rendez-vous : le 4 mars, de 14 heures à 18 heures.",
    questions: [
      q(
        "Qui a créé le Repair Café ?",
        ["Un électricien à la retraite", "La mairie", "Un groupe d’étudiants"],
        0,
        "“Lancée il y a trois ans par Gérard, électricien à la retraite.”",
      ),
      q(
        "Quel est le principe de l’atelier ?",
        [
          "Les bénévoles réparent à votre place",
          "On apprend à réparer soi-même",
          "On achète des objets d’occasion",
        ],
        1,
        "“Ils vous montrent comment faire.”",
      ),
      q(
        "Quel était le problème de la machine de Martine ?",
        ["Un tuyau bouché", "Un fil électrique coupé", "Une pièce cassée"],
        0,
        "“C’était juste un tuyau bouché !”",
      ),
      q(
        "Combien d’objets repartent réparés ?",
        ["Un sur trois", "Deux sur trois", "Tous"],
        1,
        "“Deux objets sur trois repartent réparés.”",
      ),
      q(
        "À quoi sert la contribution volontaire ?",
        ["À payer les bénévoles", "À acheter des outils", "À louer la salle"],
        1,
        "“Pour acheter des outils.”",
      ),
    ],
    glossary: [
      ["déchiré", "torn"],
      ["bouché", "blocked"],
      ["une contribution", "a donation"],
    ],
  }),
  listeningTest({
    slug: "b1-conseils-entretien-embauche",
    level: "B1",
    title: "Réussir un entretien d’embauche",
    summary: "A career coach gives advice for job interviews.",
    tags: ["work", "advice", "podcast"],
    minutes: 8,
    contextEn:
      "Listen to a career coach giving advice on a podcast about preparing for a job interview.",
    script:
      "Beaucoup de candidats pensent qu’un entretien se joue sur le diplôme. En réalité, le recruteur a déjà lu votre CV : il veut maintenant savoir si vous pouvez vous intégrer à l’équipe. Mon premier conseil : renseignez-vous sur l’entreprise. Lisez son site, ses actualités, et préparez une ou deux questions précises à poser à la fin. Ça montre votre intérêt. Deuxième conseil : préparez des exemples concrets. Si vous dites que vous êtes organisé, racontez une situation où vous l’avez prouvé. Troisièmement, ne mentez pas sur vos défauts. Choisissez un vrai point faible et expliquez ce que vous faites pour vous améliorer. Enfin, un détail pratique : arrivez dix minutes en avance, pas plus. Arriver trop tôt peut mettre le recruteur mal à l’aise.",
    questions: [
      q(
        "Selon la coach, que veut savoir le recruteur pendant l’entretien ?",
        [
          "Quel est votre diplôme",
          "Si vous pouvez vous intégrer à l’équipe",
          "Quel salaire vous voulez",
        ],
        1,
        "“Il veut maintenant savoir si vous pouvez vous intégrer à l’équipe.”",
      ),
      q(
        "Pourquoi préparer des questions pour la fin ?",
        ["Pour gagner du temps", "Pour montrer son intérêt", "Pour parler du salaire"],
        1,
        "“Ça montre votre intérêt.”",
      ),
      q(
        "Que faut-il faire quand on parle de ses qualités ?",
        ["Donner des exemples concrets", "Citer son diplôme", "Parler de ses loisirs"],
        0,
        "“Préparez des exemples concrets.”",
      ),
      q(
        "Comment parler de ses défauts ?",
        [
          "Dire qu’on n’en a pas",
          "Choisir un vrai point faible et expliquer ses efforts",
          "Éviter le sujet",
        ],
        1,
        "“Choisissez un vrai point faible et expliquez ce que vous faites pour vous améliorer.”",
      ),
      q(
        "Pourquoi ne pas arriver trop tôt ?",
        ["Le bâtiment est fermé", "Cela peut gêner le recruteur", "On risque d’être stressé"],
        1,
        "“Arriver trop tôt peut mettre le recruteur mal à l’aise.”",
      ),
    ],
    glossary: [
      ["se renseigner sur", "to find out about"],
      ["un point faible", "a weakness"],
      ["mal à l’aise", "uncomfortable"],
    ],
  }),
  listeningTest({
    slug: "b1-interview-apiculteur",
    level: "B1",
    title: "Un apiculteur en ville",
    summary: "An interview with an urban beekeeper.",
    tags: ["nature", "city", "interview"],
    minutes: 8,
    contextEn: "Listen to an urban beekeeper talking about his hives on the roofs of a city.",
    script:
      "On imagine souvent que les abeilles vivent mieux à la campagne. Pourtant, Yanis, apiculteur à Lyon, s’occupe de quinze ruches installées sur les toits d’hôtels et de bureaux. « En ville, il y a beaucoup de diversité : les parcs, les jardins, les arbres des avenues fleurissent à des moments différents. Les abeilles trouvent à manger presque toute l’année. Et il y a moins de pesticides que dans certaines zones agricoles. » Chaque ruche produit entre dix et quinze kilos de miel par an, que Yanis vend aux entreprises qui l’hébergent. Mais il met en garde : « Il ne faut pas installer des ruches partout. Si on en met trop, les abeilles domestiques font concurrence aux abeilles sauvages, qui sont plus fragiles. » Pour lui, le plus utile reste de planter des fleurs locales sur les balcons.",
    questions: [
      q(
        "Où sont installées les ruches de Yanis ?",
        ["Dans un parc", "Sur des toits d’hôtels et de bureaux", "À la campagne"],
        1,
        "“Installées sur les toits d’hôtels et de bureaux.”",
      ),
      q(
        "Pourquoi les abeilles trouvent-elles à manger toute l’année en ville ?",
        [
          "On les nourrit",
          "Les plantes fleurissent à des moments différents",
          "Il fait plus chaud",
        ],
        1,
        "Parks, gardens and trees flower at different times.",
      ),
      q(
        "Combien de miel produit une ruche par an ?",
        ["Entre 1 et 5 kilos", "Entre 10 et 15 kilos", "Plus de 50 kilos"],
        1,
        "“Entre dix et quinze kilos de miel par an.”",
      ),
      q(
        "Quel risque Yanis mentionne-t-il ?",
        [
          "Les abeilles piquent les habitants",
          "Trop de ruches nuisent aux abeilles sauvages",
          "Le miel est pollué",
        ],
        1,
        "“Les abeilles domestiques font concurrence aux abeilles sauvages.”",
      ),
      q(
        "Que conseille-t-il aux habitants ?",
        ["Installer une ruche", "Planter des fleurs locales", "Acheter du miel"],
        1,
        "“Le plus utile reste de planter des fleurs locales sur les balcons.”",
      ),
    ],
    glossary: [
      ["une ruche", "a beehive"],
      ["héberger", "to host"],
      ["faire concurrence à", "to compete with"],
    ],
  }),
  listeningTest({
    slug: "b1-annonce-mairie-travaux",
    level: "B1",
    title: "Des travaux dans le quartier",
    summary: "The town hall announces roadworks and their impact.",
    tags: ["city", "announcements"],
    minutes: 7,
    contextEn: "Listen to a message from the town hall about roadworks in your neighbourhood.",
    script:
      "Information de la mairie. À partir du lundi 3 octobre et pour une durée de six semaines, des travaux de rénovation des canalisations auront lieu avenue Jean-Jaurès, entre la place du Marché et la rue Pasteur. Pendant cette période, la circulation des voitures sera interdite dans cette partie de l’avenue, sauf pour les riverains et les véhicules de secours. Les bus de la ligne 6 seront déviés par le boulevard Gambetta ; l’arrêt « Marché » sera provisoirement déplacé devant la poste. Le marché du mercredi est maintenu, mais il se tiendra sur le parking de l’école. Des coupures d’eau de courte durée sont possibles : les habitants concernés seront prévenus par courrier quarante-huit heures à l’avance. Nous vous remercions de votre compréhension.",
    questions: [
      q(
        "Combien de temps durent les travaux ?",
        ["Trois semaines", "Six semaines", "Deux mois"],
        1,
        "“Pour une durée de six semaines.”",
      ),
      q(
        "Qui peut encore circuler en voiture dans l’avenue ?",
        ["Tout le monde", "Les riverains et les secours", "Personne"],
        1,
        "“Sauf pour les riverains et les véhicules de secours.”",
      ),
      q(
        "Où se trouvera l’arrêt de bus « Marché » ?",
        ["Devant la poste", "Devant l’école", "Place du Marché"],
        0,
        "“Provisoirement déplacé devant la poste.”",
      ),
      q(
        "Que devient le marché du mercredi ?",
        ["Il est annulé", "Il a lieu sur le parking de l’école", "Il est déplacé au samedi"],
        1,
        "“Il se tiendra sur le parking de l’école.”",
      ),
      q(
        "Comment seront prévenues les coupures d’eau ?",
        ["Par courrier 48 heures avant", "Par la radio", "Elles ne seront pas annoncées"],
        0,
        "“Prévenus par courrier quarante-huit heures à l’avance.”",
      ),
    ],
    glossary: [
      ["les canalisations", "pipes"],
      ["dévié", "diverted"],
      ["une coupure", "a cut (of supply)"],
    ],
  }),
  listeningTest({
    slug: "b1-temoignage-erasmus",
    level: "B1",
    title: "Une année Erasmus",
    summary: "A student describes her exchange year abroad.",
    tags: ["students", "travel", "testimony"],
    minutes: 8,
    contextEn:
      "A French student talks about her Erasmus exchange year in Poland. Listen to her experience.",
    script:
      "Quand j’ai choisi Cracovie pour mon année Erasmus, mes amis ne comprenaient pas : tout le monde voulait aller en Espagne ou en Italie. Moi, je voulais quelque chose de différent. Les premières semaines ont été difficiles. Je ne parlais pas un mot de polonais et l’hiver arrive très tôt là-bas : en novembre, il faisait nuit à 16 heures ! Mais l’université avait organisé un système de parrainage : un étudiant polonais m’aidait pour les démarches administratives. Grâce à lui, j’ai découvert la ville comme une habitante. Les cours étaient en anglais, ce qui m’a permis de beaucoup progresser. Aujourd’hui, je me débrouille même un peu en polonais. Le plus important, c’est que j’ai appris à me débrouiller seule. Je conseille à tout le monde de partir, même dans un pays dont on ne connaît pas la langue.",
    questions: [
      q(
        "Pourquoi a-t-elle choisi Cracovie ?",
        ["Ses amis y allaient", "Elle voulait quelque chose de différent", "Elle parlait polonais"],
        1,
        "“Moi, je voulais quelque chose de différent.”",
      ),
      q(
        "Qu’est-ce qui a été difficile au début ?",
        ["La langue et l’hiver", "Les cours en anglais", "Le logement"],
        0,
        "She spoke no Polish and it was dark at 4 p.m. in November.",
      ),
      q(
        "Comment l’université l’a-t-elle aidée ?",
        [
          "Avec un système de parrainage",
          "Avec une bourse supplémentaire",
          "Avec des cours de polonais obligatoires",
        ],
        0,
        "“Un système de parrainage : un étudiant polonais m’aidait…”",
      ),
      q(
        "En quelle langue étaient les cours ?",
        ["En polonais", "En anglais", "En français"],
        1,
        "“Les cours étaient en anglais.”",
      ),
      q(
        "Qu’a-t-elle appris de plus important ?",
        ["À parler polonais couramment", "À se débrouiller seule", "À cuisiner"],
        1,
        "“J’ai appris à me débrouiller seule.”",
      ),
    ],
    glossary: [
      ["le parrainage", "a buddy/mentoring scheme"],
      ["les démarches", "paperwork / procedures"],
      ["se débrouiller", "to manage, get by"],
    ],
  }),
  listeningTest({
    slug: "b1-chronique-consommation-seconde-main",
    level: "B1",
    title: "La seconde main",
    summary: "A consumer column on buying second-hand.",
    tags: ["shopping", "environment", "radio"],
    minutes: 8,
    contextEn: "Listen to a radio consumer column about buying second-hand items.",
    script:
      "Vêtements, téléphones, meubles : acheter d’occasion n’a jamais été aussi populaire. Près d’un Français sur deux a déjà acheté un objet de seconde main au cours de l’année. Les raisons sont d’abord économiques : un téléphone reconditionné coûte en moyenne trente à quarante pour cent moins cher qu’un neuf. Mais l’argument écologique compte de plus en plus, surtout chez les jeunes. Attention cependant à quelques pièges. Sur les sites entre particuliers, vérifiez toujours les photos et posez des questions avant de payer. Pour l’électronique, préférez les vendeurs professionnels qui offrent une garantie d’au moins un an. Et méfiez-vous des prix trop bas : un téléphone récent vendu à moitié prix peut cacher une arnaque. Dernier conseil : avant d’acheter, demandez-vous si vous avez vraiment besoin de cet objet. L’objet le plus écologique reste celui qu’on n’achète pas.",
    questions: [
      q(
        "Quelle proportion de Français a acheté d’occasion dans l’année ?",
        ["Un sur dix", "Près d’un sur deux", "Trois sur quatre"],
        1,
        "“Près d’un Français sur deux.”",
      ),
      q(
        "De combien un téléphone reconditionné est-il moins cher ?",
        ["10 %", "30 à 40 %", "70 %"],
        1,
        "“Trente à quarante pour cent moins cher.”",
      ),
      q(
        "Que conseille la chronique pour l’électronique ?",
        [
          "Acheter entre particuliers",
          "Préférer les vendeurs professionnels avec garantie",
          "Acheter neuf",
        ],
        1,
        "“Préférez les vendeurs professionnels qui offrent une garantie.”",
      ),
      q(
        "Pourquoi se méfier des prix trop bas ?",
        ["Ils peuvent cacher une arnaque", "Ils sont illégaux", "Les objets sont trop vieux"],
        0,
        "“Un téléphone récent vendu à moitié prix peut cacher une arnaque.”",
      ),
      q(
        "Quel est le dernier conseil ?",
        [
          "Acheter plus souvent",
          "Se demander si on a vraiment besoin de l’objet",
          "Revendre ses vieux objets",
        ],
        1,
        "“Demandez-vous si vous avez vraiment besoin de cet objet.”",
      ),
    ],
    glossary: [
      ["d’occasion", "second-hand"],
      ["reconditionné", "refurbished"],
      ["une arnaque", "a scam"],
    ],
  }),
  listeningTest({
    slug: "b1-message-collegue-reunion",
    level: "B1",
    title: "Un message d’une collègue",
    summary: "A colleague asks you to replace her at a meeting.",
    tags: ["work", "messages"],
    minutes: 7,
    contextEn:
      "A colleague leaves you a voicemail asking for help with tomorrow’s meeting. Listen to what she needs.",
    script:
      "Salut Antoine, c’est Nathalie. Désolée de t’appeler si tard. Mon fils est malade et je dois rester à la maison demain. Est-ce que tu pourrais me remplacer à la réunion avec le client Lambert à 9 h 30 ? Je t’ai envoyé la présentation par courriel. Le plus important, c’est la page sur les délais : ils veulent la livraison fin mars, mais on ne peut pas faire mieux que mi-avril. Il faut leur expliquer que c’est à cause du fournisseur, pas de notre équipe. Par contre, ne parle pas des prix, c’est Julien qui s’en occupe la semaine prochaine. Si tu as des questions, je suis joignable sur mon portable jusqu’à 23 heures. Merci mille fois !",
    questions: [
      q(
        "Pourquoi Nathalie ne peut-elle pas aller à la réunion ?",
        ["Elle est en vacances", "Son fils est malade", "Elle a un autre rendez-vous"],
        1,
        "“Mon fils est malade et je dois rester à la maison.”",
      ),
      q(
        "Quand le client veut-il la livraison ?",
        ["Fin mars", "Mi-avril", "Fin avril"],
        0,
        "“Ils veulent la livraison fin mars.”",
      ),
      q(
        "Quelle est la cause du retard ?",
        ["L’équipe", "Le fournisseur", "Le client"],
        1,
        "“C’est à cause du fournisseur, pas de notre équipe.”",
      ),
      q(
        "De quel sujet Antoine ne doit-il pas parler ?",
        ["Des délais", "Des prix", "Du fournisseur"],
        1,
        "“Ne parle pas des prix.”",
      ),
      q(
        "Jusqu’à quand peut-on joindre Nathalie ?",
        ["Jusqu’à 21 heures", "Jusqu’à 23 heures", "Jusqu’à 9 h 30"],
        1,
        "“Je suis joignable … jusqu’à 23 heures.”",
      ),
    ],
    glossary: [
      ["les délais", "deadlines / lead times"],
      ["un fournisseur", "a supplier"],
      ["joignable", "reachable"],
    ],
  }),
  listeningTest({
    slug: "b1-reportage-marche-nocturne",
    level: "B1",
    title: "Un marché de nuit",
    summary: "A report on a new evening market.",
    tags: ["city", "food", "radio"],
    minutes: 7,
    contextEn: "Listen to a radio report about a new night market that opened this summer.",
    script:
      "Depuis le début de l’été, la place de l’Horloge s’anime tous les jeudis soir. De 18 heures à minuit, une quarantaine d’exposants proposent des produits locaux : fromages, vins de la région, plats à emporter, mais aussi bijoux et céramiques. L’idée vient d’un groupe de commerçants qui voulaient attirer une clientèle qui travaille en journée et ne peut pas venir au marché du matin. Le succès est immédiat : près de trois mille visiteurs chaque semaine. Les habitants de la place sont plus partagés. Certains apprécient l’ambiance, d’autres se plaignent du bruit et des déchets. La mairie a donc décidé d’installer davantage de poubelles et de faire terminer la musique à 23 heures. Le marché continuera jusqu’à la fin septembre.",
    questions: [
      q(
        "Quand a lieu le marché ?",
        ["Tous les jeudis soir", "Tous les samedis matin", "Tous les soirs"],
        0,
        "“Tous les jeudis soir.”",
      ),
      q(
        "Pourquoi les commerçants ont-ils créé ce marché ?",
        [
          "Pour attirer les touristes",
          "Pour les personnes qui travaillent en journée",
          "Pour remplacer le marché du matin",
        ],
        1,
        "“Une clientèle qui travaille en journée.”",
      ),
      q(
        "Combien de visiteurs viennent chaque semaine ?",
        ["Environ trois cents", "Près de trois mille", "Trente mille"],
        1,
        "“Près de trois mille visiteurs chaque semaine.”",
      ),
      q(
        "Que reprochent certains habitants ?",
        ["Les prix", "Le bruit et les déchets", "Le manque de choix"],
        1,
        "“D’autres se plaignent du bruit et des déchets.”",
      ),
      q(
        "Qu’a décidé la mairie ?",
        [
          "Fermer le marché",
          "Ajouter des poubelles et arrêter la musique à 23 h",
          "Déplacer le marché",
        ],
        1,
        "“Installer davantage de poubelles et faire terminer la musique à 23 heures.”",
      ),
    ],
    glossary: [
      ["un exposant", "a stallholder"],
      ["partagé", "divided (in opinion)"],
      ["les déchets", "waste"],
    ],
  }),

  // ── B2 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "b2-debat-uniforme-scolaire",
    level: "B2",
    title: "L’uniforme à l’école",
    summary: "A radio debate summary on school uniforms.",
    tags: ["school", "debate", "radio"],
    minutes: 10,
    contextEn:
      "Listen to a radio journalist summarising a debate about introducing school uniforms.",
    script:
      "Le retour de l’uniforme à l’école divise. Plusieurs établissements testent actuellement une tenue commune, et les premiers retours sont contrastés. Pour ses défenseurs, l’uniforme permettrait d’atténuer les inégalités visibles : plus de concurrence autour des marques, moins de moqueries, un sentiment d’appartenance renforcé. Une principale de collège interrogée affirme avoir constaté « un climat plus apaisé dans la cour ». Les opposants, eux, doutent de l’efficacité de la mesure. Selon un sociologue de l’éducation, les inégalités ne disparaissent pas : elles se déplacent vers les chaussures, les sacs, les téléphones. Il souligne aussi le coût de la tenue pour les familles, entre cent et deux cents euros par an, même si certaines communes proposent de la financer. Quant aux élèves, beaucoup regrettent de ne plus pouvoir exprimer leur personnalité. Une évaluation complète de l’expérimentation est attendue dans deux ans.",
    questions: [
      q(
        "Quel argument les défenseurs de l’uniforme avancent-ils ?",
        [
          "Il réduit les inégalités visibles",
          "Il coûte moins cher que les vêtements",
          "Il améliore les notes",
        ],
        0,
        "“Atténuer les inégalités visibles.”",
      ),
      q(
        "Qu’a observé la principale de collège ?",
        ["Plus de conflits", "Un climat plus apaisé", "Aucun changement"],
        1,
        "“Un climat plus apaisé dans la cour.”",
      ),
      q(
        "Selon le sociologue, que deviennent les inégalités ?",
        [
          "Elles disparaissent",
          "Elles se déplacent vers d’autres objets",
          "Elles augmentent fortement",
        ],
        1,
        "“Elles se déplacent vers les chaussures, les sacs, les téléphones.”",
      ),
      q(
        "Combien coûte la tenue par an ?",
        ["Entre 50 et 100 euros", "Entre 100 et 200 euros", "Plus de 300 euros"],
        1,
        "“Entre cent et deux cents euros par an.”",
      ),
      q(
        "Que regrettent beaucoup d’élèves ?",
        ["Le prix", "De ne plus exprimer leur personnalité", "La couleur de la tenue"],
        1,
        "“Beaucoup regrettent de ne plus pouvoir exprimer leur personnalité.”",
      ),
    ],
    glossary: [
      ["une tenue", "an outfit"],
      ["atténuer", "to reduce, soften"],
      ["apaisé", "calmer"],
    ],
  }),
  listeningTest({
    slug: "b2-conference-sommeil-travail",
    level: "B2",
    title: "Le sommeil et la performance au travail",
    summary: "An extract from a talk on sleep and productivity.",
    tags: ["health", "work", "talk"],
    minutes: 10,
    contextEn:
      "Listen to an extract from a talk given by a doctor about sleep and performance at work.",
    script:
      "Dans beaucoup d’entreprises, dormir peu est encore perçu comme une preuve d’engagement. Celui qui répond à ses courriels à minuit passe pour plus motivé que celui qui se couche à 22 heures. Or les études sont claires : après dix-sept heures sans dormir, nos performances cognitives sont comparables à celles d’une personne ayant un léger taux d’alcool dans le sang. La mémoire, l’attention et la capacité à prendre des décisions sont les premières touchées. Le manque de sommeil chronique a aussi des effets plus discrets : on devient plus irritable, moins créatif, et on évalue mal ses propres erreurs. C’est peut-être le point le plus dangereux : la personne fatiguée se croit en pleine forme. Certaines entreprises ont commencé à réagir, en interdisant l’envoi de courriels le soir ou en aménageant des salles de repos. Mais le changement le plus important est culturel : il faut cesser de valoriser l’épuisement.",
    questions: [
      q(
        "Comment le manque de sommeil est-il souvent perçu en entreprise ?",
        ["Comme un signe d’engagement", "Comme une faute grave", "Comme un problème de santé"],
        0,
        "“Dormir peu est encore perçu comme une preuve d’engagement.”",
      ),
      q(
        "À quoi sont comparables les performances après dix-sept heures sans dormir ?",
        [
          "À celles d’une personne ayant un peu bu",
          "À celles d’un enfant",
          "À une performance normale",
        ],
        0,
        "“Comparables à celles d’une personne ayant un léger taux d’alcool.”",
      ),
      q(
        "Quel est, selon le médecin, l’effet le plus dangereux ?",
        ["L’irritabilité", "La personne fatiguée se croit en forme", "La perte de créativité"],
        1,
        "“C’est peut-être le point le plus dangereux : la personne fatiguée se croit en pleine forme.”",
      ),
      q(
        "Quelle mesure certaines entreprises ont-elles prise ?",
        ["Interdire les courriels le soir", "Payer les heures de sommeil", "Commencer plus tôt"],
        0,
        "“En interdisant l’envoi de courriels le soir.”",
      ),
      q(
        "Quel changement est le plus important selon lui ?",
        ["Technique", "Culturel", "Financier"],
        1,
        "“Le changement le plus important est culturel.”",
      ),
    ],
    glossary: [
      ["l’engagement", "commitment"],
      ["l’épuisement", "exhaustion"],
      ["aménager", "to set up, fit out"],
    ],
  }),
  listeningTest({
    slug: "b2-reportage-village-ecole",
    level: "B2",
    title: "Sauver l’école du village",
    summary: "A report on a village mobilising to keep its school.",
    tags: ["education", "rural", "radio"],
    minutes: 10,
    contextEn:
      "Listen to a radio report about a small village fighting to keep its primary school open.",
    script:
      "À Saint-Julien-sur-Lot, l’annonce est tombée en février : faute d’élèves, l’unique classe de l’école risquait de fermer à la rentrée. Il manquait trois enfants pour atteindre le seuil fixé par l’administration. Plutôt que de se résigner, les habitants ont lancé une campagne originale. Ils ont publié une annonce en ligne proposant aux familles de s’installer au village, avec à la clé un logement communal rénové à loyer modéré et l’aide de la mairie pour trouver un emploi. En quelques semaines, plus de deux cents familles ont répondu. Deux d’entre elles se sont finalement installées, avec quatre enfants en âge d’être scolarisés. L’école est sauvée, du moins pour cette année. Le maire reste prudent : « Ce n’est pas une solution durable. Si l’on veut que les familles restent, il faut aussi des transports, un médecin et une connexion internet correcte. » Le village travaille désormais à l’ouverture d’un espace de travail partagé.",
    questions: [
      q(
        "Pourquoi l’école risquait-elle de fermer ?",
        [
          "Le bâtiment était dangereux",
          "Il manquait des élèves",
          "L’enseignante partait à la retraite",
        ],
        1,
        "“Il manquait trois enfants pour atteindre le seuil.”",
      ),
      q(
        "Qu’ont proposé les habitants dans leur annonce ?",
        ["Un logement et une aide pour trouver un emploi", "De l’argent", "Une maison gratuite"],
        0,
        "“Un logement communal rénové à loyer modéré et l’aide de la mairie pour trouver un emploi.”",
      ),
      q(
        "Combien de familles se sont finalement installées ?",
        ["Deux", "Quatre", "Deux cents"],
        0,
        "“Deux d’entre elles se sont finalement installées.”",
      ),
      q(
        "Quelle est l’attitude du maire ?",
        ["Triomphante", "Prudente", "Pessimiste"],
        1,
        "“Le maire reste prudent.”",
      ),
      q(
        "Selon le maire, que faut-il pour que les familles restent ?",
        ["Une deuxième école", "Des transports, un médecin et internet", "Des commerces de luxe"],
        1,
        "“Il faut aussi des transports, un médecin et une connexion internet correcte.”",
      ),
    ],
    glossary: [
      ["le seuil", "the threshold"],
      ["se résigner", "to give up, accept"],
      ["à la clé", "as a reward / in return"],
    ],
  }),
  listeningTest({
    slug: "b2-chronique-economie-abonnements",
    level: "B2",
    title: "L’économie des abonnements",
    summary: "A radio column on the subscription economy.",
    tags: ["economy", "consumption", "radio"],
    minutes: 9,
    contextEn:
      "Listen to a radio economics column about the growing number of subscriptions we pay for.",
    script:
      "Musique, films, logiciels, livraisons de repas, et même voitures ou vêtements : tout semble aujourd’hui disponible par abonnement. Pour les entreprises, le modèle est très attractif. Il garantit des revenus réguliers et prévisibles, et il fidélise le client, qui hésite à résilier par simple habitude. Pour le consommateur, l’avantage est la souplesse : on paie un petit montant chaque mois plutôt qu’une grosse somme d’un coup. Mais cette souplesse a un revers. Selon une enquête récente, un ménage moyen paie près de dix abonnements différents, et en oublie environ un tiers. Les petites sommes, prélevées automatiquement, deviennent invisibles. Les associations de consommateurs dénoncent aussi les difficultés de résiliation : il suffit d’un clic pour s’abonner, mais il faut parfois une lettre recommandée pour partir. Depuis peu, la loi impose un bouton de résiliation en trois clics. Un conseil simple : une fois par an, relisez vos relevés bancaires et faites le tri.",
    questions: [
      q(
        "Pourquoi le modèle par abonnement plaît-il aux entreprises ?",
        [
          "Il garantit des revenus réguliers et fidélise",
          "Il est moins taxé",
          "Il évite la publicité",
        ],
        0,
        "“Des revenus réguliers et prévisibles, et il fidélise le client.”",
      ),
      q(
        "Quel avantage pour le consommateur ?",
        [
          "La souplesse des petits paiements mensuels",
          "Des prix toujours plus bas",
          "La propriété des produits",
        ],
        0,
        "“On paie un petit montant chaque mois.”",
      ),
      q(
        "Combien d’abonnements un ménage oublie-t-il environ ?",
        ["Aucun", "Un tiers", "La moitié"],
        1,
        "“Et en oublie environ un tiers.”",
      ),
      q(
        "Que dénoncent les associations de consommateurs ?",
        ["Les prix trop élevés", "Les difficultés de résiliation", "La qualité des services"],
        1,
        "“Les difficultés de résiliation.”",
      ),
      q(
        "Que conseille le chroniqueur ?",
        ["Résilier tous ses abonnements", "Relire ses relevés une fois par an", "Payer en espèces"],
        1,
        "“Une fois par an, relisez vos relevés bancaires et faites le tri.”",
      ),
    ],
    glossary: [
      ["résilier", "to cancel (a contract)"],
      ["prélevé", "debited"],
      ["le revers", "the downside"],
    ],
  }),
  listeningTest({
    slug: "b2-interview-traductrice",
    level: "B2",
    title: "Le métier de traductrice",
    summary: "A literary translator talks about her work.",
    tags: ["work", "language", "interview"],
    minutes: 9,
    contextEn:
      "Listen to a literary translator talking about her job and how technology is changing it.",
    script:
      "Je traduis des romans de l’espagnol vers le français depuis vingt ans. Ce qu’on ignore souvent, c’est que traduire, ce n’est pas remplacer des mots par d’autres mots. Il faut retrouver une voix, un rythme, un humour. Parfois, je passe une journée entière sur une seule page, parce qu’un jeu de mots n’existe pas en français et qu’il faut inventer un équivalent. On me demande souvent si la traduction automatique va me remplacer. Pour les textes techniques, les outils sont devenus impressionnants, je le reconnais. Mais pour la littérature, ils produisent des phrases correctes et plates. Ils ne savent pas choisir entre deux sens possibles en fonction de l’atmosphère d’un livre. Ce qui m’inquiète davantage, c’est que certains éditeurs proposent maintenant aux traducteurs de simplement relire des traductions automatiques, pour un tarif beaucoup plus bas. Le métier risque de se transformer, et pas forcément dans le bon sens.",
    questions: [
      q(
        "Selon elle, traduire, c’est…",
        [
          "remplacer des mots",
          "retrouver une voix, un rythme, un humour",
          "suivre le dictionnaire",
        ],
        1,
        "“Il faut retrouver une voix, un rythme, un humour.”",
      ),
      q(
        "Pourquoi passe-t-elle parfois une journée sur une page ?",
        [
          "À cause d’un jeu de mots intraduisible",
          "Parce que le texte est long",
          "Parce qu’elle relit tout",
        ],
        0,
        "“Un jeu de mots n’existe pas en français.”",
      ),
      q(
        "Que pense-t-elle de la traduction automatique pour la littérature ?",
        [
          "Elle est excellente",
          "Elle produit des phrases correctes mais plates",
          "Elle est inutilisable",
        ],
        1,
        "“Ils produisent des phrases correctes et plates.”",
      ),
      q(
        "Qu’est-ce qui l’inquiète le plus ?",
        [
          "La disparition des livres",
          "Les éditeurs qui proposent de relire des traductions automatiques à bas prix",
          "Le manque de romans espagnols",
        ],
        1,
        "“Simplement relire des traductions automatiques, pour un tarif beaucoup plus bas.”",
      ),
      q(
        "Pour quels textes reconnaît-elle l’efficacité des outils ?",
        ["Les poèmes", "Les textes techniques", "Les romans"],
        1,
        "“Pour les textes techniques, les outils sont devenus impressionnants.”",
      ),
    ],
    glossary: [
      ["un jeu de mots", "a pun"],
      ["plat", "flat, dull"],
      ["un tarif", "a rate"],
    ],
  }),
  listeningTest({
    slug: "b2-reportage-velo-cargo",
    level: "B2",
    title: "Livrer en vélo-cargo",
    summary: "A report on cargo-bike deliveries in a city centre.",
    tags: ["transport", "city", "environment"],
    minutes: 9,
    contextEn:
      "Listen to a report about a company that delivers parcels by cargo bike in a city centre.",
    script:
      "Dans les rues étroites du centre historique de Bordeaux, les camionnettes de livraison cèdent peu à peu la place à des vélos-cargos. La société Roue Libre en utilise une trentaine. Chaque matin, les colis arrivent dans un entrepôt situé en bordure du centre, puis ils sont répartis sur les vélos électriques, qui peuvent transporter jusqu’à cent cinquante kilos. « En ville, nous sommes plus rapides qu’une camionnette, car nous ne cherchons jamais de place pour stationner », explique la fondatrice. L’entreprise a doublé son chiffre d’affaires en deux ans, portée par les restrictions de circulation imposées par la ville. Mais le métier reste exigeant : les livreurs roulent quarante à soixante kilomètres par jour, par tous les temps. Pour fidéliser ses salariés, Roue Libre a choisi de les embaucher en contrat à durée indéterminée, et non comme indépendants, ce qui reste rare dans le secteur.",
    questions: [
      q(
        "Combien de kilos un vélo-cargo peut-il transporter ?",
        ["Jusqu’à 50 kilos", "Jusqu’à 150 kilos", "Jusqu’à 500 kilos"],
        1,
        "“Jusqu’à cent cinquante kilos.”",
      ),
      q(
        "Pourquoi les vélos sont-ils plus rapides qu’une camionnette ?",
        [
          "Ils roulent plus vite",
          "Ils n’ont pas besoin de chercher de place",
          "Ils partent plus tôt",
        ],
        1,
        "“Nous ne cherchons jamais de place pour stationner.”",
      ),
      q(
        "Qu’est-ce qui a favorisé la croissance de l’entreprise ?",
        [
          "Les restrictions de circulation de la ville",
          "Une subvention européenne",
          "La baisse des prix de l’essence",
        ],
        0,
        "“Portée par les restrictions de circulation imposées par la ville.”",
      ),
      q(
        "Combien de kilomètres font les livreurs par jour ?",
        ["10 à 20", "40 à 60", "Plus de 100"],
        1,
        "“Quarante à soixante kilomètres par jour.”",
      ),
      q(
        "Qu’est-ce qui distingue Roue Libre dans son secteur ?",
        [
          "Elle embauche ses livreurs en CDI",
          "Elle ne livre que le soir",
          "Elle utilise des scooters",
        ],
        0,
        "“Les embaucher en contrat à durée indéterminée, et non comme indépendants.”",
      ),
    ],
    glossary: [
      ["une camionnette", "a van"],
      ["un entrepôt", "a warehouse"],
      ["le chiffre d’affaires", "turnover"],
    ],
  }),
  listeningTest({
    slug: "b2-podcast-bilinguisme-enfants",
    level: "B2",
    title: "Élever des enfants bilingues",
    summary: "A podcast on raising bilingual children.",
    tags: ["family", "language", "podcast"],
    minutes: 10,
    contextEn:
      "Listen to a linguist answering common questions from parents who want to raise bilingual children.",
    script:
      "Beaucoup de parents ont peur qu’apprendre deux langues en même temps ne perturbe leur enfant. C’est une crainte compréhensible, mais elle n’est pas fondée. Les enfants bilingues commencent parfois à parler un peu plus tard, ou mélangent les deux langues dans une même phrase. Ce n’est pas un signe de confusion : c’est une étape normale, qui montre au contraire qu’ils exploitent toutes leurs ressources. Ce qui compte le plus, c’est la quantité et la qualité de l’exposition. Une langue entendue seulement une heure par semaine aura du mal à se développer. Beaucoup de familles appliquent la règle « un parent, une langue », mais ce n’est pas la seule méthode possible. L’essentiel est que chaque langue soit associée à des moments agréables : des histoires, des chansons, des jeux, des conversations avec les grands-parents. Enfin, il faut accepter que l’enfant traverse des périodes de refus. Forcer ne sert à rien ; mieux vaut continuer à parler la langue avec plaisir.",
    questions: [
      q(
        "Que pense la linguiste de la peur des parents ?",
        ["Elle est justifiée", "Elle est compréhensible mais pas fondée", "Elle est ridicule"],
        1,
        "“C’est une crainte compréhensible, mais elle n’est pas fondée.”",
      ),
      q(
        "Que signifie le mélange des deux langues chez l’enfant ?",
        ["Une confusion grave", "Une étape normale", "Un retard de langage"],
        1,
        "“C’est une étape normale.”",
      ),
      q(
        "Qu’est-ce qui compte le plus pour le développement d’une langue ?",
        [
          "La quantité et la qualité de l’exposition",
          "L’âge des parents",
          "Les cours particuliers",
        ],
        0,
        "“La quantité et la qualité de l’exposition.”",
      ),
      q(
        "Que dit-elle de la règle « un parent, une langue » ?",
        [
          "C’est la seule méthode",
          "Ce n’est pas la seule méthode possible",
          "Elle est déconseillée",
        ],
        1,
        "“Ce n’est pas la seule méthode possible.”",
      ),
      q(
        "Que faire si l’enfant refuse de parler une langue ?",
        ["Le forcer", "Continuer à parler la langue avec plaisir", "Arrêter cette langue"],
        1,
        "“Forcer ne sert à rien ; mieux vaut continuer à parler la langue avec plaisir.”",
      ),
    ],
    glossary: [
      ["fondé", "well-founded"],
      ["l’exposition", "exposure"],
      ["une étape", "a stage"],
    ],
  }),
];
