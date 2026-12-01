import type { LearningMaterialSeed } from "@/domain/materials";

import { writingTask } from "./bank-helpers";

/** Writing practice tasks, C1–C2, each with an original model answer. */
export const WRITING_BANK_C: LearningMaterialSeed[] = [
  // ── C1 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "c1-essai-intelligence-artificielle-emploi",
    level: "C1",
    title: "L’IA va-t-elle supprimer nos emplois ?",
    summary: "An argued essay on artificial intelligence and work.",
    tags: ["technology", "work", "essay"],
    minutes: 50,
    taskFr:
      "Une revue de réflexion consacre un numéro à la question : « L’intelligence artificielle menace-t-elle l’emploi ? » Rédigez un essai argumenté, structuré, qui dépasse l’opposition entre optimisme et pessimisme.",
    taskEn:
      "A current-affairs review is devoting an issue to the question: “Does artificial intelligence threaten jobs?” Write a structured, argued essay that goes beyond a simple opposition between optimism and pessimism.",
    words: [220, 320],
    criteria: [
      "Frames the issue with a clear problem statement",
      "Builds a structured, progressive argument",
      "Uses precise examples and avoids generalisations",
      "Shows nuance and a personal position",
      "Masters complex syntax and a precise register",
    ],
    phrases: [
      ["Il serait réducteur de…", "It would be simplistic to…"],
      ["Loin de…, …", "Far from…"],
      ["Dès lors, …", "Consequently…"],
      ["Reste à savoir si…", "It remains to be seen whether…"],
      ["C’est moins… que…", "It is less… than…"],
    ],
    model:
      "Chaque innovation technique majeure a ravivé la crainte d’un « chômage technologique ». L’intelligence artificielle ne fait pas exception, avec une particularité : elle ne menace plus seulement les tâches manuelles, mais aussi des métiers intellectuels que l’on croyait à l’abri. Faut-il pour autant redouter une disparition massive du travail ? Il serait réducteur de répondre par oui ou par non.\nL’histoire invite d’abord à la prudence. La mécanisation de l’agriculture, puis l’informatisation des bureaux, ont détruit d’innombrables emplois, mais elles en ont créé d’autres, souvent impossibles à imaginer auparavant. Rien n’interdit de penser que l’intelligence artificielle suivra la même trajectoire.\nCette comparaison a toutefois ses limites. La vitesse de diffusion des outils actuels est sans précédent, et les personnes dont les tâches sont automatisées ne sont pas nécessairement celles qui occuperont les nouveaux postes. Un traducteur technique de cinquante ans ne deviendra pas spontanément ingénieur en données. Dès lors, la question est moins celle du volume global d’emplois que celle des transitions individuelles.\nLoin d’être une fatalité, l’impact de l’intelligence artificielle dépendra largement de choix collectifs : investissement dans la formation continue, partage des gains de productivité, place laissée au jugement humain dans les décisions sensibles. Une même technologie peut servir à supprimer des postes ou à alléger des tâches pénibles.\nReste à savoir si nous saurons anticiper ces bouleversements plutôt que de les subir. C’est là, me semble-t-il, que se joue l’essentiel.",
  }),
  writingTask({
    slug: "c1-lettre-ouverte-transports-ruraux",
    level: "C1",
    title: "Lettre ouverte sur les transports ruraux",
    summary: "An open letter to a regional council about rural transport.",
    tags: ["transport", "rural", "open letter"],
    minutes: 50,
    taskFr:
      "La région envisage de supprimer plusieurs lignes de bus desservant des villages, jugées peu rentables. Au nom d’une association d’habitants, rédigez une lettre ouverte au président du conseil régional pour vous y opposer et proposer des alternatives.",
    taskEn:
      "The region plans to cut several bus lines serving villages, considered unprofitable. On behalf of a residents’ association, write an open letter to the president of the regional council opposing the plan and proposing alternatives.",
    words: [220, 320],
    criteria: [
      "Respects the conventions of an open letter",
      "Argues with facts and concrete consequences",
      "Refutes the profitability argument",
      "Proposes credible alternatives",
      "Maintains a firm yet courteous tone",
    ],
    phrases: [
      ["Nous avons appris avec inquiétude…", "We learned with concern…"],
      ["Au-delà de…, c’est… qui est en jeu", "Beyond…, it is… that is at stake"],
      ["Nous ne saurions accepter…", "We cannot accept…"],
      ["Nous vous invitons à…", "We invite you to…"],
    ],
    model:
      "Monsieur le Président,\nNous avons appris avec inquiétude le projet de suppression des lignes 14 et 22, qui relient une dizaine de villages du plateau à la gare de Saint-Martin. Au nom de l’association « Vivre au plateau », nous souhaitons vous faire part de notre opposition.\nCes lignes sont jugées peu rentables, car elles transportent en moyenne une quinzaine de voyageurs par trajet. Mais un service public ne se mesure pas seulement à son taux de remplissage. Pour ces quinze personnes — lycéens, salariés sans voiture, personnes âgées qui se rendent chez le médecin — le bus n’est pas un confort : c’est la seule possibilité de se déplacer. Au-delà de leur mobilité, c’est l’avenir même de nos villages qui est en jeu. Quelle famille acceptera de s’installer dans une commune privée de transport ?\nNous ne saurions accepter que les économies réalisées aujourd’hui se traduisent demain par un isolement accru et un recours forcé à la voiture, en contradiction avec les objectifs climatiques que la région s’est elle-même fixés.\nDes alternatives existent. Le transport à la demande, déjà expérimenté dans des territoires voisins, permettrait d’adapter les trajets aux besoins réels. Une meilleure coordination avec les horaires des trains augmenterait par ailleurs la fréquentation des lignes existantes.\nNous vous invitons à venir rencontrer les habitants concernés avant toute décision définitive.\nVeuillez agréer, Monsieur le Président, l’expression de notre haute considération.\nPour l’association, sa présidente, Hélène Vidal",
  }),
  writingTask({
    slug: "c1-rapport-qualite-vie-campus",
    level: "C1",
    title: "Un rapport sur la vie étudiante",
    summary: "A report with recommendations on student life on campus.",
    tags: ["education", "report", "recommendations"],
    minutes: 50,
    taskFr:
      "Élu(e) au conseil de votre université, vous rédigez un rapport sur les difficultés des étudiants (logement, restauration, santé mentale…). Présentez un état des lieux, analysez les causes et formulez des recommandations hiérarchisées.",
    taskEn:
      "As an elected member of your university council, write a report on students’ difficulties (housing, meals, mental health…). Present the current situation, analyse the causes and make prioritised recommendations.",
    words: [220, 320],
    criteria: [
      "Uses a clear report structure (introduction, findings, recommendations)",
      "Presents findings objectively",
      "Analyses causes rather than listing problems",
      "Formulates prioritised, realistic recommendations",
      "Uses an impersonal, precise register",
    ],
    phrases: [
      ["Le présent rapport a pour objet de…", "The purpose of this report is to…"],
      ["Il ressort de…que…", "It emerges from… that…"],
      ["Ce constat s’explique par…", "This finding is explained by…"],
      ["Il est recommandé de…", "It is recommended to…"],
      ["En priorité, …", "As a priority…"],
    ],
    model:
      "Le présent rapport a pour objet d’établir un état des lieux des conditions de vie étudiante sur le campus et de proposer des mesures d’amélioration.\nIl ressort de l’enquête menée auprès de six cents étudiants que trois difficultés dominent. Près d’un étudiant sur trois déclare avoir déjà sauté un repas pour des raisons financières. Le logement constitue une source d’inquiétude majeure : les résidences universitaires ne couvrent qu’une faible partie des demandes, et les loyers privés ont fortement augmenté. Enfin, une proportion préoccupante d’étudiants évoque un stress persistant, voire un sentiment d’isolement.\nCe constat s’explique en partie par l’augmentation du coût de la vie, mais pas uniquement. L’offre de restauration ferme à 14 heures, alors que de nombreux cours se terminent tard. Le service de santé universitaire, quant à lui, ne dispose que d’un psychologue pour l’ensemble du campus, ce qui entraîne des délais d’attente de plusieurs semaines.\nAu vu de ces éléments, il est recommandé, en priorité, de renforcer l’accompagnement psychologique, en recrutant au moins deux praticiens supplémentaires et en proposant des consultations en ligne. Il conviendrait ensuite d’élargir les horaires de la cafétéria et d’y instaurer un repas à tarif très réduit. À plus long terme, un partenariat avec les bailleurs sociaux de la ville pourrait accroître le nombre de logements accessibles.\nCes mesures, dont certaines ont un coût limité, contribueraient à améliorer durablement la réussite et le bien-être des étudiants.",
  }),
  writingTask({
    slug: "c1-article-lenteur",
    level: "C1",
    title: "Éloge de la lenteur",
    summary: "A magazine article on slowing down in a fast world.",
    tags: ["society", "lifestyle", "article"],
    minutes: 50,
    taskFr:
      "Un magazine culturel vous demande un article sur le thème « Ralentir dans un monde pressé ». Rédigez un texte personnel et argumenté, qui s’appuie sur des exemples concrets et propose une réflexion originale.",
    taskEn:
      "A cultural magazine asks you for an article on the theme “Slowing down in a fast-paced world”. Write a personal, argued text based on concrete examples that offers an original reflection.",
    words: [220, 320],
    criteria: [
      "Has a striking title and an engaging opening",
      "Combines personal experience and general reflection",
      "Develops an original angle",
      "Uses stylistic devices appropriately",
      "Concludes with an open or memorable ending",
    ],
    phrases: [
      ["Il m’a fallu… pour comprendre que…", "It took me… to understand that…"],
      ["Paradoxalement, …", "Paradoxically…"],
      ["Non que…, mais…", "Not that…, but…"],
      ["Peut-être faudrait-il…", "Perhaps we should…"],
    ],
    model:
      "Le temps retrouvé du train régional\nIl m’a fallu une grève pour découvrir la lenteur. Un matin de novembre, le train rapide qui me conduit chaque jour au bureau ayant été supprimé, j’ai dû prendre l’omnibus, celui qui s’arrête dans chaque gare. Une heure et quart au lieu de trente-cinq minutes.\nJ’ai d’abord pesté. Puis, faute de réseau, j’ai rangé mon téléphone et regardé par la fenêtre. J’ai vu des villages dont j’ignorais le nom, un brouillard qui s’accrochait aux saules, une femme qui attendait sur un quai désert avec un bouquet de mimosas. Je suis arrivée en retard, mais étrangement reposée.\nParadoxalement, nous n’avons jamais disposé d’autant d’outils pour gagner du temps, et nous n’avons jamais eu autant le sentiment d’en manquer. Chaque minute économisée est aussitôt réinvestie dans une autre tâche, si bien que l’accélération ne libère rien : elle se nourrit d’elle-même.\nNon que la vitesse soit un mal en soi, mais elle a cessé d’être un moyen pour devenir une norme, que l’on applique indistinctement au travail, aux loisirs et même aux relations. Lire un roman en accéléré, résumer un film en trois minutes : l’efficacité gagne des domaines où elle n’a rien à faire.\nRalentir n’implique pas de renoncer au monde moderne. Cela suppose simplement de choisir, de temps à autre, le chemin le plus long. Depuis ce matin de grève, je prends l’omnibus le vendredi. Peut-être faudrait-il que chacun s’accorde ainsi un petit territoire soustrait à l’urgence.",
  }),
  writingTask({
    slug: "c1-synthese-avis-langues-regionales",
    level: "C1",
    title: "Les langues régionales",
    summary: "An argued opinion on teaching regional languages.",
    tags: ["language", "education", "culture"],
    minutes: 50,
    taskFr:
      "Dans le cadre d’une consultation publique sur l’enseignement des langues régionales à l’école, rédigez une contribution argumentée : faut-il les développer, et à quelles conditions ?",
    taskEn:
      "As part of a public consultation on teaching regional languages in schools, write an argued contribution: should they be developed, and under what conditions?",
    words: [220, 320],
    criteria: [
      "States a clear and nuanced position",
      "Uses cultural, educational and practical arguments",
      "Addresses counter-arguments",
      "Specifies concrete conditions",
      "Uses a formal, precise register",
    ],
    phrases: [
      ["Il importe de rappeler que…", "It is important to recall that…"],
      ["On objecte souvent que…", "It is often objected that…"],
      ["Cet argument ne résiste guère à l’examen", "This argument does not stand up to scrutiny"],
      ["À condition que…", "Provided that…"],
    ],
    model:
      "Les langues régionales occupent une place paradoxale : on célèbre volontiers leur richesse, mais leur transmission ne cesse de reculer. Je souhaite, par cette contribution, défendre leur développement à l’école, à certaines conditions.\nIl importe de rappeler qu’une langue n’est pas seulement un outil de communication. Elle porte une manière de nommer le monde, une toponymie, une littérature orale que la traduction ne restitue qu’imparfaitement. Laisser disparaître le breton, l’occitan ou le basque, c’est appauvrir un patrimoine qui appartient à tous, et non aux seuls habitants des régions concernées.\nOn objecte souvent que ces langues seraient inutiles sur le plan professionnel et qu’il vaudrait mieux consacrer ce temps à l’anglais. Cet argument ne résiste guère à l’examen. Les recherches sur le bilinguisme montrent que l’apprentissage précoce d’une deuxième langue, quelle qu’elle soit, facilite l’acquisition des suivantes. Par ailleurs, de nombreux élèves des filières bilingues obtiennent de bons résultats en français et en mathématiques.\nCe développement ne saurait toutefois se faire n’importe comment. Il suppose d’abord des enseignants formés en nombre suffisant, faute de quoi l’offre restera symbolique. Il exige ensuite que l’enseignement demeure un choix des familles, et non une obligation. Enfin, il serait souhaitable d’associer les écoles à la vie culturelle locale — chorales, théâtre, radio — afin que la langue ne reste pas confinée à la salle de classe.\nÀ condition que ces garanties soient réunies, l’école peut contribuer à faire de ces langues non des reliques, mais des langues vivantes.",
  }),
  writingTask({
    slug: "c1-courriel-mediation-conflit-equipe",
    level: "C1",
    title: "Désamorcer un conflit d’équipe",
    summary: "A diplomatic email to resolve a team conflict.",
    tags: ["work", "diplomacy", "email"],
    minutes: 45,
    taskFr:
      "Vous êtes responsable d’une équipe dans laquelle un conflit oppose deux collègues sur la répartition du travail. Rédigez un courriel adressé aux deux personnes pour apaiser la situation, rappeler les faits sans prendre parti et proposer une méthode pour avancer.",
    taskEn:
      "You manage a team in which two colleagues are in conflict over the division of work. Write an email to both of them to calm the situation, restate the facts without taking sides and propose a way forward.",
    words: [220, 320],
    criteria: [
      "Adopts a neutral, diplomatic tone",
      "Restates the facts objectively",
      "Acknowledges each person’s perspective",
      "Proposes a concrete method and next steps",
      "Masters nuanced, tactful phrasing",
    ],
    phrases: [
      ["Je tenais à revenir sur…", "I wanted to come back to…"],
      ["Je comprends que chacun d’entre vous…", "I understand that each of you…"],
      ["Sans chercher à désigner de responsable, …", "Without trying to assign blame…"],
      ["Je vous propose que nous…", "I suggest that we…"],
    ],
    model:
      "Objet : Organisation du projet Horizon — proposition de réunion\nBonjour Clémence, bonjour Antoine,\nJe tenais à revenir sur la tension apparue lors de la réunion de jeudi au sujet de la répartition des tâches sur le projet Horizon. Je préfère en parler franchement plutôt que de laisser la situation s’installer.\nSi je résume les faits tels que je les comprends, Clémence estime avoir pris en charge une part croissante du travail de rédaction depuis le départ de Julien, sans que cette charge supplémentaire ait été reconnue. Antoine, de son côté, considère que la préparation des données, moins visible, lui a demandé un temps considérable et que son travail a été sous-estimé.\nJe comprends que chacun d’entre vous ait le sentiment de porter davantage que l’autre, et je pense que ces deux perceptions sont en partie fondées. Sans chercher à désigner de responsable, je constate surtout que la réorganisation qui a suivi le départ de Julien n’a jamais été formalisée. C’est donc d’abord à moi qu’il revenait de clarifier les choses, et je le reconnais.\nJe vous propose que nous nous réunissions tous les trois mardi à 10 heures, pendant une heure. Avant cette réunion, je vous demanderais de lister chacun les tâches que vous assurez actuellement et le temps approximatif qu’elles vous prennent. Nous pourrons alors établir ensemble une répartition équilibrée, que je validerai par écrit.\nVos compétences sont toutes deux indispensables à ce projet, et je suis convaincue que nous trouverons une organisation satisfaisante.\nBien cordialement,\nNathalie",
  }),
  writingTask({
    slug: "c1-critique-exposition-numerique",
    level: "C1",
    title: "Critique d’une exposition immersive",
    summary: "A critical review of an immersive digital art show.",
    tags: ["art", "culture", "review"],
    minutes: 45,
    taskFr:
      "Vous avez visité une exposition « immersive » où des œuvres de peintres célèbres sont projetées en très grand format, accompagnées de musique. Rédigez une critique pour un webzine culturel, en évaluant l’expérience et ce qu’elle dit de notre rapport à l’art.",
    taskEn:
      "You visited an “immersive” exhibition where works by famous painters are projected in huge format with music. Write a review for a cultural webzine, assessing the experience and what it says about our relationship with art.",
    words: [220, 320],
    criteria: [
      "Describes the experience vividly and precisely",
      "Gives a balanced, justified judgement",
      "Opens up a broader reflection",
      "Uses specialised and evaluative vocabulary",
      "Has a coherent structure and a strong conclusion",
    ],
    phrases: [
      ["Force est de reconnaître que…", "One has to acknowledge that…"],
      ["On ne peut s’empêcher de…", "One cannot help…"],
      ["Il n’en demeure pas moins que…", "The fact remains that…"],
      ["Au fond, …", "Basically…"],
    ],
    model:
      "Tournesols en grand écran : l’émerveillement et ses limites\nDans un ancien entrepôt plongé dans l’obscurité, les tableaux d’un peintre célèbre glissent sur les murs, le sol et le plafond. Les tournesols s’ouvrent au rythme d’un piano, un ciel étoilé tourbillonne au-dessus des visiteurs assis sur des coussins. Pendant quarante minutes, on est littéralement à l’intérieur des œuvres.\nForce est de reconnaître que le dispositif est techniquement impressionnant. Les enfants, souvent rétifs aux musées, sont captivés, et les adultes eux-mêmes se laissent gagner par une forme d’émerveillement. Si l’expérience donne à certains l’envie d’aller voir les toiles originales, elle aura rempli une mission précieuse.\nIl n’en demeure pas moins que l’on ressort avec une impression étrange. Agrandies des dizaines de fois, animées, découpées en fragments, les œuvres perdent ce qui fait leur singularité : la matière de la peinture, l’épaisseur des coups de pinceau, le format choisi par l’artiste. On ne peut s’empêcher de penser que l’on a moins regardé des tableaux qu’un spectacle inspiré d’eux, où la musique dicte les émotions à ressentir.\nAu fond, ces expositions révèlent une évolution de notre rapport à l’art : nous attendons désormais qu’il nous enveloppe et nous divertisse, plutôt qu’il nous demande un effort d’attention. Ce n’est pas condamnable en soi, à condition de ne pas confondre l’un et l’autre.\nÀ voir, donc, comme un divertissement réussi. Mais pour rencontrer vraiment un peintre, rien ne remplace dix minutes de silence face à une toile de quelques dizaines de centimètres.",
  }),
  writingTask({
    slug: "c1-discours-remise-diplomes",
    level: "C1",
    title: "Un discours de remise de diplômes",
    summary: "A short speech for a graduation ceremony.",
    tags: ["speech", "education"],
    minutes: 45,
    taskFr:
      "Ancien(ne) élève d’une école, vous êtes invité(e) à prononcer un court discours lors de la cérémonie de remise des diplômes. Rédigez ce discours : il doit être personnel, inspirant et éviter les clichés.",
    taskEn:
      "As a former student, you have been invited to give a short speech at a graduation ceremony. Write the speech: it should be personal, inspiring and avoid clichés.",
    words: [220, 320],
    criteria: [
      "Addresses the audience appropriately",
      "Uses a personal anecdote meaningfully",
      "Conveys a clear, non-trivial message",
      "Uses rhetorical devices suited to an oral speech",
      "Has a memorable conclusion",
    ],
    phrases: [
      ["Chers diplômés, …", "Dear graduates…"],
      ["Permettez-moi de vous raconter…", "Allow me to tell you…"],
      ["Ce que j’ignorais alors, c’est que…", "What I didn’t know then was that…"],
      ["Je vous souhaite…", "I wish you…"],
    ],
    model:
      "Madame la Directrice, chers enseignants, chers parents, et surtout, chers diplômés,\nOn attend sans doute de moi que je vous dise de suivre vos rêves et de ne jamais abandonner. Je vais vous décevoir : je voudrais plutôt vous parler de l’art d’abandonner.\nPermettez-moi de vous raconter une histoire. Il y a douze ans, j’étais assise à votre place, convaincue de savoir exactement ce que serait ma vie. Je serais architecte, j’ouvrirais mon agence à trente ans, tout était planifié. Deux ans plus tard, au milieu d’un stage, j’ai compris que je n’aimais pas ce métier. J’ai mis des mois à l’admettre, parce qu’abandonner me semblait synonyme d’échec.\nCe que j’ignorais alors, c’est que renoncer à un projet n’est pas renoncer à soi. C’est même parfois la décision la plus courageuse que l’on puisse prendre. J’ai repris des études de géographie, puis j’ai travaillé pour une association qui aide des villages à faire face aux inondations. Je n’avais jamais imaginé ce chemin ; il est aujourd’hui le mien.\nVous allez entendre beaucoup de conseils. Certains vous diront de persévérer, d’autres de changer. Les deux ont raison, à condition que la décision vous appartienne. Apprenez à distinguer la difficulté qui vous fait grandir de celle qui vous éloigne de vous-mêmes.\nJe vous souhaite donc non pas de réaliser tous vos plans, mais d’avoir la liberté d’en changer. Je vous souhaite des détours, des hésitations et quelques belles surprises.\nFélicitations à toutes et à tous.",
  }),

  // ── C2 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "c2-essai-liberte-securite",
    level: "C2",
    title: "Liberté et sécurité",
    summary: "A philosophical essay on freedom and security.",
    tags: ["philosophy", "society", "essay"],
    minutes: 60,
    taskFr:
      "« Un peuple prêt à sacrifier un peu de liberté pour un peu de sécurité ne mérite ni l’une ni l’autre. » En vous appuyant sur des exemples contemporains, discutez cette affirmation dans un essai rigoureusement construit.",
    taskEn:
      "“A people willing to sacrifice a little freedom for a little security deserves neither.” Drawing on contemporary examples, discuss this statement in a rigorously constructed essay.",
    words: [240, 350],
    criteria: [
      "Analyses the quotation and its implications",
      "Builds a dialectical argument (thesis, antithesis, synthesis)",
      "Uses relevant, well-chosen contemporary examples",
      "Demonstrates conceptual precision and nuance",
      "Shows full mastery of style and register",
    ],
    phrases: [
      ["Cette formule, aussi frappante soit-elle, …", "This phrase, however striking…"],
      ["Encore faut-il s’entendre sur…", "Still, we need to agree on…"],
      ["Il en va de même pour…", "The same applies to…"],
      ["Dès lors que…", "As soon as / Since…"],
      ["C’est à cette condition seulement que…", "Only on this condition…"],
    ],
    model:
      "Cette formule, aussi frappante soit-elle, repose sur une opposition qu’il convient d’interroger. Elle suppose que liberté et sécurité seraient deux grandeurs rivales, de sorte que gagner sur l’une impliquerait nécessairement de perdre sur l’autre. Encore faut-il s’entendre sur ce que l’on désigne par ces deux termes.\nL’affirmation garde, de toute évidence, une part de vérité. L’histoire récente montre combien les mesures d’exception, adoptées sous le coup de la peur, tendent à se pérenniser. Des dispositifs de surveillance présentés comme temporaires survivent longtemps aux menaces qui les justifiaient, et chaque renoncement rend le suivant plus acceptable. Dès lors que la sécurité devient un absolu, aucune limite ne semble plus pouvoir lui être opposée.\nPour autant, il serait naïf de concevoir la liberté comme indépendante de toute protection. Que vaut la liberté d’aller et venir dans une ville où l’on craint pour sa vie ? La sécurité n’est pas seulement l’adversaire de la liberté : elle en est aussi la condition. Il en va de même pour la sécurité sociale, sanitaire ou économique, sans laquelle l’autonomie individuelle demeure largement théorique.\nLe véritable enjeu ne réside donc pas dans un arbitrage quantitatif, mais dans les garanties qui encadrent toute restriction. Une limitation de liberté peut être légitime si elle est proportionnée, limitée dans le temps, soumise au contrôle d’un juge et à un débat public. C’est l’absence de ces garde-fous, bien plus que le compromis lui-même, qui menace une démocratie.\nC’est à cette condition seulement que l’on peut refuser l’alternative fataliste posée par la citation : non pas choisir entre liberté et sécurité, mais exiger que l’une ne puisse jamais servir de prétexte pour abolir l’autre.",
  }),
  writingTask({
    slug: "c2-editorial-langue-claire-administration",
    level: "C2",
    title: "Pour une administration lisible",
    summary: "An editorial calling for plain language in public services.",
    tags: ["language", "society", "editorial"],
    minutes: 55,
    taskFr:
      "Rédigez l’éditorial d’un grand quotidien plaidant pour que les administrations s’expriment dans une langue claire. Votre texte doit convaincre un large public, tout en évitant la caricature.",
    taskEn:
      "Write the editorial for a major daily newspaper arguing that public administrations should communicate in plain language. Your text must convince a broad readership while avoiding caricature.",
    words: [240, 350],
    criteria: [
      "Adopts the conventions and voice of an editorial",
      "Combines concrete examples and principles",
      "Anticipates objections with subtlety",
      "Uses a persuasive yet controlled rhetoric",
      "Displays exceptional precision and stylistic ease",
    ],
    phrases: [
      ["Qui n’a jamais…?", "Who has never…?"],
      ["Il ne s’agit nullement de…", "It is in no way a matter of…"],
      ["On nous rétorquera que…", "Some will retort that…"],
      ["Rien n’est plus…que…", "Nothing is more… than…"],
    ],
    model:
      "Qui n’a jamais relu trois fois un courrier officiel sans parvenir à savoir ce que l’on attendait de lui ? « Vous êtes invité à régulariser votre situation dans les meilleurs délais, sous réserve des dispositions en vigueur » : derrière cette phrase, il y a une échéance, peut-être une pénalité, et un citoyen qui l’ignore.\nL’obscurité administrative n’est pas un simple défaut de style. Elle a des conséquences très concrètes. Chaque année, des aides ne sont pas réclamées par ceux qui y ont droit, faute d’avoir compris qu’elles existaient ou comment les obtenir. Des délais sont manqués, des recours abandonnés. La complexité de la langue redouble ainsi celle des procédures, et elle frappe d’abord les plus fragiles : personnes âgées, non-francophones, ou tout simplement épuisées.\nOn nous rétorquera que le droit exige de la précision et que simplifier reviendrait à appauvrir. C’est une confusion. Il ne s’agit nullement de sacrifier l’exactitude, mais de la rendre accessible : une phrase courte peut être rigoureuse, et rien n’est plus imprécis qu’une formule que personne ne comprend. Plusieurs services publics ont déjà réécrit leurs formulaires avec l’aide de leurs usagers ; les erreurs de remplissage ont diminué, et les appels aux guichets aussi.\nLa clarté n’est pas une faveur concédée aux citoyens. Elle découle d’un principe démocratique élémentaire : nul n’est censé ignorer la loi, encore faut-il qu’elle soit lisible. Une administration qui se fait comprendre n’est pas une administration qui s’abaisse ; c’est une administration qui respecte ceux qu’elle sert.\nIl est temps que la langue claire cesse d’être une initiative isolée pour devenir une obligation.",
  }),
  writingTask({
    slug: "c2-critique-litteraire-roman-memoire",
    level: "C2",
    title: "Critique littéraire",
    summary: "A literary review of a novel about memory and exile.",
    tags: ["literature", "review"],
    minutes: 55,
    taskFr:
      "Rédigez, pour une revue littéraire, la critique d’un roman (réel ou imaginaire) consacré à la mémoire et à l’exil. Votre texte doit analyser l’écriture, la construction et les thèmes, et formuler un jugement argumenté.",
    taskEn:
      "For a literary review, write a critique of a novel (real or imagined) about memory and exile. Your text should analyse the writing, the structure and the themes, and offer a reasoned judgement.",
    words: [240, 350],
    criteria: [
      "Presents the work without unnecessary plot summary",
      "Analyses style and structure with precise vocabulary",
      "Interprets themes with depth",
      "Formulates a nuanced, well-argued judgement",
      "Writes with literary elegance",
    ],
    phrases: [
      ["Le roman s’ouvre sur…", "The novel opens with…"],
      ["L’écriture, d’une sobriété…, …", "The writing, of a… restraint…"],
      ["On touche là à…", "Here we reach…"],
      ["Si l’on peut regretter…, …", "While one might regret…"],
    ],
    model:
      "Le roman s’ouvre sur une liste : celle des objets qu’une femme de soixante-dix ans emporte en quittant, pour la seconde fois de sa vie, le pays où elle est née. Une théière fêlée, un dictionnaire bilingue, une clé qui n’ouvre plus aucune porte. Dès ces premières lignes, le dernier livre de Mira Haddad annonce son projet : dire l’exil non par les grands événements, mais par ce qui en reste dans la main.\nLa construction, fragmentaire, épouse le fonctionnement même de la mémoire. Les chapitres, très brefs, alternent entre trois époques sans transition explicite, et c’est au lecteur de reconstituer les liens, comme la narratrice tente elle-même de recoudre une vie dispersée. Ce parti pris, parfois déroutant, s’avère d’une grande justesse : il nous fait éprouver la discontinuité au lieu de nous la décrire.\nL’écriture, d’une sobriété presque ascétique, refuse le pathos. Aucune scène n’est appuyée ; les drames sont relégués dans les marges, évoqués au détour d’une phrase. On touche là à la véritable force du livre : sa manière de faire de la retenue une forme de dignité, et du silence un langage.\nSi l’on peut regretter quelques longueurs dans la partie centrale, où le procédé de la liste finit par s’user, ces réserves pèsent peu face à la cohérence de l’ensemble. Le dernier chapitre, qui revient à la théière fêlée, transforme rétrospectivement tout ce qui précède.\nAvec ce roman bref et dense, Haddad confirme qu’elle est l’une des voix les plus singulières de sa génération : une écrivaine qui sait que l’on n’habite jamais tout à fait un pays, mais que l’on peut habiter une langue.",
  }),
  writingTask({
    slug: "c2-tribune-sport-argent",
    level: "C2",
    title: "Le sport et l’argent",
    summary: "An op-ed on money in professional sport.",
    tags: ["sport", "economy", "op-ed"],
    minutes: 55,
    taskFr:
      "Les salaires et les transferts records se multiplient dans le sport professionnel. Rédigez une tribune pour un quotidien, dans laquelle vous prenez position sur la place de l’argent dans le sport et ses conséquences.",
    taskEn:
      "Record salaries and transfer fees are multiplying in professional sport. Write an op-ed for a daily newspaper taking a position on the role of money in sport and its consequences.",
    words: [240, 350],
    criteria: [
      "Takes a clear and original position",
      "Supports it with relevant examples and reasoning",
      "Avoids moralising simplifications",
      "Uses a vigorous, controlled style",
      "Ends with a constructive proposal or strong conclusion",
    ],
    phrases: [
      ["Il est de bon ton de…", "It is fashionable to…"],
      ["Le problème n’est pas tant… que…", "The problem is not so much… as…"],
      ["À force de…, on finit par…", "By dint of…, one ends up…"],
      ["Gageons que…", "Let us wager that…"],
    ],
    model:
      "Il est de bon ton, à chaque transfert record, de s’indigner des sommes vertigineuses versées aux vedettes du football. L’indignation est compréhensible ; elle passe pourtant à côté de l’essentiel. Le problème n’est pas tant que certains athlètes gagnent beaucoup d’argent que la manière dont cet argent transforme le sport lui-même.\nCar ces montants ne tombent pas du ciel. Ils proviennent des droits de diffusion, du sponsoring et, de plus en plus, de fonds d’investissement ou d’États qui voient dans un club un instrument d’influence. À force de dépendre de ces ressources, les compétitions finissent par se plier à leurs exigences : calendriers surchargés, matchs disputés à des heures choisies pour les marchés lointains, tournois créés de toutes pièces pour multiplier les recettes.\nLa conséquence la plus grave est sans doute la disparition de l’incertitude, qui fait tout le sel du sport. Lorsque quelques clubs concentrent l’essentiel des richesses, ils attirent les meilleurs joueurs, gagnent davantage et creusent l’écart. Les championnats deviennent prévisibles, et l’exploit du petit poucet, raison d’être de tant de passions, se raréfie.\nPendant ce temps, le sport amateur, qui forme pourtant les champions de demain, peine à financer ses équipements et ses éducateurs.\nPlutôt que de s’en prendre aux salaires, il faudrait s’attaquer aux mécanismes : plafonner les masses salariales, comme le font déjà certaines ligues, redistribuer une part significative des droits télévisés vers les clubs modestes et le sport de base, encadrer strictement la propriété des clubs. Gageons que le public, qui ne se lasse pas des matchs dont l’issue est incertaine, saurait gré à ceux qui oseraient ces réformes.",
  }),
  writingTask({
    slug: "c2-lettre-reponse-polemique",
    level: "C2",
    title: "Répondre à une polémique",
    summary: "A measured reply to a controversial article about your profession.",
    tags: ["work", "debate", "letter"],
    minutes: 55,
    taskFr:
      "Un chroniqueur a publié un texte affirmant que les enseignants « travaillent peu et se plaignent beaucoup ». Enseignant(e) ou proche du monde éducatif, vous lui adressez une réponse publique, ferme mais mesurée, qui démonte ses arguments.",
    taskEn:
      "A columnist published a piece claiming that teachers “work little and complain a lot”. As a teacher or someone close to education, write a public reply, firm but measured, that dismantles his arguments.",
    words: [240, 350],
    criteria: [
      "Addresses the author with controlled courtesy",
      "Identifies and refutes each argument precisely",
      "Uses facts and concrete examples",
      "Masters irony or concession without aggressiveness",
      "Raises the debate beyond the polemic",
    ],
    phrases: [
      ["Vous affirmez que…", "You claim that…"],
      ["Permettez-moi d’en douter", "Allow me to doubt it"],
      ["Ce raisonnement fait l’impasse sur…", "This reasoning overlooks…"],
      ["Plutôt que de…, ne vaudrait-il pas mieux… ?", "Rather than…, wouldn’t it be better to…?"],
    ],
    model:
      "Monsieur,\nVous affirmez, dans votre chronique de mardi, que les enseignants « travaillent peu et se plaignent beaucoup ». Professeure de lettres depuis dix-huit ans, je me permets de vous répondre, non pour me plaindre — je craindrais de confirmer votre thèse — mais pour compléter votre information.\nVotre premier argument repose sur le nombre d’heures de cours, que vous jugez modeste. Ce raisonnement fait l’impasse sur tout ce qui ne se voit pas : la préparation des séances, la correction des copies, les réunions, les échanges avec les familles. Corriger un paquet de trente dissertations demande, à raison de vingt minutes par copie, une dizaine d’heures. Les enquêtes disponibles évaluent d’ailleurs le temps de travail réel des enseignants à plus de quarante heures hebdomadaires.\nVous évoquez ensuite les vacances. Elles sont longues, c’est indéniable, et je n’ai pas l’intention de m’en excuser. Mais une partie en est consacrée à la préparation de l’année suivante, et elles sont la contrepartie d’un rythme que peu de professions accepteraient : enchaîner six heures face à des adolescents exige une attention de chaque instant.\nQuant aux plaintes, permettez-moi de douter qu’elles soient si injustifiées. Lorsque des postes restent vacants faute de candidats, ce n’est sans doute pas parce que le métier serait trop confortable.\nPlutôt que d’opposer les enseignants au reste de la société, ne vaudrait-il pas mieux s’interroger sur ce que nous attendons de l’école, et sur les moyens que nous sommes prêts à lui donner ? Je vous invite volontiers à passer une journée dans ma classe pour en discuter.\nVeuillez agréer, Monsieur, l’expression de mes salutations distinguées.\nCatherine Morel",
  }),
  writingTask({
    slug: "c2-essai-patrimoine-numerique",
    level: "C2",
    title: "Que garder de notre époque ?",
    summary: "An essay on preserving digital heritage.",
    tags: ["culture", "technology", "essay"],
    minutes: 60,
    taskFr:
      "Courriels, photos, sites internet : notre époque produit une quantité inédite de traces, mais sur des supports fragiles. Dans un essai, interrogez-vous sur ce que nous devrions conserver pour les générations futures, et selon quels critères.",
    taskEn:
      "Emails, photos, websites: our era produces an unprecedented quantity of traces, but on fragile media. In an essay, reflect on what we should preserve for future generations, and according to what criteria.",
    words: [240, 350],
    criteria: [
      "Problematises the question with finesse",
      "Explores paradoxes (abundance vs fragility, memory vs privacy)",
      "Proposes and justifies criteria",
      "Uses cultural references or examples judiciously",
      "Writes with fluency, precision and stylistic control",
    ],
    phrases: [
      ["Jamais… n’a…, et pourtant…", "Never has…, and yet…"],
      ["Le paradoxe n’est qu’apparent", "The paradox is only apparent"],
      ["Il y a là un double écueil", "There is a twofold pitfall here"],
      ["Au risque de…", "At the risk of…"],
    ],
    model:
      "Jamais une époque n’a produit autant de traces d’elle-même, et pourtant jamais sa mémoire n’a semblé aussi menacée. Les tablettes d’argile mésopotamiennes ont traversé quatre millénaires ; bien des sites internet n’ont pas survécu dix ans. Ce paradoxe n’est qu’apparent : l’abondance et la fragilité procèdent d’une même dématérialisation, qui rend la production presque gratuite et la conservation incertaine.\nTout conserver serait tentant. Les historiens savent que les documents les plus précieux sont souvent ceux que les contemporains jugeaient insignifiants : un livre de comptes, une lettre ordinaire, une affiche. Qui peut prédire ce qui intéressera les chercheurs de demain ? Mais l’exhaustivité est une illusion technique autant qu’un risque. Une archive totale ne serait pas une mémoire ; ce serait un bruit indéchiffrable. Elle poserait en outre une question redoutable : avons-nous le droit de livrer à la postérité les échanges privés de millions de personnes qui n’y ont jamais consenti ?\nIl y a là un double écueil : oublier par négligence ce qui compte, ou retenir par excès ce qui devrait s’effacer. Pour s’en garder, plusieurs critères peuvent guider le tri. La représentativité, d’abord : préserver des échantillons de la vie ordinaire, et pas seulement les productions des institutions. La documentation, ensuite : une trace n’a de valeur que si l’on sait d’où elle vient. Le consentement, enfin, qui devrait primer pour tout ce qui relève de l’intime.\nAu risque de décevoir, il faudra donc accepter de perdre. Toute mémoire est sélective, et c’est précisément ce qui la distingue d’un simple stockage. La responsabilité de notre époque n’est pas de tout transmettre, mais de choisir en connaissance de cause ce qu’elle laissera derrière elle.",
  }),
  writingTask({
    slug: "c2-synthese-ville-demain",
    level: "C2",
    title: "Une ville vraiment habitable",
    summary: "A reflective essay on what makes a city liveable.",
    tags: ["city", "society", "essay"],
    minutes: 60,
    taskFr:
      "Urbanistes, élus et habitants débattent de « la ville de demain ». Dans un essai personnel et argumenté, proposez votre vision de ce que devrait être une ville véritablement habitable, au-delà des slogans.",
    taskEn:
      "Planners, elected officials and residents debate “the city of tomorrow”. In a personal, argued essay, set out your vision of what a truly liveable city should be, beyond the slogans.",
    words: [240, 350],
    criteria: [
      "Goes beyond clichés with an original angle",
      "Builds a coherent, progressive argument",
      "Grounds the reflection in precise observations",
      "Balances ideals and constraints",
      "Writes with full stylistic command",
    ],
    phrases: [
      ["À entendre…, on croirait que…", "To hear…, one would think that…"],
      ["Or c’est oublier que…", "But that is to forget that…"],
      ["Une ville habitable est d’abord…", "A liveable city is first and foremost…"],
      ["Il ne suffit pas de…, encore faut-il…", "It is not enough to…, one must also…"],
    ],
    model:
      "À entendre les brochures municipales, la ville de demain serait « intelligente », « verte » et « connectée ». Capteurs, applications et toitures végétalisées en dessinent l’horizon. Or c’est oublier qu’une ville n’est pas d’abord un système technique à optimiser, mais un lieu où des gens très différents doivent pouvoir vivre ensemble.\nUne ville habitable est d’abord une ville où l’on peut s’arrêter sans consommer. Il suffit d’observer une place publique un soir d’été pour mesurer ce que valent quelques bancs, une fontaine, de l’ombre : des retraités y discutent, des adolescents s’y retrouvent, des enfants y courent. Ces espaces gratuits, que l’on a parfois supprimés pour des raisons de sécurité ou de rentabilité, sont la condition même d’une vie commune.\nC’est ensuite une ville où l’on peut encore se loger. Il ne suffit pas d’embellir les centres ; encore faut-il que ceux qui y travaillent — infirmières, serveurs, enseignants — puissent y habiter. Une ville verte réservée aux plus aisés ne serait qu’une vitrine, et ceux qu’elle repousse en périphérie y perdraient des heures dans les transports, au détriment du climat comme de leur vie.\nC’est enfin une ville qui accepte une part d’imprévu. Les quartiers les plus vivants sont souvent ceux qui n’ont pas été entièrement planifiés : un atelier devenu café, une friche transformée en jardin par ses voisins. Trop de maîtrise stérilise.\nLa ville de demain ne sera donc pas celle qui aura accumulé le plus de technologies, mais celle qui aura su préserver ce qui ne se mesure pas : la rencontre, la mixité, et la possibilité, pour chacun, d’y trouver sa place.",
  }),
];
