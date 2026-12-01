import type { LearningMaterialSeed } from "@/domain/materials";

import { writingTask } from "./bank-helpers";

/** Writing practice tasks, B1–B2, each with an original model answer. */
export const WRITING_BANK_B: LearningMaterialSeed[] = [
  // ── B1 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "b1-forum-teletravail",
    level: "B1",
    title: "Le télétravail : votre avis",
    summary: "Give your opinion on remote work on a forum.",
    tags: ["work", "opinion", "forum"],
    minutes: 25,
    taskFr:
      "Sur un forum, on demande : « Le télétravail, c’est mieux pour tout le monde ? » Donnez votre opinion en vous appuyant sur votre expérience ou celle de personnes que vous connaissez. Présentez des avantages et des inconvénients.",
    taskEn:
      "A forum asks: “Is remote work better for everyone?” Give your opinion, drawing on your own experience or that of people you know. Present advantages and disadvantages.",
    words: [150, 200],
    criteria: [
      "States a clear opinion",
      "Gives advantages and disadvantages with examples",
      "Organises ideas in paragraphs with connectors",
      "Uses opinion expressions and a varied vocabulary",
    ],
    phrases: [
      ["À mon avis, …", "In my opinion…"],
      ["D’un côté… de l’autre…", "On the one hand… on the other…"],
      ["Par exemple, …", "For example…"],
      ["C’est pourquoi…", "That is why…"],
      ["En conclusion, …", "In conclusion…"],
    ],
    model:
      "Bonjour à tous,\nÀ mon avis, le télétravail n’est pas forcément mieux pour tout le monde : tout dépend de la situation de chacun.\nD’un côté, il présente de vrais avantages. Depuis deux ans, je travaille trois jours par semaine à la maison. Je ne perds plus une heure dans les transports et je peux mieux m’organiser : par exemple, je vais chercher mon fils à l’école à 16 h 30. Je suis aussi plus concentré, car il n’y a pas de collègues qui m’interrompent tout le temps.\nDe l’autre côté, le télétravail peut isoler. Ma sœur, qui vit seule dans un petit studio, a très mal vécu cette période : elle ne voyait plus personne et elle avait du mal à séparer sa vie professionnelle et sa vie personnelle. Et puis, beaucoup de métiers ne peuvent pas se faire à distance.\nC’est pourquoi je pense que la meilleure solution est un équilibre : deux ou trois jours à la maison, et le reste au bureau pour garder le contact avec l’équipe.\nEt vous, qu’en pensez-vous ?\nMarc",
  }),
  writingTask({
    slug: "b1-lettre-reclamation-colis",
    level: "B1",
    title: "Réclamation : un colis abîmé",
    summary: "Write a complaint about a damaged delivery.",
    tags: ["consumer", "formal letter"],
    minutes: 25,
    taskFr:
      "Vous avez commandé un objet sur un site internet. Le colis est arrivé en retard et l’objet était abîmé. Écrivez au service client : racontez ce qui s’est passé, exprimez votre mécontentement et dites ce que vous attendez.",
    taskEn:
      "You ordered an item online. The parcel arrived late and the item was damaged. Write to customer service: explain what happened, express your dissatisfaction and say what you expect.",
    words: [150, 200],
    criteria: [
      "Uses a formal register and layout",
      "Narrates the facts clearly (passé composé / imparfait)",
      "Expresses dissatisfaction politely but firmly",
      "Makes a precise request",
    ],
    phrases: [
      ["Je me permets de vous contacter au sujet de…", "I am contacting you regarding…"],
      ["Or, …", "However…"],
      ["Je suis très déçu(e) de…", "I am very disappointed by…"],
      ["Je vous serais reconnaissant(e) de…", "I would be grateful if you could…"],
      ["Veuillez agréer…", "Yours faithfully…"],
    ],
    model:
      "Madame, Monsieur,\nJe me permets de vous contacter au sujet de ma commande n° 45872, passée sur votre site le 3 mars. Il s’agissait d’une lampe de bureau en verre, que je voulais offrir à mon frère pour son anniversaire.\nVotre site indiquait une livraison en trois jours. Or, le colis n’est arrivé que le 15 mars, soit presque deux semaines plus tard, et sans aucun message pour m’informer du retard. De plus, en l’ouvrant, j’ai découvert que le pied de la lampe était cassé : l’emballage était beaucoup trop léger pour un objet aussi fragile. J’ai pris des photos, que je joins à ce courriel.\nJe suis très déçue, d’autant plus que je n’ai finalement pas pu offrir ce cadeau à temps. En tant que cliente fidèle depuis plusieurs années, je m’attendais à un meilleur service.\nJe vous serais donc reconnaissante de bien vouloir me rembourser intégralement, frais de livraison compris, et de m’indiquer comment vous renvoyer l’objet sans frais.\nDans l’attente de votre réponse, veuillez agréer, Madame, Monsieur, mes salutations distinguées.\nClaire Dumont",
  }),
  writingTask({
    slug: "b1-article-fete-locale",
    level: "B1",
    title: "Raconter une fête locale",
    summary: "Write an article about a local festival for a student magazine.",
    tags: ["culture", "article", "events"],
    minutes: 25,
    taskFr:
      "Le journal de votre école de langue publie des articles sur les fêtes du monde. Présentez une fête de votre pays ou de votre région : quand elle a lieu, comment on la célèbre et ce qu’elle représente pour vous.",
    taskEn:
      "Your language school’s magazine publishes articles about festivals around the world. Present a festival from your country or region: when it takes place, how it is celebrated and what it means to you.",
    words: [150, 200],
    criteria: [
      "Has a title and an engaging opening",
      "Describes traditions precisely",
      "Includes a personal experience or feeling",
      "Uses varied tenses and connectors",
    ],
    phrases: [
      ["Chaque année, …", "Every year…"],
      ["On a l’habitude de…", "People usually…"],
      ["Ce qui me plaît le plus, c’est…", "What I like most is…"],
      ["Pour moi, cette fête représente…", "For me, this festival means…"],
    ],
    model:
      "La nuit des lanternes\nChaque année, à la pleine lune du huitième mois du calendrier lunaire, ma ville natale, au centre du Vietnam, se transforme. C’est la fête de la mi-automne, qu’on appelle aussi la fête des enfants.\nQuelques jours avant, les familles préparent des gâteaux de lune, ronds et très sucrés, remplis de graines de lotus ou de haricots. On les offre aux voisins, aux amis et aux collègues. Le soir de la fête, les enfants défilent dans les rues avec des lanternes en papier en forme d’étoile, de poisson ou de lapin. Il y a aussi des danses du lion, accompagnées de tambours, qui passent devant les maisons pour porter chance.\nQuand j’étais petite, j’attendais ce moment toute l’année. Mon grand-père fabriquait ma lanterne lui-même, et nous mangions les gâteaux sur le toit en regardant la lune.\nPour moi, cette fête représente la famille et le partage. Aujourd’hui, je vis loin de chez moi, mais chaque automne, j’achète un gâteau de lune et j’appelle mes parents.",
  }),
  writingTask({
    slug: "b1-courriel-ami-conseil-orientation",
    level: "B1",
    title: "Conseiller un ami qui hésite",
    summary: "Advise a friend who is unsure about their studies.",
    tags: ["advice", "studies", "email"],
    minutes: 25,
    taskFr:
      "Votre ami(e) vous écrit : il/elle hésite entre continuer ses études à l’université ou commencer à travailler tout de suite. Répondez-lui : montrez que vous comprenez, donnez votre avis et des conseils concrets.",
    taskEn:
      "Your friend writes to you: they can’t decide between continuing at university or starting work straight away. Reply: show you understand, give your opinion and practical advice.",
    words: [150, 200],
    criteria: [
      "Responds to the friend’s situation with empathy",
      "Weighs both options",
      "Gives concrete advice (imperative, conditional)",
      "Uses an informal but correct register",
    ],
    phrases: [
      ["Je comprends que tu…", "I understand that you…"],
      ["À ta place, je…", "If I were you, I would…"],
      ["Tu pourrais…", "You could…"],
      ["N’oublie pas que…", "Don’t forget that…"],
    ],
    model:
      "Salut Jonas,\nMerci pour ton message. Je comprends que tu hésites : c’est une décision importante, et tout le monde autour de toi a un avis différent !\nD’un côté, continuer tes études te permettrait d’avoir un diplôme plus élevé et peut-être un meilleur salaire plus tard. De l’autre, je sais que tu en as assez des cours théoriques et que tu as envie d’être indépendant financièrement. Ce n’est pas un caprice, c’est normal.\nÀ ta place, je ne choisirais pas tout de suite entre les deux. Tu pourrais chercher une formation en alternance : tu travaillerais dans une entreprise trois semaines par mois et tu suivrais des cours le reste du temps. Comme ça, tu gagnerais un salaire tout en continuant à apprendre. Sinon, prends rendez-vous avec le service d’orientation de ta fac : ils connaissent bien les possibilités.\nN’oublie pas qu’aucune décision n’est définitive. Beaucoup de gens reprennent leurs études à trente ans !\nAppelle-moi ce week-end si tu veux en parler.\nBon courage,\nLéa",
  }),
  writingTask({
    slug: "b1-recit-voyage-imprevu",
    level: "B1",
    title: "Un voyage qui ne s’est pas passé comme prévu",
    summary: "Tell the story of a trip with an unexpected event.",
    tags: ["travel", "narrative"],
    minutes: 25,
    taskFr:
      "Pour un blog de voyageurs, racontez un voyage où quelque chose d’imprévu s’est passé : où vous étiez, ce qui est arrivé, comment vous avez réagi et ce que vous en retenez.",
    taskEn:
      "For a travel blog, tell the story of a trip where something unexpected happened: where you were, what happened, how you reacted and what you learned from it.",
    words: [150, 200],
    criteria: [
      "Builds a clear narrative (setting, event, outcome)",
      "Uses the passé composé, imparfait and plus-que-parfait appropriately",
      "Expresses feelings",
      "Ends with a reflection",
    ],
    phrases: [
      ["Tout se passait bien jusqu’au moment où…", "Everything was going well until…"],
      ["Je me suis rendu compte que…", "I realised that…"],
      ["Heureusement, …", "Fortunately…"],
      ["Depuis, …", "Since then…"],
    ],
    model:
      "L’été dernier, je suis partie seule en Écosse pour faire une randonnée de cinq jours dans les Highlands. J’avais tout préparé : la carte, les réservations dans les refuges, la nourriture.\nTout se passait bien jusqu’au troisième jour. Ce matin-là, le brouillard était si épais que je ne voyais plus le chemin. Après deux heures de marche, je me suis rendu compte que je m’étais perdue. Mon téléphone n’avait plus de réseau et il commençait à pleuvoir. J’ai eu vraiment peur.\nJ’ai décidé de ne pas continuer au hasard. Je me suis abritée derrière un rocher et j’ai attendu. Heureusement, une heure plus tard, le brouillard s’est levé et j’ai aperçu une ferme au loin. Le fermier m’a offert un thé chaud et m’a ramenée en voiture jusqu’au village.\nDepuis, je pars toujours avec une boussole et je laisse mon itinéraire à quelqu’un. Ce voyage m’a appris qu’en montagne, savoir s’arrêter est parfois plus important que savoir avancer.",
  }),
  writingTask({
    slug: "b1-proposition-amelioration-quartier",
    level: "B1",
    title: "Améliorer son quartier",
    summary: "Write to the town hall with ideas for your neighbourhood.",
    tags: ["city", "formal letter", "proposals"],
    minutes: 25,
    taskFr:
      "La mairie demande aux habitants des idées pour améliorer la vie dans leur quartier. Écrivez une lettre : décrivez un problème du quartier et proposez deux solutions concrètes en expliquant leurs avantages.",
    taskEn:
      "The town hall is asking residents for ideas to improve life in their neighbourhood. Write a letter: describe a problem in the area and propose two concrete solutions, explaining their benefits.",
    words: [150, 200],
    criteria: [
      "Uses formal letter conventions",
      "Describes the problem precisely",
      "Proposes two realistic solutions",
      "Explains the benefits with cause and consequence connectors",
    ],
    phrases: [
      ["Suite à votre appel à idées, …", "Following your call for ideas…"],
      ["Il serait utile de…", "It would be useful to…"],
      ["Cela permettrait de…", "This would make it possible to…"],
      ["Je reste à votre disposition…", "I remain at your disposal…"],
    ],
    model:
      "Madame la Maire,\nSuite à votre appel à idées, je souhaite vous faire part d’une proposition pour le quartier des Tilleuls, où j’habite depuis huit ans.\nLe principal problème, à mon avis, est le manque de lieux de rencontre. Depuis la fermeture du café de la place, les habitants ne se croisent plus. Les personnes âgées, en particulier, se sentent souvent seules, et les jeunes n’ont nulle part où aller après l’école.\nJe propose d’abord de transformer l’ancien local de la poste, vide depuis deux ans, en salle commune. Des associations pourraient y organiser des ateliers, de l’aide aux devoirs ou des repas partagés. Cela permettrait de créer du lien entre les générations à faible coût.\nEnsuite, il serait utile d’installer des bancs et quelques tables dans le petit square de la rue Victor-Hugo. Aujourd’hui, il n’y a qu’un banc cassé ! Avec un peu de mobilier, les familles et les voisins auraient un endroit agréable pour se retrouver.\nJe reste à votre disposition pour participer à ces projets.\nVeuillez agréer, Madame la Maire, mes salutations respectueuses.\nPaul Renaud",
  }),
  writingTask({
    slug: "b1-critique-film-serie",
    level: "B1",
    title: "Recommander une série ou un film",
    summary: "Write a review recommending (or not) a film or series.",
    tags: ["culture", "review"],
    minutes: 25,
    taskFr:
      "Le site culturel de votre ville publie les critiques de ses lecteurs. Présentez un film ou une série que vous avez vu(e) récemment : l’histoire en quelques mots, ce que vous avez aimé ou non, et à qui vous le/la recommandez.",
    taskEn:
      "Your city’s culture website publishes readers’ reviews. Present a film or series you watched recently: the story in a few words, what you liked or didn’t, and who you would recommend it to.",
    words: [150, 200],
    criteria: [
      "Summarises the story without giving away the ending",
      "Gives justified positive and negative points",
      "Makes a clear recommendation",
      "Uses evaluative vocabulary (captivant, décevant…)",
    ],
    phrases: [
      ["L’histoire se passe…", "The story takes place…"],
      ["J’ai été touché(e) par…", "I was moved by…"],
      ["En revanche, …", "On the other hand…"],
      ["Je le recommande à ceux qui…", "I recommend it to those who…"],
    ],
    model:
      "« Le Phare », une série qui prend son temps\nJ’ai découvert récemment « Le Phare », une série française en six épisodes. L’histoire se passe sur une petite île bretonne : une jeune médecin arrive pour remplacer le docteur du village, mort dans des circonstances mystérieuses. Peu à peu, elle découvre que tous les habitants cachent un secret.\nCe qui m’a le plus plu, ce sont les paysages : la mer, le vent, les falaises sont presque des personnages. Les acteurs sont aussi excellents, en particulier l’actrice principale, très juste dans son rôle de femme seule face à une communauté fermée. J’ai été touchée par les relations entre les habitants, plus complexes qu’on ne le pense au début.\nEn revanche, le rythme est parfois trop lent : le troisième épisode, notamment, n’apporte presque rien à l’intrigue. Et la fin m’a un peu déçue, car elle laisse trop de questions sans réponse.\nJe recommande cette série à ceux qui aiment les ambiances mystérieuses et les histoires de personnages, mais pas à ceux qui cherchent de l’action.",
  }),
  writingTask({
    slug: "b1-candidature-benevole",
    level: "B1",
    title: "Proposer sa candidature comme bénévole",
    summary: "Apply to volunteer at a festival.",
    tags: ["volunteering", "application", "email"],
    minutes: 25,
    taskFr:
      "Un festival de musique cherche des bénévoles. Écrivez un courriel pour proposer votre candidature : présentez-vous, expliquez vos motivations, décrivez vos qualités et vos disponibilités.",
    taskEn:
      "A music festival is looking for volunteers. Write an email applying: introduce yourself, explain your motivation, describe your qualities and your availability.",
    words: [150, 200],
    criteria: [
      "Presents relevant experience",
      "Explains motivation convincingly",
      "Gives qualities with examples",
      "Uses a polite, semi-formal register",
    ],
    phrases: [
      ["J’ai lu avec intérêt votre annonce…", "I read your advert with interest…"],
      ["Je souhaiterais…", "I would like…"],
      ["J’ai déjà eu l’occasion de…", "I have already had the chance to…"],
      ["Je suis disponible du … au …", "I am available from … to …"],
    ],
    model:
      "Bonjour,\nJ’ai lu avec intérêt votre annonce sur le site du festival « Sons d’été » et je souhaiterais vous proposer ma candidature comme bénévole.\nJe m’appelle Diego, j’ai vingt-quatre ans et je suis étudiant en gestion à Montpellier. Je joue de la guitare depuis l’âge de dix ans et je vais à votre festival chaque année : participer à son organisation serait pour moi une belle façon de découvrir les coulisses d’un événement que j’aime beaucoup.\nJ’ai déjà eu l’occasion de faire du bénévolat l’an dernier, pendant une course solidaire : j’étais responsable de l’accueil des coureurs et de la distribution des dossards. J’ai appris à garder mon calme quand il y a beaucoup de monde et à travailler en équipe. Je parle espagnol, français et anglais, ce qui pourrait être utile pour accueillir le public étranger.\nJe suis disponible du 10 au 20 juillet, de jour comme de nuit.\nJe vous remercie de l’attention que vous porterez à ma candidature.\nCordialement,\nDiego Martín",
  }),

  // ── B2 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "b2-essai-reseaux-sociaux-information",
    level: "B2",
    title: "Les réseaux sociaux et l’information",
    summary: "An argued essay on getting news from social media.",
    tags: ["media", "essay", "argument"],
    minutes: 40,
    taskFr:
      "Le magazine de votre université publie un dossier : « S’informer uniquement par les réseaux sociaux, est-ce un danger ? » Rédigez un article argumenté dans lequel vous exposez votre point de vue, avec des arguments et des exemples précis.",
    taskEn:
      "Your university magazine is running a feature: “Is getting all your news from social media dangerous?” Write an argued article setting out your point of view with arguments and precise examples.",
    words: [220, 300],
    criteria: [
      "Introduces the issue and states a thesis",
      "Develops structured arguments with examples",
      "Considers and answers an opposing view",
      "Uses a rich, precise vocabulary and complex sentences",
      "Ends with a clear conclusion",
    ],
    phrases: [
      ["Il est indéniable que…", "It is undeniable that…"],
      ["Certes…, mais…", "Admittedly…, but…"],
      ["Cela s’explique par…", "This can be explained by…"],
      ["Force est de constater que…", "One has to admit that…"],
      ["En définitive, …", "Ultimately…"],
    ],
    model:
      "S’informer en faisant défiler son fil d’actualité : une habitude risquée\nAujourd’hui, une grande partie des jeunes s’informe d’abord, voire uniquement, sur les réseaux sociaux. Cette pratique est-elle dangereuse ? Je pense qu’elle l’est, non pas parce que les réseaux seraient mauvais en eux-mêmes, mais parce qu’ils ne sont pas conçus pour informer.\nTout d’abord, les algorithmes nous montrent en priorité ce qui nous fait réagir. Une vidéo indignée ou un titre exagéré circulera beaucoup plus vite qu’une analyse nuancée. Force est de constater que, lors de chaque crise, de fausses informations se propagent en quelques heures, bien avant d’être corrigées.\nEnsuite, les réseaux nous enferment dans une bulle. Comme ils nous proposent des contenus proches de ce que nous aimons déjà, nous finissons par ne lire que des opinions qui confirment les nôtres. Cela s’explique par une logique commerciale : il s’agit de nous garder connectés le plus longtemps possible.\nCertes, on peut objecter que les réseaux ont aussi permis de donner la parole à des témoins directs, par exemple lors de manifestations ou de catastrophes, là où les médias traditionnels étaient absents. C’est vrai, mais ces témoignages ont justement besoin d’être vérifiés et mis en contexte par des journalistes.\nEn définitive, le danger ne vient pas de l’usage des réseaux, mais de leur usage exclusif. Les suivre peut être utile, à condition de recouper l’information avec des sources fiables et de garder un esprit critique.",
  }),
  writingTask({
    slug: "b2-lettre-directeur-horaires",
    level: "B2",
    title: "Défendre une demande au travail",
    summary: "Write a formal letter asking your manager for flexible hours.",
    tags: ["work", "formal letter", "argument"],
    minutes: 40,
    taskFr:
      "Vous souhaitez obtenir des horaires de travail plus flexibles. Écrivez une lettre à votre directeur(trice) : présentez votre demande, justifiez-la avec des arguments solides et proposez une organisation concrète qui ne nuise pas à votre équipe.",
    taskEn:
      "You would like more flexible working hours. Write a letter to your manager: present your request, justify it with solid arguments and propose a concrete arrangement that won’t harm your team.",
    words: [220, 300],
    criteria: [
      "Uses formal register and letter conventions",
      "Presents a clear, reasoned request",
      "Anticipates objections",
      "Proposes a concrete, realistic arrangement",
      "Uses the conditional and nuanced connectors",
    ],
    phrases: [
      ["Je me permets de solliciter…", "I am writing to request…"],
      ["Compte tenu de…", "Given…"],
      ["Je suis conscient(e) que…", "I am aware that…"],
      ["Afin de garantir…", "In order to guarantee…"],
      ["Je me tiens à votre disposition pour en discuter", "I am available to discuss it"],
    ],
    model:
      "Madame la Directrice,\nJe me permets de solliciter, par la présente, un aménagement de mes horaires de travail.\nComme vous le savez, je travaille au service comptabilité depuis cinq ans. Depuis mon déménagement en septembre, mon trajet est passé de vingt minutes à plus d’une heure, en raison de la fréquence réduite des trains aux heures de pointe. Compte tenu de cette situation, je souhaiterais pouvoir commencer à 7 h 30 au lieu de 9 h, et terminer à 16 h 30 au lieu de 18 h.\nJe suis consciente que cette demande peut soulever des questions d’organisation, notamment pour les réunions de fin de journée et les appels des clients. C’est pourquoi je propose de rester joignable jusqu’à 17 h 30 deux jours par semaine, le mardi et le jeudi, qui sont les jours où la plupart des réunions ont lieu. Par ailleurs, ma présence tôt le matin permettrait de traiter les factures avant l’arrivée de l’équipe, ce qui réduirait les retards que nous avons parfois constatés en fin de mois.\nAfin de garantir que cet aménagement ne pénalise pas mes collègues, je suggère une période d’essai de trois mois, à l’issue de laquelle nous pourrions faire un bilan ensemble.\nJe me tiens à votre disposition pour en discuter et vous remercie par avance de l’attention que vous porterez à ma demande.\nVeuillez agréer, Madame la Directrice, l’expression de mes salutations distinguées.\nÉlise Fournier",
  }),
  writingTask({
    slug: "b2-article-tourisme-responsable",
    level: "B2",
    title: "Voyager autrement",
    summary: "An article for a travel magazine on responsible tourism.",
    tags: ["travel", "environment", "article"],
    minutes: 40,
    taskFr:
      "Un magazine de voyage lance un concours d’articles sur le thème « Voyager de manière responsable, est-ce possible ? ». Rédigez un article qui présente des pratiques concrètes, leurs limites, et votre position personnelle.",
    taskEn:
      "A travel magazine is holding an article competition on the theme “Is it possible to travel responsibly?”. Write an article presenting concrete practices, their limits and your personal position.",
    words: [220, 300],
    criteria: [
      "Has an engaging title and introduction",
      "Presents concrete practices with examples",
      "Discusses limits and contradictions",
      "Expresses a nuanced personal position",
      "Uses a varied, precise vocabulary",
    ],
    phrases: [
      ["On aurait tort de croire que…", "It would be wrong to think that…"],
      ["Encore faut-il…", "Still, one must…"],
      ["À cet égard, …", "In this respect…"],
      ["Il ne s’agit pas de… mais de…", "It is not about… but about…"],
    ],
    model:
      "Voyager moins loin, voyager mieux ?\nLe mot « responsable » est désormais partout dans les brochures de voyage. Mais peut-on vraiment parcourir le monde sans l’abîmer ? Je crois que oui, en partie, à condition d’accepter de changer certaines habitudes.\nLa première question est celle du transport, qui représente l’essentiel de l’impact d’un voyage. Prendre le train plutôt que l’avion pour un trajet européen, c’est diviser ses émissions de manière spectaculaire. J’ai ainsi rejoint Vienne depuis Paris en train de nuit : le trajet fait partie du voyage, au lieu d’être un simple moment perdu.\nSur place, d’autres choix comptent : loger chez l’habitant ou dans de petits hôtels locaux, manger dans des restaurants tenus par des familles, respecter les règles des sites naturels. À cet égard, l’argent dépensé reste dans l’économie locale plutôt que de partir vers de grands groupes internationaux.\nOn aurait tort, cependant, de croire que ces gestes suffisent. Un séjour « écologique » à l’autre bout du monde reste un voyage en avion. De plus, le tourisme durable est souvent plus cher et plus long à organiser, ce qui le réserve à ceux qui ont du temps et des moyens.\nIl ne s’agit donc pas de renoncer à voyager, mais de voyager moins souvent, plus longtemps et plus près. Redécouvrir sa propre région peut d’ailleurs réserver bien des surprises : encore faut-il prendre le temps de la regarder avec des yeux de voyageur.",
  }),
  writingTask({
    slug: "b2-contribution-debat-ecole-numerique",
    level: "B2",
    title: "Les téléphones à l’école",
    summary: "Contribute to a debate on banning phones in schools.",
    tags: ["education", "technology", "debate"],
    minutes: 40,
    taskFr:
      "Le conseil d’établissement d’un lycée envisage d’interdire totalement les téléphones portables, y compris pendant les pauses. Parent d’élève ou ancien élève, vous écrivez une contribution au débat pour donner votre position argumentée.",
    taskEn:
      "A secondary school board is considering banning mobile phones completely, including during breaks. As a parent or former pupil, write a contribution to the debate giving your reasoned position.",
    words: [220, 300],
    criteria: [
      "States who is writing and why",
      "Presents a clear position",
      "Supports it with developed arguments and examples",
      "Acknowledges the other side",
      "Proposes a constructive alternative or conclusion",
    ],
    phrases: [
      ["En tant que…", "As a…"],
      ["Je comprends les inquiétudes de…, toutefois…", "I understand the concerns of…, however…"],
      ["Il me semble préférable de…", "It seems preferable to me to…"],
      ["Non seulement…, mais aussi…", "Not only…, but also…"],
    ],
    model:
      "Madame la Proviseure, Mesdames et Messieurs les membres du conseil,\nEn tant que mère de deux lycéens, je souhaite apporter ma contribution au débat sur l’interdiction totale des téléphones portables.\nJe comprends les inquiétudes de l’équipe éducative. Les téléphones détournent l’attention pendant les cours, favorisent parfois le harcèlement et réduisent les échanges directs entre élèves. Mon fils m’a lui-même raconté que, pendant les pauses, beaucoup de ses camarades restent assis côte à côte, chacun les yeux rivés sur son écran.\nToutefois, une interdiction totale me semble excessive. Non seulement elle sera difficile à faire respecter, mais elle risque aussi de priver les élèves d’une occasion d’apprendre à maîtriser ces outils. Or c’est précisément le rôle de l’école que de former des citoyens capables d’un usage raisonné du numérique. Par ailleurs, de nombreuses familles ont besoin de pouvoir joindre leurs enfants en fin de journée, notamment lorsque les transports sont perturbés.\nIl me semble donc préférable d’adopter une règle plus nuancée : téléphones éteints et rangés pendant les cours, comme c’est déjà le cas, mais autorisés dans un espace défini pendant la pause de midi. En parallèle, des ateliers sur l’usage des réseaux sociaux, animés par des professionnels, pourraient être proposés dès la seconde. Une telle règle, élaborée avec les élèves eux-mêmes, aurait bien plus de chances d’être respectée qu’une interdiction imposée.\nJe vous remercie de l’attention que vous porterez à cette contribution.\nNadia Benali",
  }),
  writingTask({
    slug: "b2-compte-rendu-conference",
    level: "B2",
    title: "Le compte rendu d’une conférence",
    summary: "Write a report on a talk for your company newsletter.",
    tags: ["work", "report"],
    minutes: 40,
    taskFr:
      "Vous avez assisté à une conférence sur le bien-être au travail. Rédigez un compte rendu pour la lettre d’information de votre entreprise : présentez les idées principales, donnez votre appréciation et proposez ce que l’entreprise pourrait en retenir.",
    taskEn:
      "You attended a talk on well-being at work. Write a report for your company newsletter: present the main ideas, give your assessment and suggest what the company could take from it.",
    words: [220, 300],
    criteria: [
      "Presents the event (who, when, topic)",
      "Summarises the key ideas faithfully and concisely",
      "Gives a justified personal assessment",
      "Makes practical suggestions",
      "Uses reporting verbs (souligner, affirmer, rappeler)",
    ],
    phrases: [
      ["La conférence, animée par…, portait sur…", "The talk, given by…, focused on…"],
      ["L’intervenante a souligné que…", "The speaker stressed that…"],
      ["Selon elle, …", "According to her…"],
      ["Il pourrait être intéressant de…", "It could be worthwhile to…"],
    ],
    model:
      "Bien-être au travail : ce que nous pouvons en retenir\nLe 12 mai dernier, j’ai assisté à la conférence « Travailler mieux, pas plus », organisée par la chambre de commerce et animée par Sophie Laurent, psychologue du travail.\nL’intervenante a d’abord rappelé que le bien-être au travail ne se résume pas aux équipements de détente. Selon elle, les baby-foot et les corbeilles de fruits ont peu d’effet si les causes profondes du stress ne sont pas traitées. Elle a ensuite souligné trois facteurs essentiels : la clarté des objectifs, l’autonomie laissée aux salariés et la reconnaissance du travail accompli. Enfin, elle a insisté sur le droit à la déconnexion, en citant plusieurs entreprises qui ont réduit l’absentéisme en limitant les courriels envoyés le soir.\nJ’ai trouvé cette intervention particulièrement convaincante, car elle s’appuyait sur des exemples concrets plutôt que sur des slogans. J’aurais cependant aimé qu’elle aborde davantage la situation des petites structures comme la nôtre, qui n’ont pas de service des ressources humaines dédié.\nPour notre entreprise, il pourrait être intéressant de commencer par des mesures simples : organiser un court point mensuel entre chaque responsable et son équipe pour clarifier les priorités, et convenir collectivement d’une règle sur les messages en dehors des heures de travail. Ces changements ne coûtent presque rien, mais ils pourraient améliorer sensiblement notre quotidien et la qualité de notre travail commun.",
  }),
  writingTask({
    slug: "b2-lettre-lecteur-culture-gratuite",
    level: "B2",
    title: "La culture doit-elle être gratuite ?",
    summary: "A reader’s letter on free access to museums.",
    tags: ["culture", "opinion", "letter"],
    minutes: 40,
    taskFr:
      "Un journal a publié un article affirmant que l’entrée des musées devrait être payante pour tous afin de financer leur entretien. Vous écrivez au courrier des lecteurs pour réagir et défendre votre point de vue.",
    taskEn:
      "A newspaper published an article arguing that museum entry should be paid for by everyone to fund their upkeep. Write to the letters page to respond and defend your point of view.",
    words: [220, 300],
    criteria: [
      "Refers clearly to the article",
      "Takes and maintains a position",
      "Refutes the opposing arguments",
      "Uses persuasive structures (concession, opposition)",
      "Concludes with a proposal or a strong statement",
    ],
    phrases: [
      ["J’ai lu avec étonnement…", "I was surprised to read…"],
      [
        "S’il est vrai que…, il n’en reste pas moins que…",
        "While it is true that…, the fact remains that…",
      ],
      ["Contrairement à ce qu’affirme…", "Contrary to what … claims…"],
      ["Pourquoi ne pas… ?", "Why not…?"],
    ],
    model:
      "J’ai lu avec étonnement l’article publié la semaine dernière, selon lequel l’entrée des musées devrait devenir payante pour tous. Permettez-moi d’exprimer mon désaccord.\nS’il est vrai que l’entretien des collections coûte cher, il n’en reste pas moins que les musées ne sont pas des entreprises comme les autres. Ils conservent un patrimoine commun, financé en grande partie par nos impôts. Faire payer les jeunes ou les personnes aux revenus modestes, c’est leur interdire l’accès à ce qui leur appartient déjà.\nContrairement à ce qu’affirme l’auteur, la gratuité ne dévalorise pas la culture. Lorsque certains musées sont devenus gratuits le premier dimanche du mois, leur fréquentation a fortement augmenté, et surtout, elle s’est diversifiée : des familles qui n’y allaient jamais ont franchi la porte. Je l’ai moi-même constaté au musée des Beaux-Arts de ma ville, où j’ai vu des enfants découvrir la peinture avec un enthousiasme réel.\nPar ailleurs, l’argument financier mérite d’être nuancé. Les recettes de billetterie ne représentent souvent qu’une part limitée du budget d’un musée ; elles ne suffiraient pas à financer les grands travaux.\nPourquoi ne pas maintenir la gratuité pour les moins de vingt-six ans, les demandeurs d’emploi et les habitants de la région, tout en proposant aux visiteurs qui le peuvent une contribution libre ? La culture n’est pas un luxe : c’est une condition de la citoyenneté.\nThomas Garnier, Lyon",
  }),
  writingTask({
    slug: "b2-synthese-alimentation-locale",
    level: "B2",
    title: "Manger local : une solution ?",
    summary: "An argued text on eating locally produced food.",
    tags: ["food", "environment", "essay"],
    minutes: 40,
    taskFr:
      "Pour un débat organisé par une association de consommateurs, rédigez un texte argumenté sur la question : « Manger local, est-ce la meilleure façon de protéger l’environnement ? »",
    taskEn:
      "For a debate organised by a consumer association, write an argued text on the question: “Is eating local the best way to protect the environment?”",
    words: [220, 300],
    criteria: [
      "Introduces and frames the question",
      "Presents the benefits of eating local with examples",
      "Shows the limits of the idea with nuance",
      "Reaches a reasoned conclusion",
      "Uses varied logical connectors",
    ],
    phrases: [
      ["On pense souvent que…", "People often think that…"],
      ["Or, …", "However… / Yet…"],
      ["Il convient de nuancer…", "One should qualify…"],
      ["Autrement dit, …", "In other words…"],
      ["Somme toute, …", "All things considered…"],
    ],
    model:
      "On pense souvent que manger local est le geste écologique par excellence. Moins de kilomètres parcourus, donc moins de pollution : le raisonnement paraît évident. Il convient pourtant de le nuancer.\nManger local présente des avantages indéniables. Acheter ses légumes au producteur du village voisin permet de soutenir l’agriculture de sa région et de maintenir des emplois. Les produits sont souvent cueillis à maturité, donc plus savoureux. Enfin, la vente directe recrée un lien entre ceux qui produisent et ceux qui consomment, ce qui rend chacun plus attentif à la manière dont la nourriture est cultivée.\nOr, sur le plan strictement environnemental, la distance n’est pas le facteur principal. Le transport ne représente en général qu’une faible part de l’impact d’un aliment ; ce qui compte surtout, c’est la façon dont il est produit. Une tomate locale cultivée en hiver dans une serre chauffée peut ainsi émettre davantage qu’une tomate importée d’une région où elle pousse en plein air. Autrement dit, manger local hors saison n’a pas beaucoup de sens.\nDe plus, le type d’aliment compte davantage que son origine : réduire sa consommation de viande a un effet bien plus important que de remplacer un produit importé par un produit local.\nSomme toute, manger local est une bonne pratique, mais ce n’est pas la meilleure à elle seule. Pour protéger réellement l’environnement, il faut l’associer à deux autres principes : manger de saison et privilégier les aliments d’origine végétale.",
  }),
];
