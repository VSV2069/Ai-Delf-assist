import type { LearningMaterialSeed } from "@/domain/materials";

import { listeningTest, q } from "./bank-helpers";

/** Listening practice tests, C1–C2 (original scripts, read by text-to-speech). */
export const LISTENING_BANK_C: LearningMaterialSeed[] = [
  // ── C1 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "c1-conference-villes-chaleur",
    level: "C1",
    title: "Adapter les villes à la chaleur",
    summary: "An extract from a lecture on cities and heatwaves.",
    tags: ["environment", "city", "lecture"],
    minutes: 12,
    contextEn:
      "Listen to an extract from a lecture by an urban planner about adapting cities to heatwaves.",
    script:
      "Lors des vagues de chaleur, l’écart de température entre le centre d’une grande ville et la campagne environnante peut dépasser huit degrés la nuit. C’est ce qu’on appelle l’îlot de chaleur urbain. Il s’explique par plusieurs facteurs : les matériaux sombres, comme le bitume, qui accumulent la chaleur le jour et la restituent la nuit ; la rareté de la végétation ; et la densité des bâtiments, qui empêche l’air de circuler. Pendant longtemps, la réponse a été essentiellement technique : la climatisation. Or celle-ci aggrave le problème, puisqu’elle rejette de l’air chaud à l’extérieur et consomme beaucoup d’énergie. Les solutions les plus efficaces sont souvent les plus simples : planter des arbres, dont l’ombre et l’évaporation rafraîchissent la rue ; remplacer le bitume des cours d’école par des sols perméables ; peindre les toits en couleurs claires. Encore faut-il les penser à l’échelle du quartier, et non bâtiment par bâtiment. Et il faut rappeler que la chaleur n’affecte pas tout le monde de la même façon : les personnes âgées et les habitants de logements mal isolés sont les plus exposés. L’adaptation est donc aussi une question de justice sociale.",
    questions: [
      q(
        "Qu’est-ce que l’îlot de chaleur urbain ?",
        [
          "Un quartier sans arbres",
          "L’écart de température entre la ville et la campagne",
          "Une zone climatisée",
          "Une vague de chaleur nationale",
        ],
        1,
        "The temperature gap between the city centre and the countryside.",
      ),
      q(
        "Lequel de ces facteurs explique le phénomène ?",
        [
          "Les matériaux sombres qui accumulent la chaleur",
          "Le vent de la mer",
          "Le nombre de voitures électriques",
          "L’altitude",
        ],
        0,
        "“Les matériaux sombres, comme le bitume, qui accumulent la chaleur.”",
      ),
      q(
        "Pourquoi la climatisation aggrave-t-elle le problème ?",
        [
          "Elle est trop chère",
          "Elle rejette de l’air chaud et consomme beaucoup",
          "Elle est bruyante",
          "Elle est interdite",
        ],
        1,
        "“Elle rejette de l’air chaud à l’extérieur et consomme beaucoup d’énergie.”",
      ),
      q(
        "À quelle échelle faut-il penser les solutions ?",
        [
          "Bâtiment par bâtiment",
          "À l’échelle du quartier",
          "À l’échelle nationale",
          "Pièce par pièce",
        ],
        1,
        "“À l’échelle du quartier, et non bâtiment par bâtiment.”",
      ),
      q(
        "Pourquoi l’adaptation est-elle une question de justice sociale ?",
        [
          "Parce que tout le monde est touché pareil",
          "Parce que certaines personnes sont plus exposées",
          "Parce qu’elle est financée par les impôts",
          "Parce qu’elle concerne les écoles",
        ],
        1,
        "Older people and those in poorly insulated housing are most exposed.",
      ),
    ],
    glossary: [
      ["le bitume", "asphalt"],
      ["restituer", "to give back, release"],
      ["perméable", "permeable"],
    ],
  }),
  listeningTest({
    slug: "c1-debat-intelligence-artificielle-ecole",
    level: "C1",
    title: "L’IA à l’école",
    summary: "A teacher’s view on AI tools in the classroom.",
    tags: ["education", "technology", "opinion"],
    minutes: 11,
    contextEn:
      "Listen to a secondary-school teacher giving her view on artificial intelligence tools in education.",
    script:
      "Lorsque les outils d’intelligence artificielle capables de rédiger des textes sont apparus, la première réaction de nombreux collègues a été la panique : comment évaluer un devoir à la maison si une machine peut l’écrire en quelques secondes ? Je comprends cette inquiétude, mais je crois qu’elle nous oblige surtout à nous interroger sur ce que nous évaluions vraiment. Si un exercice peut être entièrement réalisé par un outil, c’est peut-être qu’il mesurait davantage la capacité à reproduire un modèle que la capacité à penser. Dans ma classe, j’ai déplacé une partie du travail d’écriture en classe, et j’accorde plus d’importance aux étapes : le brouillon, les choix, les justifications orales. J’utilise aussi ces outils avec les élèves, pour analyser leurs erreurs : un texte généré peut être fluide et pourtant faux, et apprendre à le repérer est une compétence précieuse. Cela dit, je ne suis pas naïve. Ces outils posent de vraies questions sur les données des élèves et sur l’égalité, car tous n’y ont pas accès dans les mêmes conditions. L’interdiction pure et simple me paraît illusoire ; l’usage sans réflexion, dangereux.",
    questions: [
      q(
        "Quelle a été la première réaction de nombreux enseignants ?",
        ["L’enthousiasme", "La panique", "L’indifférence", "La curiosité"],
        1,
        "“La première réaction de nombreux collègues a été la panique.”",
      ),
      q(
        "Que suggère l’enseignante sur les exercices qu’un outil peut réaliser ?",
        [
          "Ils étaient trop difficiles",
          "Ils mesuraient peut-être la reproduction plus que la pensée",
          "Ils doivent être notés plus sévèrement",
          "Ils sont parfaits",
        ],
        1,
        "“Il mesurait davantage la capacité à reproduire un modèle que la capacité à penser.”",
      ),
      q(
        "Comment a-t-elle adapté son enseignement ?",
        [
          "Elle a supprimé l’écriture",
          "Elle valorise davantage les étapes et le travail en classe",
          "Elle interdit les ordinateurs",
          "Elle donne plus de devoirs",
        ],
        1,
        "Writing in class; drafts, choices, oral justifications.",
      ),
      q(
        "Pourquoi utilise-t-elle les outils avec les élèves ?",
        [
          "Pour gagner du temps",
          "Pour apprendre à repérer des textes fluides mais faux",
          "Pour corriger les copies",
          "Pour remplacer les manuels",
        ],
        1,
        "“Un texte généré peut être fluide et pourtant faux, et apprendre à le repérer est une compétence précieuse.”",
      ),
      q(
        "Quelle est sa position finale ?",
        [
          "Interdire ces outils",
          "Les utiliser sans limite",
          "Ni interdiction ni usage irréfléchi",
          "Attendre une loi",
        ],
        2,
        "“L’interdiction pure et simple me paraît illusoire ; l’usage sans réflexion, dangereux.”",
      ),
    ],
    glossary: [
      ["un brouillon", "a draft"],
      ["repérer", "to spot"],
      ["illusoire", "unrealistic"],
    ],
  }),
  listeningTest({
    slug: "c1-reportage-patrimoine-industriel",
    level: "C1",
    title: "Le patrimoine industriel",
    summary: "A report on turning old factories into cultural venues.",
    tags: ["culture", "history", "city"],
    minutes: 11,
    contextEn:
      "Listen to a radio report on the conversion of former industrial sites into cultural spaces.",
    script:
      "Il y a encore trente ans, les friches industrielles étaient perçues comme des cicatrices qu’il fallait effacer au plus vite. Hauts fourneaux, filatures, docks : beaucoup ont été rasés pour laisser place à des zones commerciales ou résidentielles. Puis le regard a changé. Ces bâtiments, autrefois symboles du déclin, sont devenus des lieux de mémoire. Dans le nord de la France, une ancienne filature accueille aujourd’hui une salle de spectacle, une médiathèque et des ateliers d’artistes. Son directeur insiste sur un point : « Nous n’avons pas voulu faire un musée figé. Les anciens ouvriers et leurs familles ont été associés au projet dès le départ ; certains guident même des visites. » Cette dimension participative n’est pas un détail. Plusieurs reconversions ont été critiquées pour avoir transformé l’histoire ouvrière en simple décor branché, fréquenté par un public qui n’a aucun lien avec le territoire. Le défi est donc double : préserver les murs, mais aussi transmettre les récits de ceux qui y ont travaillé.",
    questions: [
      q(
        "Comment les friches industrielles étaient-elles perçues il y a trente ans ?",
        [
          "Comme des trésors",
          "Comme des cicatrices à effacer",
          "Comme des musées",
          "Comme des lieux touristiques",
        ],
        1,
        "“Des cicatrices qu’il fallait effacer au plus vite.”",
      ),
      q(
        "Que trouve-t-on aujourd’hui dans l’ancienne filature ?",
        [
          "Un centre commercial",
          "Une salle de spectacle, une médiathèque et des ateliers",
          "Des logements de luxe",
          "Une usine moderne",
        ],
        1,
        "Listed in the report.",
      ),
      q(
        "Qu’est-ce que le directeur a voulu éviter ?",
        ["Un musée figé", "La participation des habitants", "Les visites guidées", "Les artistes"],
        0,
        "“Nous n’avons pas voulu faire un musée figé.”",
      ),
      q(
        "Quelle critique a été adressée à certaines reconversions ?",
        [
          "Elles coûtent trop cher",
          "Elles transforment l’histoire ouvrière en décor branché",
          "Elles sont trop éloignées des villes",
          "Elles détruisent les bâtiments",
        ],
        1,
        "“Transformé l’histoire ouvrière en simple décor branché.”",
      ),
      q(
        "Quel est le « double défi » mentionné à la fin ?",
        [
          "Préserver les murs et transmettre les récits",
          "Attirer les touristes et les artistes",
          "Réduire les coûts et augmenter les visites",
          "Construire et démolir",
        ],
        0,
        "“Préserver les murs, mais aussi transmettre les récits.”",
      ),
    ],
    glossary: [
      ["une friche", "a derelict site"],
      ["une filature", "a spinning mill"],
      ["branché", "trendy"],
    ],
  }),
  listeningTest({
    slug: "c1-interview-chercheuse-oceans",
    level: "C1",
    title: "Les océans et le climat",
    summary: "An oceanographer explains the role of oceans in climate.",
    tags: ["science", "environment", "interview"],
    minutes: 12,
    contextEn:
      "Listen to an oceanographer explaining the role of the oceans in regulating the climate.",
    script:
      "On parle beaucoup des forêts comme poumons de la planète, mais on oublie souvent que l’océan joue un rôle au moins aussi important. Il a absorbé environ un quart du dioxyde de carbone émis par les activités humaines, et surtout plus de quatre-vingt-dix pour cent de l’excès de chaleur accumulé depuis le début de l’ère industrielle. Sans lui, le réchauffement de l’atmosphère serait bien plus rapide. Mais ce service a un coût. En absorbant le carbone, l’eau devient plus acide, ce qui fragilise les organismes qui fabriquent une coquille ou un squelette calcaire, comme certains planctons et les coraux. Et en se réchauffant, l’océan se dilate, ce qui contribue à la montée du niveau des mers. Ce qui m’inquiète en tant que chercheuse, c’est que nous connaissons encore mal les profondeurs. Nous avons de meilleures cartes de la surface de Mars que du fond de nos océans. Or on ne protège bien que ce que l’on connaît. C’est pourquoi je plaide pour un effort international d’observation, comparable à ce qui existe pour l’atmosphère.",
    questions: [
      q(
        "Quelle part de l’excès de chaleur l’océan a-t-il absorbée ?",
        ["Environ un quart", "La moitié", "Plus de quatre-vingt-dix pour cent", "Dix pour cent"],
        2,
        "“Plus de quatre-vingt-dix pour cent de l’excès de chaleur.”",
      ),
      q(
        "Quelle conséquence a l’absorption du carbone ?",
        [
          "L’eau devient plus acide",
          "L’eau devient plus froide",
          "Le niveau des mers baisse",
          "Les poissons grossissent",
        ],
        0,
        "“L’eau devient plus acide.”",
      ),
      q(
        "Quels organismes sont fragilisés ?",
        [
          "Ceux qui ont une coquille ou un squelette calcaire",
          "Les grands mammifères",
          "Les algues de surface",
          "Les oiseaux marins",
        ],
        0,
        "Some plankton and corals.",
      ),
      q(
        "Pourquoi la chercheuse évoque-t-elle Mars ?",
        [
          "Pour parler d’exploration spatiale",
          "Pour montrer qu’on connaît mal le fond des océans",
          "Pour comparer les climats",
          "Pour critiquer les budgets",
        ],
        1,
        "“De meilleures cartes de la surface de Mars que du fond de nos océans.”",
      ),
      q(
        "Que propose-t-elle ?",
        [
          "Interdire la pêche",
          "Un effort international d’observation des océans",
          "Construire des digues",
          "Arrêter la recherche spatiale",
        ],
        1,
        "“Un effort international d’observation.”",
      ),
    ],
    glossary: [
      ["se dilater", "to expand"],
      ["calcaire", "calcareous (made of calcium carbonate)"],
      ["plaider pour", "to argue for"],
    ],
  }),
  listeningTest({
    slug: "c1-chronique-langage-politesse",
    level: "C1",
    title: "Tutoyer ou vouvoyer ?",
    summary: "A language column on the evolving use of “tu” and “vous”.",
    tags: ["language", "society", "radio"],
    minutes: 10,
    contextEn:
      "Listen to a language column about how the choice between “tu” and “vous” is changing in French.",
    script:
      "Faut-il dire « tu » ou « vous » ? La question paraît simple, elle ne l’est jamais. Dans beaucoup d’entreprises, notamment les jeunes sociétés du numérique, le tutoiement est devenu la règle, y compris avec la direction. Il est censé traduire une organisation horizontale, où chacun peut s’adresser à tous. Mais ce tutoiement généralisé ne supprime pas les hiérarchies ; il les rend parfois plus difficiles à percevoir. Un stagiaire tutoie son directeur, mais il sait parfaitement qui décide. À l’inverse, le vouvoiement n’est pas seulement une marque de distance : il peut exprimer un respect mutuel, voire protéger. Certains enseignants y tiennent précisément parce qu’il installe un cadre clair avec les élèves. Il existe aussi des différences régionales et générationnelles : le tutoiement spontané entre inconnus du même âge, courant chez les jeunes, peut choquer des personnes plus âgées. La règle d’or reste peut-être celle-ci : dans le doute, vouvoyer, et laisser l’autre proposer le tutoiement. C’est moins une question de grammaire que de relation.",
    questions: [
      q(
        "Dans quelles entreprises le tutoiement est-il devenu la règle ?",
        [
          "Les banques traditionnelles",
          "Les jeunes sociétés du numérique",
          "Les administrations",
          "Les hôpitaux",
        ],
        1,
        "“Les jeunes sociétés du numérique.”",
      ),
      q(
        "Que reproche le chroniqueur au tutoiement généralisé ?",
        [
          "Il est impoli",
          "Il rend les hiérarchies moins visibles sans les supprimer",
          "Il est grammaticalement faux",
          "Il est réservé aux jeunes",
        ],
        1,
        "“Il les rend parfois plus difficiles à percevoir.”",
      ),
      q(
        "Pourquoi certains enseignants tiennent-ils au vouvoiement ?",
        [
          "Il installe un cadre clair",
          "Il est obligatoire",
          "Il est plus court",
          "Les élèves le demandent",
        ],
        0,
        "“Parce qu’il installe un cadre clair avec les élèves.”",
      ),
      q(
        "Quelle « règle d’or » propose-t-il ?",
        [
          "Toujours tutoyer",
          "Dans le doute, vouvoyer et laisser l’autre proposer le tutoiement",
          "Suivre l’âge de la personne",
          "Demander directement",
        ],
        1,
        "Stated near the end.",
      ),
      q(
        "Selon la conclusion, le choix entre « tu » et « vous » est surtout…",
        [
          "une question de grammaire",
          "une question de relation",
          "une question régionale",
          "une question juridique",
        ],
        1,
        "“C’est moins une question de grammaire que de relation.”",
      ),
    ],
    glossary: [
      ["le tutoiement", "using “tu”"],
      ["horizontal", "flat (organisation)"],
      ["y tenir", "to insist on it"],
    ],
  }),
  listeningTest({
    slug: "c1-temoignage-medecin-urgence",
    level: "C1",
    title: "Une nuit aux urgences",
    summary: "An emergency doctor describes a night shift.",
    tags: ["health", "work", "testimony"],
    minutes: 11,
    contextEn:
      "Listen to an emergency doctor describing her night shifts and the pressures of her job.",
    script:
      "Une garde aux urgences commence à dix-huit heures et se termine le lendemain matin. Entre-temps, on peut voir passer une cinquantaine de patients, de la simple entorse à l’arrêt cardiaque. Ce qui épuise, ce n’est pas tant le rythme que l’imprévisibilité : on ne sait jamais si la prochaine heure sera calme ou si trois ambulances vont arriver en même temps. Il faut sans cesse hiérarchiser, décider qui passe en premier, et accepter de faire attendre des personnes qui souffrent. C’est sans doute le plus difficile moralement. Une part importante de nos patients ne relève pas réellement de l’urgence : ils viennent parce qu’ils n’ont pas trouvé de médecin disponible en ville. Je ne les blâme pas, ils n’ont souvent pas d’autre solution. Mais cela allonge l’attente pour tout le monde. Malgré tout, je n’envisage pas de changer de métier. Il y a, au milieu de la nuit, une solidarité dans l’équipe que je n’ai trouvée nulle part ailleurs.",
    questions: [
      q(
        "Combien de patients peut-on voir pendant une garde ?",
        ["Une dizaine", "Une cinquantaine", "Une centaine", "Deux cents"],
        1,
        "“Une cinquantaine de patients.”",
      ),
      q(
        "Qu’est-ce qui épuise le plus, selon elle ?",
        ["Le rythme", "L’imprévisibilité", "Le salaire", "Les horaires de jour"],
        1,
        "“Ce n’est pas tant le rythme que l’imprévisibilité.”",
      ),
      q(
        "Quel aspect est le plus difficile moralement ?",
        [
          "Travailler la nuit",
          "Faire attendre des personnes qui souffrent",
          "Parler aux familles",
          "Remplir les dossiers",
        ],
        1,
        "“Accepter de faire attendre des personnes qui souffrent.”",
      ),
      q(
        "Pourquoi certains patients viennent-ils aux urgences sans réelle urgence ?",
        [
          "Ils préfèrent l’hôpital",
          "Ils n’ont pas trouvé de médecin disponible",
          "C’est gratuit",
          "Ils habitent à côté",
        ],
        1,
        "“Ils n’ont pas trouvé de médecin disponible en ville.”",
      ),
      q(
        "Pourquoi n’envisage-t-elle pas de changer de métier ?",
        [
          "Le salaire est élevé",
          "La solidarité de l’équipe",
          "Les horaires sont flexibles",
          "Elle va bientôt partir à la retraite",
        ],
        1,
        "“Une solidarité dans l’équipe que je n’ai trouvée nulle part ailleurs.”",
      ),
    ],
    glossary: [
      ["une garde", "an on-call shift"],
      ["une entorse", "a sprain"],
      ["hiérarchiser", "to prioritise"],
    ],
  }),
  listeningTest({
    slug: "c1-analyse-economie-collaborative",
    level: "C1",
    title: "Les limites de l’économie collaborative",
    summary: "An economist analyses the sharing economy.",
    tags: ["economy", "society", "analysis"],
    minutes: 11,
    contextEn: "Listen to an economist analysing what the so-called sharing economy has become.",
    script:
      "Au début des années deux mille dix, l’économie dite collaborative suscitait de grands espoirs. Partager sa voiture, louer sa chambre, prêter ses outils : il s’agissait, disait-on, de mieux utiliser les ressources existantes et de recréer du lien entre les gens. Une quinzaine d’années plus tard, le bilan est plus ambigu. Certaines plateformes ont effectivement permis de réduire le gaspillage ou de compléter des revenus modestes. Mais beaucoup se sont transformées en entreprises de très grande taille, dont la logique est bien plus commerciale que collaborative. Dans plusieurs grandes villes, la location de courte durée a ainsi retiré des milliers de logements du marché locatif traditionnel, contribuant à la hausse des loyers. Quant aux travailleurs des plateformes de livraison ou de transport, leur statut d’indépendant les prive souvent de protections élémentaires. Faut-il pour autant condamner le modèle ? Je ne le crois pas. Les petites initiatives locales, coopératives ou associatives, montrent qu’un autre fonctionnement est possible. Le problème n’est pas le partage, mais la concentration du pouvoir entre quelques acteurs.",
    questions: [
      q(
        "Quels espoirs suscitait l’économie collaborative au départ ?",
        [
          "Mieux utiliser les ressources et recréer du lien",
          "Enrichir rapidement les investisseurs",
          "Remplacer l’État",
          "Supprimer les transports publics",
        ],
        0,
        "Better use of resources and reconnecting people.",
      ),
      q(
        "Comment l’économiste qualifie-t-il le bilan ?",
        ["Excellent", "Ambigu", "Catastrophique", "Inexistant"],
        1,
        "“Le bilan est plus ambigu.”",
      ),
      q(
        "Quel effet de la location de courte durée est mentionné ?",
        [
          "La baisse des loyers",
          "Le retrait de logements du marché locatif traditionnel",
          "La construction de nouveaux hôtels",
          "La baisse du tourisme",
        ],
        1,
        "“A retiré des milliers de logements du marché locatif traditionnel.”",
      ),
      q(
        "Quel problème touche les travailleurs des plateformes ?",
        [
          "Des salaires trop élevés",
          "L’absence de protections liée à leur statut d’indépendant",
          "Des horaires trop courts",
          "Le manque de clients",
        ],
        1,
        "“Leur statut d’indépendant les prive souvent de protections élémentaires.”",
      ),
      q(
        "Selon l’économiste, quel est le vrai problème ?",
        [
          "Le partage lui-même",
          "La concentration du pouvoir entre quelques acteurs",
          "Les coopératives",
          "La technologie",
        ],
        1,
        "“Le problème n’est pas le partage, mais la concentration du pouvoir.”",
      ),
    ],
    glossary: [
      ["susciter", "to arouse"],
      ["le marché locatif", "the rental market"],
      ["élémentaire", "basic"],
    ],
  }),
  listeningTest({
    slug: "c1-presentation-livre-histoire-cartes",
    level: "C1",
    title: "Une histoire des cartes",
    summary: "A historian presents her book on maps.",
    tags: ["history", "culture", "books"],
    minutes: 10,
    contextEn: "Listen to a historian presenting her new book about the history of maps.",
    script:
      "On croit volontiers qu’une carte est un simple reflet du territoire, objectif et neutre. Mon livre essaie de montrer qu’il n’en est rien. Toute carte résulte de choix : ce que l’on représente et ce que l’on omet, le centre que l’on adopte, l’échelle, les noms que l’on inscrit. Pendant des siècles, les cartes européennes ont placé l’Europe au centre et en haut, ce qui n’a rien d’évident sur une sphère. Certaines cartes coloniales effaçaient les noms locaux pour les remplacer par ceux des conquérants, et faisaient apparaître comme vides des territoires pourtant habités. La carte était alors un instrument de pouvoir autant qu’un outil de connaissance. Aujourd’hui, avec les cartes numériques, la question se pose autrement. Les applications que nous consultons chaque jour décident de ce qui est visible : tel restaurant apparaît, tel autre non, selon des critères qui restent souvent opaques. Je ne prétends pas qu’il faille se méfier de toutes les cartes. Mais apprendre à les lire de manière critique me semble aussi important qu’apprendre à les lire tout court.",
    questions: [
      q(
        "Quelle idée reçue l’historienne conteste-t-elle ?",
        [
          "Les cartes sont toujours fausses",
          "Une carte est un reflet objectif et neutre",
          "Les cartes sont inutiles",
          "Les cartes anciennes sont plus précises",
        ],
        1,
        "“Une carte est un simple reflet du territoire, objectif et neutre.”",
      ),
      q(
        "Quel exemple de choix cartographique cite-t-elle ?",
        [
          "Placer l’Europe au centre et en haut",
          "Utiliser des couleurs vives",
          "Dessiner les montagnes en 3D",
          "Écrire en latin",
        ],
        0,
        "European maps placed Europe at the centre and top.",
      ),
      q(
        "Que faisaient certaines cartes coloniales ?",
        [
          "Elles effaçaient les noms locaux",
          "Elles ajoutaient des villes imaginaires",
          "Elles étaient interdites",
          "Elles représentaient uniquement les côtes",
        ],
        0,
        "“Effaçaient les noms locaux pour les remplacer par ceux des conquérants.”",
      ),
      q(
        "Quel problème posent les cartes numériques ?",
        [
          "Elles sont trop lentes",
          "Elles décident de ce qui est visible selon des critères opaques",
          "Elles coûtent cher",
          "Elles sont imprécises",
        ],
        1,
        "“Selon des critères qui restent souvent opaques.”",
      ),
      q(
        "Que recommande-t-elle ?",
        [
          "Ne plus utiliser de cartes",
          "Apprendre à lire les cartes de manière critique",
          "Revenir aux cartes papier",
          "Faire confiance aux applications",
        ],
        1,
        "“Apprendre à les lire de manière critique.”",
      ),
    ],
    glossary: [
      ["omettre", "to leave out"],
      ["opaque", "opaque, unclear"],
      ["un conquérant", "a conqueror"],
    ],
  }),

  // ── C2 ────────────────────────────────────────────────────────────────────
  listeningTest({
    slug: "c2-conference-philosophie-travail",
    level: "C2",
    title: "Que vaut le travail ?",
    summary: "An extract from a philosophy lecture on work.",
    tags: ["philosophy", "work", "lecture"],
    minutes: 13,
    contextEn:
      "Listen to an extract from a philosophy lecture about the meaning and value of work.",
    script:
      "On a longtemps opposé deux conceptions du travail. Pour la première, héritée d’une longue tradition, le travail serait une peine, une nécessité que l’on subit pour survivre, et la liberté commencerait là où il s’arrête. Pour la seconde, le travail serait au contraire le lieu même où l’être humain se réalise, transforme le monde et se transforme lui-même. Ces deux visions ne s’excluent pas autant qu’on le croit ; elles décrivent plutôt les deux faces d’une même activité, selon les conditions dans lesquelles elle s’exerce. Ce qui me paraît décisif aujourd’hui, c’est la question de la reconnaissance. Un travail peut être pénible et pourtant porteur de sens, s’il est reconnu comme utile. À l’inverse, un emploi confortable et bien rémunéré peut devenir insupportable s’il apparaît comme vide, sans destinataire ni effet perceptible. La crise sanitaire a d’ailleurs révélé un paradoxe : les métiers que nous avons collectivement jugés essentiels — soigner, nettoyer, livrer, enseigner — sont souvent parmi les moins valorisés, tant symboliquement que financièrement. Interroger la valeur du travail, c’est donc moins se demander s’il faut travailler que se demander comment nous mesurons ce qui compte.",
    questions: [
      q(
        "Quelles sont les deux conceptions du travail présentées ?",
        [
          "Une peine subie et un lieu de réalisation de soi",
          "Un loisir et une obligation légale",
          "Une activité manuelle et intellectuelle",
          "Un droit et un devoir",
        ],
        0,
        "Work as hardship vs work as self-realisation.",
      ),
      q(
        "Comment le conférencier articule-t-il ces deux conceptions ?",
        [
          "Elles s’opposent totalement",
          "Ce sont deux faces d’une même activité selon les conditions",
          "Seule la première est vraie",
          "Seule la seconde est moderne",
        ],
        1,
        "“Elles décrivent plutôt les deux faces d’une même activité.”",
      ),
      q(
        "Quelle notion lui paraît décisive aujourd’hui ?",
        ["Le salaire", "La reconnaissance", "Le temps libre", "La productivité"],
        1,
        "“C’est la question de la reconnaissance.”",
      ),
      q(
        "Pourquoi un emploi confortable peut-il devenir insupportable ?",
        [
          "S’il est mal payé",
          "S’il apparaît vide de sens et sans effet perceptible",
          "S’il est trop exigeant",
          "S’il est à temps partiel",
        ],
        1,
        "“S’il apparaît comme vide, sans destinataire ni effet perceptible.”",
      ),
      q(
        "Quel paradoxe la crise sanitaire a-t-elle révélé ?",
        [
          "Les métiers essentiels sont souvent les moins valorisés",
          "Le télétravail est inefficace",
          "Les salaires ont augmenté partout",
          "Les métiers inutiles ont disparu",
        ],
        0,
        "Essential jobs are among the least valued.",
      ),
      q(
        "Quelle est la question finale proposée ?",
        [
          "Faut-il travailler ?",
          "Comment mesurons-nous ce qui compte ?",
          "Faut-il supprimer le travail ?",
          "Combien faut-il travailler ?",
        ],
        1,
        "“Se demander comment nous mesurons ce qui compte.”",
      ),
    ],
    glossary: [
      ["subir", "to endure"],
      ["porteur de sens", "meaningful"],
      ["un destinataire", "a recipient"],
    ],
  }),
  listeningTest({
    slug: "c2-entretien-romancier-fiction",
    level: "C2",
    title: "Pourquoi écrire de la fiction ?",
    summary: "A novelist reflects on the purpose of fiction.",
    tags: ["literature", "interview"],
    minutes: 12,
    contextEn:
      "Listen to a novelist reflecting on why fiction still matters in an age of information.",
    script:
      "On me demande parfois à quoi bon inventer des histoires, à une époque où nous sommes submergés d’informations, de témoignages, de documents. La question est légitime, mais elle repose à mon sens sur un malentendu. La fiction ne prétend pas rivaliser avec le reportage sur le terrain des faits. Elle opère ailleurs : elle permet d’habiter, pendant quelques heures, une conscience qui n’est pas la nôtre. Un article peut m’apprendre qu’une ville a été bombardée ; un roman peut me faire éprouver ce que signifie attendre, dans une cave, sans savoir si l’on reverra les siens. Ce n’est pas un savoir de même nature. Je me méfie toutefois de l’idée, très répandue, selon laquelle la lecture de romans rendrait automatiquement plus empathique. Ce serait trop beau. On peut lire beaucoup et rester indifférent, et certaines fictions cultivent précisément l’aveuglement. La littérature n’est pas une vertu ; c’est une possibilité, que chaque lecteur actualise ou non. Ce qui me retient d’abandonner, c’est cette possibilité-là : qu’une phrase, écrite par un inconnu, déplace un jour quelque chose chez quelqu’un que je ne rencontrerai jamais.",
    questions: [
      q(
        "Selon le romancier, sur quel malentendu repose la question « à quoi bon inventer des histoires » ?",
        [
          "La fiction rivaliserait avec le reportage sur les faits",
          "Les romans seraient trop longs",
          "Personne ne lit plus",
          "Les faits seraient inutiles",
        ],
        0,
        "“La fiction ne prétend pas rivaliser avec le reportage sur le terrain des faits.”",
      ),
      q(
        "Que permet la fiction, selon lui ?",
        [
          "D’habiter une conscience qui n’est pas la nôtre",
          "De connaître les dates historiques",
          "De vérifier les informations",
          "D’apprendre une langue",
        ],
        0,
        "“Habiter, pendant quelques heures, une conscience qui n’est pas la nôtre.”",
      ),
      q(
        "Quelle différence établit-il entre l’article et le roman ?",
        [
          "L’un informe, l’autre fait éprouver",
          "L’un est vrai, l’autre faux",
          "L’un est court, l’autre long",
          "Aucune",
        ],
        0,
        "An article teaches a fact; a novel makes you feel what it means.",
      ),
      q(
        "Que pense-t-il de l’idée que lire rend plus empathique ?",
        [
          "Il l’approuve totalement",
          "Il s’en méfie : ce n’est pas automatique",
          "Il la trouve prouvée scientifiquement",
          "Il n’en parle pas",
        ],
        1,
        "“Je me méfie toutefois de l’idée … Ce serait trop beau.”",
      ),
      q(
        "Que signifie « La littérature n’est pas une vertu ; c’est une possibilité » ?",
        [
          "Son effet dépend de ce que chaque lecteur en fait",
          "Elle est inutile",
          "Elle rend les gens meilleurs",
          "Elle est réservée aux experts",
        ],
        0,
        "“Que chaque lecteur actualise ou non.”",
      ),
    ],
    glossary: [
      ["submergé", "overwhelmed"],
      ["éprouver", "to feel, experience"],
      ["l’aveuglement", "blindness (moral)"],
    ],
  }),
  listeningTest({
    slug: "c2-debat-droit-oubli",
    level: "C2",
    title: "Le droit à l’oubli",
    summary: "A legal scholar on the right to be forgotten online.",
    tags: ["law", "technology", "debate"],
    minutes: 12,
    contextEn: "Listen to a legal scholar discussing the “right to be forgotten” on the internet.",
    script:
      "Le droit à l’oubli numérique part d’un constat simple : internet n’oublie rien. Une erreur de jeunesse, une condamnation ancienne, un article de presse sur un fait divers peuvent ressurgir des années plus tard au premier résultat d’une recherche, et compromettre une embauche ou une relation. Or nos sociétés ont toujours ménagé une forme d’oubli : la prescription en droit pénal, la réhabilitation, ou simplement l’effacement progressif des mémoires. Il s’agit donc, en un sens, de rétablir un équilibre ancien. Mais la mise en œuvre soulève des difficultés considérables. Qui doit décider de ce qui peut être déréférencé ? Confier cette décision aux moteurs de recherche eux-mêmes, comme c’est en partie le cas, revient à déléguer à des entreprises privées un arbitrage délicat entre vie privée et liberté d’informer. Et que dire des personnalités publiques ? L’homme politique qui a commis une faute dans l’exercice de ses fonctions ne saurait invoquer l’oubli comme le citoyen ordinaire. Le droit à l’oubli n’est pas un droit à réécrire l’histoire ; c’est un droit à ne pas être réduit indéfiniment à un moment de son passé.",
    questions: [
      q(
        "De quel constat part le droit à l’oubli ?",
        [
          "Internet n’oublie rien",
          "Les gens oublient trop vite",
          "La presse ment",
          "Les lois sont anciennes",
        ],
        0,
        "“Internet n’oublie rien.”",
      ),
      q(
        "Pourquoi le juriste parle-t-il de « rétablir un équilibre ancien » ?",
        [
          "Parce que les sociétés ont toujours prévu une forme d’oubli",
          "Parce que le droit à l’oubli existe depuis le Moyen Âge",
          "Parce qu’internet est ancien",
          "Parce que la presse était plus libre",
        ],
        0,
        "Prescription, rehabilitation, fading memories.",
      ),
      q(
        "Quel problème pose le fait de confier la décision aux moteurs de recherche ?",
        [
          "Ils sont trop lents",
          "On délègue à des entreprises privées un arbitrage délicat",
          "Ils refusent toutes les demandes",
          "Ils sont étrangers",
        ],
        1,
        "“Déléguer à des entreprises privées un arbitrage délicat.”",
      ),
      q(
        "Que dit-il des personnalités publiques ?",
        [
          "Elles ont plus de droit à l’oubli",
          "Elles ne peuvent pas invoquer l’oubli comme un citoyen ordinaire pour leurs fautes publiques",
          "Elles en sont totalement exclues",
          "Il n’en parle pas",
        ],
        1,
        "“Ne saurait invoquer l’oubli comme le citoyen ordinaire.”",
      ),
      q(
        "Comment définit-il finalement le droit à l’oubli ?",
        [
          "Un droit à réécrire l’histoire",
          "Un droit à ne pas être réduit indéfiniment à un moment de son passé",
          "Un droit à supprimer la presse",
          "Un droit réservé aux jeunes",
        ],
        1,
        "Final sentence.",
      ),
    ],
    glossary: [
      ["la prescription", "statute of limitations"],
      ["déréférencer", "to delist (from search results)"],
      ["un arbitrage", "a balancing decision"],
    ],
  }),
  listeningTest({
    slug: "c2-chronique-musique-silence",
    level: "C2",
    title: "L’éloge du silence",
    summary: "A cultural column on silence in music and life.",
    tags: ["music", "culture", "column"],
    minutes: 11,
    contextEn: "Listen to a cultural column about silence, in music and in everyday life.",
    script:
      "Un chef d’orchestre me confiait un jour que le moment le plus difficile d’un concert n’était pas le premier accord, mais le silence qui suit le dernier. Ces quelques secondes où la musique continue de résonner dans les têtes, avant que n’éclatent les applaudissements, font partie de l’œuvre. Or ce silence est de plus en plus menacé : il suffit d’un spectateur impatient pour le briser. Ce détail en dit long sur notre rapport contemporain au vide. Dans les gares, les magasins, les ascenseurs, une musique d’ambiance comble le moindre interstice, comme si l’absence de son était devenue une anomalie, voire une source d’inquiétude. Les compositeurs, eux, savent depuis longtemps que le silence n’est pas l’absence de musique mais l’un de ses matériaux. Une pause bien placée crée l’attente, donne au son suivant sa densité. Peut-être en va-t-il de même dans une conversation : celui qui ne laisse jamais de silence ne laisse jamais à l’autre la place de répondre. Réapprendre à supporter le silence, ce serait peut-être réapprendre à écouter.",
    questions: [
      q(
        "Selon le chef d’orchestre, quel est le moment le plus difficile d’un concert ?",
        [
          "Le premier accord",
          "Le silence après la dernière note",
          "L’entracte",
          "L’accord des instruments",
        ],
        1,
        "“Le silence qui suit le dernier.”",
      ),
      q(
        "Qu’est-ce qui menace ce silence ?",
        [
          "L’impatience d’un spectateur",
          "La mauvaise acoustique",
          "Les téléphones des musiciens",
          "La longueur des œuvres",
        ],
        0,
        "“Il suffit d’un spectateur impatient pour le briser.”",
      ),
      q(
        "Que révèle la musique d’ambiance dans les lieux publics ?",
        [
          "Notre difficulté à supporter le vide",
          "Le goût du public pour la musique",
          "La qualité des haut-parleurs",
          "Le besoin de publicité",
        ],
        0,
        "Silence has become an anomaly or a source of anxiety.",
      ),
      q(
        "Pour les compositeurs, qu’est-ce que le silence ?",
        [
          "L’absence de musique",
          "Un matériau de la musique",
          "Une erreur",
          "Un moment de repos pour les musiciens",
        ],
        1,
        "“L’un de ses matériaux.”",
      ),
      q(
        "Quel lien le chroniqueur fait-il avec la conversation ?",
        [
          "Ne pas laisser de silence empêche l’autre de répondre",
          "Il faut parler sans arrêt",
          "La musique aide à converser",
          "Le silence est impoli",
        ],
        0,
        "“Celui qui ne laisse jamais de silence ne laisse jamais à l’autre la place de répondre.”",
      ),
    ],
    glossary: [
      ["un accord", "a chord"],
      ["combler", "to fill"],
      ["un interstice", "a gap"],
    ],
  }),
  listeningTest({
    slug: "c2-analyse-democratie-participative",
    level: "C2",
    title: "La démocratie participative",
    summary: "A political scientist on citizens’ assemblies.",
    tags: ["politics", "society", "analysis"],
    minutes: 12,
    contextEn: "Listen to a political scientist analysing citizens’ assemblies drawn by lot.",
    script:
      "Les conventions citoyennes, composées de personnes tirées au sort et chargées de formuler des propositions sur une question précise, se sont multipliées ces dernières années. Leurs promoteurs y voient un remède à la crise de la représentation : des citoyens ordinaires, informés par des experts et délibérant pendant plusieurs mois, parviendraient à des propositions plus équilibrées que des élus soumis à des pressions électorales. Les expériences menées confirment en partie cet optimisme : les participants s’approprient des sujets complexes et font souvent évoluer leurs positions initiales. Mais la principale difficulté se situe en aval. Que deviennent leurs propositions ? Lorsque le pouvoir politique promet de les reprendre « sans filtre » puis en écarte une large partie, la déception est à la mesure des espoirs suscités, et le dispositif peut finir par alimenter la défiance qu’il était censé combattre. Le tirage au sort n’est donc pas une baguette magique. Il ne produit ses effets que si l’articulation avec les institutions existantes est pensée dès le départ, et si chacun sait clairement, avant de commencer, quel poids aura l’avis rendu.",
    questions: [
      q(
        "Comment sont composées les conventions citoyennes ?",
        ["De personnes élues", "De personnes tirées au sort", "D’experts", "De fonctionnaires"],
        1,
        "“Composées de personnes tirées au sort.”",
      ),
      q(
        "Quel avantage leurs promoteurs leur attribuent-ils ?",
        [
          "Des propositions plus équilibrées, sans pression électorale",
          "Des décisions plus rapides",
          "Des coûts réduits",
          "La suppression des élections",
        ],
        0,
        "Ordinary citizens free from electoral pressure.",
      ),
      q(
        "Qu’ont montré les expériences ?",
        [
          "Les participants ne comprennent pas les sujets",
          "Les participants s’approprient les sujets et font évoluer leurs positions",
          "Les experts décident de tout",
          "Les débats sont toujours bloqués",
        ],
        1,
        "Stated in the middle of the script.",
      ),
      q(
        "Où se situe la principale difficulté ?",
        [
          "Dans le tirage au sort",
          "Dans le devenir des propositions",
          "Dans le choix des experts",
          "Dans la durée des débats",
        ],
        1,
        "“La principale difficulté se situe en aval. Que deviennent leurs propositions ?”",
      ),
      q(
        "Que risque-t-il de se passer si les propositions sont écartées ?",
        ["La défiance augmente", "Les citoyens votent davantage", "Les élus démissionnent", "Rien"],
        0,
        "“Le dispositif peut finir par alimenter la défiance.”",
      ),
      q(
        "À quelle condition le tirage au sort produit-il ses effets ?",
        [
          "S’il est obligatoire",
          "Si son articulation avec les institutions est pensée dès le départ",
          "S’il concerne tous les sujets",
          "S’il est fait par les élus",
        ],
        1,
        "Final sentence.",
      ),
    ],
    glossary: [
      ["tiré au sort", "drawn by lot"],
      ["en aval", "downstream, afterwards"],
      ["une baguette magique", "a magic wand"],
    ],
  }),
  listeningTest({
    slug: "c2-recit-radio-souvenir-ecole",
    level: "C2",
    title: "Un souvenir d’école",
    summary: "A writer’s radio reading of a childhood memory.",
    tags: ["literature", "memory", "radio"],
    minutes: 10,
    contextEn:
      "Listen to a writer reading, on the radio, a short personal text about a childhood memory.",
    script:
      "Je garde de l’école primaire un souvenir précis et dérisoire : l’odeur de la colle blanche, celle qu’on étalait avec une petite spatule en plastique. Je pourrais la reconnaître entre mille, alors que j’ai oublié le visage de la plupart de mes camarades. La mémoire a de ces injustices. L’institutrice s’appelait madame Rigal. Elle avait une manière de prononcer mon prénom, en appuyant légèrement sur la deuxième syllabe, qui me donnait l’impression d’être quelqu’un. Je ne crois pas qu’elle m’ait jamais fait de compliment explicite. Mais un jour, elle a lu mon texte à voix haute devant la classe, sans dire de qui il était. Je me souviens d’avoir eu chaud aux oreilles, d’avoir regardé mes chaussures. Personne n’a deviné. Ce secret partagé avec elle a duré toute l’année, et je soupçonne qu’il a décidé de bien des choses ensuite. On parle beaucoup de vocations ; on parle moins de ces gestes minuscules, presque invisibles, qui autorisent un enfant à se penser capable.",
    questions: [
      q(
        "Quel souvenir précis l’auteur garde-t-il de l’école ?",
        [
          "Le visage de ses camarades",
          "L’odeur de la colle blanche",
          "La couleur de la classe",
          "Le bruit de la cloche",
        ],
        1,
        "“L’odeur de la colle blanche.”",
      ),
      q(
        "Que signifie « La mémoire a de ces injustices » ?",
        [
          "Elle retient l’insignifiant et oublie l’important",
          "Elle est toujours fiable",
          "Elle déforme tout volontairement",
          "Elle favorise les bons élèves",
        ],
        0,
        "He remembers glue but has forgotten his classmates’ faces.",
      ),
      q(
        "Pourquoi la façon dont l’institutrice prononçait son prénom comptait-elle ?",
        [
          "Elle le faisait rire",
          "Elle lui donnait l’impression d’être quelqu’un",
          "Elle l’agaçait",
          "Elle se trompait toujours",
        ],
        1,
        "“Me donnait l’impression d’être quelqu’un.”",
      ),
      q(
        "Comment l’auteur a-t-il réagi quand son texte a été lu ?",
        [
          "Il s’est levé fièrement",
          "Il a ressenti de la gêne et regardé ses chaussures",
          "Il a protesté",
          "Il a pleuré",
        ],
        1,
        "“D’avoir eu chaud aux oreilles, d’avoir regardé mes chaussures.”",
      ),
      q(
        "Quelle idée conclut le texte ?",
        [
          "Les grandes vocations naissent de grands discours",
          "De petits gestes peuvent permettre à un enfant de se croire capable",
          "L’école primaire est inutile",
          "Les compliments sont dangereux",
        ],
        1,
        "“Ces gestes minuscules … qui autorisent un enfant à se penser capable.”",
      ),
    ],
    glossary: [
      ["dérisoire", "trivial"],
      ["une spatule", "a spatula"],
      ["soupçonner", "to suspect"],
    ],
  }),
  listeningTest({
    slug: "c2-chronique-terroir-authenticite",
    level: "C2",
    title: "Le mythe du terroir",
    summary: "A food column questioning the idea of “authentic” cuisine.",
    tags: ["food", "culture", "column"],
    minutes: 11,
    contextEn:
      "Listen to a food column that questions the idea of “authentic”, unchanging regional cuisine.",
    script:
      "Rien ne se vend mieux, aujourd’hui, que l’authenticité. Recette « de grand-mère », produit « du terroir », plat « traditionnel depuis toujours » : ces étiquettes rassurent, parce qu’elles promettent une continuité, un enracinement, à l’abri des modes. Il suffit pourtant d’ouvrir un livre d’histoire de l’alimentation pour voir vaciller ces certitudes. La tomate, sans laquelle on n’imagine plus la cuisine provençale, n’y est devenue courante qu’au dix-neuvième siècle. Bien des spécialités régionales, que l’on croit immémoriales, ont été codifiées tardivement, parfois par des guides touristiques soucieux d’offrir aux visiteurs une image pittoresque et stable de la province. La tradition culinaire, en somme, est moins un héritage figé qu’une invention continue, faite d’emprunts, d’adaptations et d’oublis. Faut-il en conclure que le terroir n’est qu’un argument de vente ? Ce serait aller trop vite. Le lien entre un produit, un sol et un savoir-faire est bien réel, et mérite d’être protégé. Ce qui pose problème, c’est la fiction d’une pureté originelle, qui condamne toute évolution comme une trahison. Les cuisines vivantes ont toujours été métissées ; c’est leur immobilité, non leur changement, qui devrait nous inquiéter.",
    questions: [
      q(
        "Pourquoi les étiquettes « authentiques » rassurent-elles ?",
        [
          "Elles promettent une continuité à l’abri des modes",
          "Elles garantissent un prix bas",
          "Elles sont obligatoires",
          "Elles indiquent un produit bio",
        ],
        0,
        "“Elles promettent une continuité, un enracinement, à l’abri des modes.”",
      ),
      q(
        "Pourquoi la chroniqueuse cite-t-elle la tomate ?",
        [
          "Pour montrer qu’un ingrédient « traditionnel » est relativement récent",
          "Pour critiquer la cuisine provençale",
          "Pour donner une recette",
          "Pour parler de l’agriculture moderne",
        ],
        0,
        "It only became common in Provençal cooking in the 19th century.",
      ),
      q(
        "Quel rôle ont joué certains guides touristiques ?",
        [
          "Ils ont codifié des spécialités pour offrir une image pittoresque",
          "Ils ont interdit certaines recettes",
          "Ils ont inventé la tomate",
          "Ils ont critiqué les restaurants",
        ],
        0,
        "“Codifiées tardivement, parfois par des guides touristiques…”",
      ),
      q(
        "Comment définit-elle la tradition culinaire ?",
        [
          "Un héritage figé",
          "Une invention continue faite d’emprunts et d’adaptations",
          "Une invention commerciale",
          "Un ensemble de règles officielles",
        ],
        1,
        "“Moins un héritage figé qu’une invention continue.”",
      ),
      q(
        "Que juge-t-elle problématique ?",
        [
          "Le lien entre produit et sol",
          "La fiction d’une pureté originelle qui condamne toute évolution",
          "La protection des produits locaux",
          "Les livres d’histoire",
        ],
        1,
        "“C’est la fiction d’une pureté originelle, qui condamne toute évolution comme une trahison.”",
      ),
    ],
    glossary: [
      ["le terroir", "local land and its produce"],
      ["vaciller", "to waver"],
      ["métissé", "mixed, hybrid"],
    ],
  }),
];
