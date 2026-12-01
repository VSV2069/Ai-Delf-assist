import type { LearningMaterialSeed } from "@/domain/materials";

import { writingTask } from "./bank-helpers";

/** Writing practice tasks, A1–A2, each with an original model answer. */
export const WRITING_BANK_A: LearningMaterialSeed[] = [
  // ── A1 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "a1-se-presenter-correspondant",
    level: "A1",
    title: "Se présenter à un correspondant",
    summary: "Introduce yourself to a new French pen pal.",
    tags: ["introductions", "messages"],
    minutes: 10,
    taskFr:
      "Vous avez un nouveau correspondant français. Écrivez-lui un message pour vous présenter : votre nom, votre âge, votre ville, votre travail ou vos études et ce que vous aimez.",
    taskEn:
      "You have a new French pen pal. Write a message introducing yourself: your name, age, city, job or studies, and what you like.",
    words: [30, 60],
    criteria: [
      "Gives name, age and city",
      "Mentions work or studies",
      "Says what they like",
      "Uses the present tense correctly (être, avoir, aimer)",
    ],
    phrases: [
      ["Je m’appelle…", "My name is…"],
      ["J’ai … ans", "I am … years old"],
      ["J’habite à…", "I live in…"],
      ["J’aime + infinitif", "I like (doing)…"],
    ],
    model:
      "Bonjour Paul !\nJe m’appelle Ana, j’ai vingt-deux ans et j’habite à Valence, en Espagne. Je suis étudiante en biologie. J’aime beaucoup la musique, le cinéma et la plage. Le week-end, je joue au volley avec mes amis. Et toi, qu’est-ce que tu aimes ?\nÀ bientôt,\nAna",
  }),
  writingTask({
    slug: "a1-carte-postale-vacances",
    level: "A1",
    title: "Une carte postale de vacances",
    summary: "Write a postcard from your holiday.",
    tags: ["holidays"],
    minutes: 10,
    taskFr:
      "Vous êtes en vacances. Écrivez une carte postale à un ami : dites où vous êtes, avec qui, quel temps il fait et ce que vous faites.",
    taskEn:
      "You are on holiday. Write a postcard to a friend: say where you are, who with, what the weather is like and what you are doing.",
    words: [30, 60],
    criteria: [
      "Says where and with whom",
      "Describes the weather",
      "Lists activities",
      "Opens and closes the card appropriately",
    ],
    phrases: [
      ["Je suis à…", "I am in…"],
      ["Il fait beau / chaud", "The weather is nice / hot"],
      ["Le matin, je…", "In the morning, I…"],
      ["Grosses bises", "Lots of love"],
    ],
    model:
      "Chère Emma,\nJe suis à Biarritz avec ma sœur. Il fait très beau et chaud ! L’hôtel est près de la plage. Le matin, nous nageons et l’après-midi, nous visitons la ville. Le soir, nous mangeons du poisson au restaurant. C’est super !\nGrosses bises,\nLéa",
  }),
  writingTask({
    slug: "a1-liste-courses-colocataire",
    level: "A1",
    title: "Un mot pour un colocataire",
    summary: "Leave a note asking your flatmate to do some shopping.",
    tags: ["shopping", "messages"],
    minutes: 8,
    taskFr:
      "Vous partez travailler. Laissez un mot à votre colocataire : demandez-lui d’acheter quelques produits au supermarché et dites à quelle heure vous rentrez.",
    taskEn:
      "You are leaving for work. Leave a note for your flatmate: ask them to buy a few things at the supermarket and say what time you will be back.",
    words: [25, 50],
    criteria: [
      "Asks politely",
      "Lists at least three items with quantities",
      "Gives a return time",
    ],
    phrases: [
      ["Tu peux acheter… ?", "Can you buy…?"],
      ["un kilo de / une bouteille de", "a kilo of / a bottle of"],
      ["Je rentre à…", "I’ll be back at…"],
      ["Merci beaucoup !", "Thanks a lot!"],
    ],
    model:
      "Salut Tom,\nTu peux aller au supermarché, s’il te plaît ? Il faut acheter un litre de lait, six œufs, un kilo de pommes et du pain. L’argent est sur la table. Je rentre à 19 heures. Ce soir, je fais une omelette !\nMerci beaucoup,\nSara",
  }),
  writingTask({
    slug: "a1-formulaire-club-sport",
    level: "A1",
    title: "S’inscrire à un club de sport",
    summary: "Write a short message to join a sports club.",
    tags: ["sport", "forms"],
    minutes: 10,
    taskFr:
      "Vous voulez vous inscrire dans un club de sport. Écrivez un courriel au club : présentez-vous, dites quel sport vous voulez faire, quels jours vous êtes libre, et posez une question sur le prix.",
    taskEn:
      "You want to join a sports club. Write an email to the club: introduce yourself, say which sport you want to do and which days you are free, and ask about the price.",
    words: [30, 60],
    criteria: [
      "Introduces themselves",
      "Names the sport and available days",
      "Asks a question about the price",
      "Uses a polite greeting and closing",
    ],
    phrases: [
      ["Je voudrais faire…", "I would like to do…"],
      ["Je suis libre le…", "I’m free on…"],
      ["Combien coûte… ?", "How much does … cost?"],
      ["Cordialement", "Kind regards"],
    ],
    model:
      "Bonjour,\nJe m’appelle Karim Haddad, j’ai trente ans et j’habite près du club. Je voudrais faire de la natation. Je suis libre le mardi et le jeudi soir, après 18 heures. Combien coûte l’inscription pour un an ? Merci beaucoup.\nCordialement,\nKarim Haddad",
  }),
  writingTask({
    slug: "a1-decrire-sa-maison",
    level: "A1",
    title: "Décrire son logement",
    summary: "Describe your home to a friend.",
    tags: ["housing", "description"],
    minutes: 10,
    taskFr:
      "Vous avez un nouvel appartement. Écrivez un message à un ami pour le décrire : combien de pièces, comment elles sont, et ce que vous aimez dans votre quartier.",
    taskEn:
      "You have a new flat. Write a message to a friend describing it: how many rooms, what they are like, and what you like about your neighbourhood.",
    words: [30, 60],
    criteria: [
      "Names the rooms",
      "Uses simple adjectives with correct agreement",
      "Says something about the neighbourhood",
    ],
    phrases: [
      ["Il y a…", "There is / there are…"],
      ["grand(e) / petit(e)", "big / small"],
      ["à côté de", "next to"],
      ["J’adore…", "I love…"],
    ],
    model:
      "Salut Marco !\nMon nouvel appartement est super ! Il y a trois pièces : un salon, une chambre et une petite cuisine. Le salon est grand et clair. La salle de bains est moderne. Dans le quartier, il y a un parc et une boulangerie à côté de chez moi. J’adore !\nViens me voir !\nJulie",
  }),
  writingTask({
    slug: "a1-message-excuse-absence",
    level: "A1",
    title: "Excuser son absence",
    summary: "Tell your teacher you can’t come to class.",
    tags: ["school", "messages"],
    minutes: 8,
    taskFr:
      "Vous êtes malade et vous ne pouvez pas aller au cours de français demain. Écrivez un message à votre professeur : expliquez pourquoi et demandez les devoirs.",
    taskEn:
      "You are ill and cannot go to French class tomorrow. Write a message to your teacher: explain why and ask for the homework.",
    words: [25, 50],
    criteria: [
      "Says they will be absent and when",
      "Gives the reason",
      "Asks for the homework politely",
    ],
    phrases: [
      ["Je ne peux pas venir…", "I can’t come…"],
      ["Je suis malade", "I am ill"],
      ["Pouvez-vous m’envoyer… ?", "Could you send me…?"],
      ["Bonne journée", "Have a good day"],
    ],
    model:
      "Bonjour Madame Leroy,\nJe ne peux pas venir au cours de français demain, mercredi. Je suis malade : j’ai de la fièvre et mal à la tête. Pouvez-vous m’envoyer les devoirs par courriel, s’il vous plaît ? Merci beaucoup.\nBonne journée,\nYuki",
  }),
  writingTask({
    slug: "a1-ma-journee-typique",
    level: "A1",
    title: "Ma journée typique",
    summary: "Describe your usual day.",
    tags: ["daily life"],
    minutes: 10,
    taskFr:
      "Pour le blog de votre école de langue, décrivez une journée normale pour vous : à quelle heure vous vous levez, ce que vous faites le matin, l’après-midi et le soir.",
    taskEn:
      "For your language school’s blog, describe a normal day for you: what time you get up and what you do in the morning, afternoon and evening.",
    words: [30, 60],
    criteria: [
      "Gives times",
      "Covers morning, afternoon and evening",
      "Uses reflexive verbs (se lever, se coucher)",
      "Links ideas with ensuite, puis, après",
    ],
    phrases: [
      ["Je me lève à…", "I get up at…"],
      ["Ensuite / Puis", "Then"],
      ["L’après-midi", "In the afternoon"],
      ["Je me couche vers…", "I go to bed around…"],
    ],
    model:
      "Je me lève à sept heures. Je prends une douche et je bois un café. Ensuite, je prends le bus pour aller au travail. Je travaille dans un bureau jusqu’à dix-sept heures. Après, je vais à la salle de sport. Le soir, je cuisine et je regarde une série. Je me couche vers vingt-trois heures.",
  }),
  writingTask({
    slug: "a1-invitation-diner",
    level: "A1",
    title: "Inviter à dîner",
    summary: "Invite a neighbour for dinner.",
    tags: ["invitations"],
    minutes: 8,
    taskFr:
      "Vous invitez votre voisin à dîner chez vous. Écrivez-lui un petit mot : le jour, l’heure, ce que vous allez manger, et demandez-lui de répondre.",
    taskEn:
      "You are inviting your neighbour to dinner at your place. Write a short note: the day, the time, what you will eat, and ask them to reply.",
    words: [25, 50],
    criteria: ["Gives the day and time", "Says what is on the menu", "Asks for an answer"],
    phrases: [
      ["Je vous invite à dîner", "I’m inviting you to dinner"],
      ["Nous allons manger…", "We are going to eat…"],
      ["Vous êtes libre ?", "Are you free?"],
      ["Répondez-moi", "Let me know"],
    ],
    model:
      "Bonjour Monsieur Blanc,\nJe vous invite à dîner chez moi vendredi soir, à 19 h 30. Je prépare un couscous et un gâteau à l’orange. Vous êtes libre ? Répondez-moi avant jeudi, s’il vous plaît.\nBonne soirée,\nNadia, appartement 4",
  }),
  writingTask({
    slug: "a1-decrire-ami",
    level: "A1",
    title: "Décrire son meilleur ami",
    summary: "Describe your best friend.",
    tags: ["description", "people"],
    minutes: 10,
    taskFr:
      "Décrivez votre meilleur ami ou votre meilleure amie : son nom, son âge, son physique, son caractère et ce que vous faites ensemble.",
    taskEn:
      "Describe your best friend: their name, age, appearance, personality and what you do together.",
    words: [30, 60],
    criteria: [
      "Describes appearance",
      "Describes personality",
      "Says what they do together",
      "Makes adjectives agree",
    ],
    phrases: [
      ["Il / Elle a les cheveux…", "He / She has … hair"],
      ["Il / Elle est grand(e), sympa…", "He / She is tall, nice…"],
      ["Ensemble, nous…", "Together, we…"],
      ["mon meilleur ami / ma meilleure amie", "my best friend"],
    ],
    model:
      "Ma meilleure amie s’appelle Inès. Elle a vingt-cinq ans. Elle est petite et elle a les cheveux longs et bruns. Elle est très drôle et généreuse. Elle travaille dans une pharmacie. Le samedi, nous allons au marché ensemble et nous faisons du vélo au bord du lac. J’adore passer du temps avec elle !",
  }),

  // ── A2 ────────────────────────────────────────────────────────────────────
  writingTask({
    slug: "a2-raconter-week-end",
    level: "A2",
    title: "Écrire son week-end à un ami",
    summary: "Tell a friend about last weekend.",
    tags: ["past events", "messages"],
    minutes: 15,
    taskFr:
      "Écrivez un courriel à un ami pour lui raconter votre week-end dernier : où vous êtes allé(e), avec qui, ce que vous avez fait et ce que vous avez pensé.",
    taskEn:
      "Write an email to a friend about last weekend: where you went, who with, what you did and what you thought of it.",
    words: [60, 90],
    criteria: [
      "Uses the passé composé correctly (avoir / être)",
      "Gives several activities in order",
      "Gives an opinion",
      "Uses connectors (d’abord, ensuite, enfin)",
    ],
    phrases: [
      ["Le week-end dernier, je suis allé(e)…", "Last weekend, I went…"],
      ["D’abord… ensuite… enfin…", "First… then… finally…"],
      ["C’était génial / un peu ennuyeux", "It was great / a bit boring"],
      ["Et toi, qu’est-ce que tu as fait ?", "And you, what did you do?"],
    ],
    model:
      "Salut Léo !\nLe week-end dernier, je suis allée à Annecy avec mes cousins. D’abord, nous avons fait le tour du lac à vélo : c’était magnifique, mais très fatigant ! Ensuite, nous avons mangé une fondue dans un petit restaurant de la vieille ville. Le dimanche, il a plu, alors nous avons visité le château et un musée. Enfin, nous sommes rentrés en train le soir. C’était un super week-end, même avec la pluie !\nEt toi, qu’est-ce que tu as fait ?\nBises,\nCamille",
  }),
  writingTask({
    slug: "a2-remercier-hote",
    level: "A2",
    title: "Remercier après un séjour",
    summary: "Thank a host family after a stay.",
    tags: ["thanks", "messages"],
    minutes: 15,
    taskFr:
      "Vous avez passé une semaine dans une famille française. Écrivez-leur un message pour les remercier : dites ce que vous avez aimé et proposez-leur de venir chez vous.",
    taskEn:
      "You spent a week with a French family. Write them a message to thank them: say what you enjoyed and invite them to visit you.",
    words: [60, 90],
    criteria: [
      "Thanks warmly",
      "Mentions specific moments (passé composé)",
      "Makes an invitation",
      "Uses an appropriate register (vous)",
    ],
    phrases: [
      ["Je vous remercie pour…", "Thank you for…"],
      ["J’ai beaucoup aimé…", "I really liked…"],
      ["Ça m’a fait plaisir de…", "It was a pleasure to…"],
      ["Vous êtes les bienvenus chez moi", "You are welcome at my place"],
    ],
    model:
      "Chère famille Martin,\nJe vous remercie beaucoup pour cette semaine chez vous. J’ai passé des moments formidables ! J’ai beaucoup aimé la promenade en bateau sur la Loire et les repas du soir, surtout la tarte aux poires de Madame Martin. Grâce à vous, j’ai fait beaucoup de progrès en français. Si vous voulez venir à Prague l’été prochain, vous êtes les bienvenus chez moi : je vous ferai visiter la ville.\nÀ bientôt, j’espère !\nTomas",
  }),
  writingTask({
    slug: "a2-demande-information-cours",
    level: "A2",
    title: "Demander des informations",
    summary: "Ask a school for information about a course.",
    tags: ["learning", "email"],
    minutes: 15,
    taskFr:
      "Vous avez vu une annonce pour des cours de cuisine. Écrivez un courriel à l’école pour demander des informations : les jours et horaires, le prix, le nombre de participants et ce qu’il faut apporter.",
    taskEn:
      "You saw an advert for cooking classes. Write an email to the school asking for information: days and times, price, number of participants and what to bring.",
    words: [60, 90],
    criteria: [
      "States why they are writing",
      "Asks at least three clear questions",
      "Uses polite forms (je voudrais, pourriez-vous)",
      "Uses a formal greeting and closing",
    ],
    phrases: [
      ["J’ai vu votre annonce…", "I saw your advert…"],
      ["Je voudrais savoir…", "I would like to know…"],
      ["Pourriez-vous me dire… ?", "Could you tell me…?"],
      ["Dans l’attente de votre réponse", "I look forward to your reply"],
    ],
    model:
      "Madame, Monsieur,\nJ’ai vu votre annonce pour les cours de cuisine française sur le site de la mairie et je suis très intéressée. Je voudrais savoir quels jours ont lieu les cours et à quelle heure, car je travaille jusqu’à 18 heures. Pourriez-vous aussi me dire le prix d’un cours et combien de personnes participent ? Enfin, est-ce qu’il faut apporter un tablier ou des ustensiles ?\nDans l’attente de votre réponse, je vous remercie.\nCordialement,\nMaria Lopes",
  }),
  writingTask({
    slug: "a2-annuler-rendez-vous",
    level: "A2",
    title: "Annuler un rendez-vous",
    summary: "Cancel a meeting with a friend and suggest another date.",
    tags: ["plans", "messages"],
    minutes: 12,
    taskFr:
      "Vous aviez rendez-vous avec un ami samedi, mais vous ne pouvez pas venir. Écrivez-lui : excusez-vous, expliquez pourquoi et proposez un autre jour.",
    taskEn:
      "You had arranged to meet a friend on Saturday but you can’t make it. Write to them: apologise, explain why and suggest another day.",
    words: [60, 90],
    criteria: [
      "Apologises",
      "Gives a reason",
      "Suggests a new date and activity",
      "Uses the futur proche or futur simple",
    ],
    phrases: [
      ["Je suis vraiment désolé(e)", "I’m really sorry"],
      ["Je ne pourrai pas…", "I won’t be able to…"],
      ["Est-ce que tu es libre… ?", "Are you free…?"],
      ["On pourrait…", "We could…"],
    ],
    model:
      "Salut Mehdi,\nJe suis vraiment désolée, mais je ne pourrai pas venir samedi au cinéma. Ma grand-mère fête ses quatre-vingts ans et toute la famille va chez elle à Lille. Je l’ai appris hier seulement ! Est-ce que tu es libre dimanche prochain ? On pourrait voir le film l’après-midi et ensuite manger une crêpe ensemble. Je t’invite, pour me faire pardonner !\nDis-moi vite,\nAnaïs",
  }),
  writingTask({
    slug: "a2-avis-restaurant",
    level: "A2",
    title: "Donner son avis sur un restaurant",
    summary: "Write a short online review of a restaurant.",
    tags: ["food", "reviews"],
    minutes: 15,
    taskFr:
      "Vous avez mangé dans un nouveau restaurant. Écrivez un avis sur un site internet : décrivez le lieu, ce que vous avez mangé, le service, le prix, et dites si vous le recommandez.",
    taskEn:
      "You ate in a new restaurant. Write an online review: describe the place, what you ate, the service and the price, and say whether you recommend it.",
    words: [60, 90],
    criteria: [
      "Describes the place and the food",
      "Gives positive and negative points",
      "Gives a clear recommendation",
      "Uses the passé composé and the imparfait for description",
    ],
    phrases: [
      ["J’ai mangé…", "I ate…"],
      ["C’était délicieux / un peu cher", "It was delicious / a bit expensive"],
      ["Le service était…", "The service was…"],
      ["Je vous le recommande", "I recommend it"],
    ],
    model:
      "Hier soir, j’ai dîné au Petit Jardin avec mon mari. La salle était jolie, avec beaucoup de plantes, mais un peu bruyante. En entrée, j’ai pris une soupe de légumes, puis un poulet aux champignons vraiment délicieux. Le dessert, une mousse au citron, était parfait. Le service était rapide et souriant. Le prix est correct : environ trente euros par personne. Je vous le recommande, mais réservez, car il y a beaucoup de monde !",
  }),
  writingTask({
    slug: "a2-souvenir-enfance",
    level: "A2",
    title: "Un souvenir d’enfance",
    summary: "Describe a happy childhood memory.",
    tags: ["memories", "past"],
    minutes: 15,
    taskFr:
      "Pour un concours d’écriture, racontez un bon souvenir d’enfance : où vous étiez, avec qui, ce qui s’est passé et pourquoi c’est un bon souvenir.",
    taskEn:
      "For a writing competition, tell a happy childhood memory: where you were, who with, what happened and why it is a good memory.",
    words: [60, 100],
    criteria: [
      "Sets the scene with the imparfait",
      "Narrates events with the passé composé",
      "Explains why it matters",
      "Organises the story clearly",
    ],
    phrases: [
      ["Quand j’avais … ans", "When I was … years old"],
      ["Il faisait…", "It was (weather)…"],
      ["Tout à coup", "Suddenly"],
      ["Je n’oublierai jamais…", "I will never forget…"],
    ],
    model:
      "Quand j’avais huit ans, je passais toujours l’été chez mes grands-parents, à la campagne. Un soir, il faisait très chaud et nous dînions dans le jardin. Tout à coup, mon grand-père a éteint toutes les lumières et il m’a dit de regarder le ciel. J’ai vu des centaines d’étoiles filantes ! Nous sommes restés allongés dans l’herbe pendant une heure, et il m’a raconté des histoires sur les constellations. Je n’oublierai jamais cette nuit, parce que c’était un moment simple et magique avec lui.",
  }),
  writingTask({
    slug: "a2-conseils-visiteur-ville",
    level: "A2",
    title: "Conseiller un visiteur",
    summary: "Give a friend advice for visiting your city.",
    tags: ["travel", "advice"],
    minutes: 15,
    taskFr:
      "Un ami va visiter votre ville pour la première fois. Écrivez-lui un message avec des conseils : quoi visiter, où manger, comment se déplacer et quelle est la meilleure saison.",
    taskEn:
      "A friend is visiting your city for the first time. Write them a message with advice: what to see, where to eat, how to get around and the best season.",
    words: [60, 100],
    criteria: [
      "Gives at least three pieces of advice",
      "Uses the imperative or il faut / tu peux",
      "Justifies some advice",
      "Addresses the friend directly",
    ],
    phrases: [
      ["Tu dois absolument voir…", "You absolutely must see…"],
      ["Je te conseille de…", "I advise you to…"],
      ["Il vaut mieux…", "It’s better to…"],
      ["Prends le métro / le bus", "Take the metro / bus"],
    ],
    model:
      "Salut Emma !\nTu vas adorer Lisbonne ! Tu dois absolument voir le quartier de l’Alfama : monte à pied jusqu’au château, la vue est incroyable. Pour manger, je te conseille les petits restaurants près du marché : le poisson grillé est excellent et pas cher. Pour te déplacer, prends le vieux tramway 28, mais il vaut mieux partir tôt, car il est vite plein. Viens plutôt au printemps : il fait doux et il y a moins de touristes qu’en été.\nBon voyage !\nRita",
  }),
  writingTask({
    slug: "a2-plainte-voisin-bruit",
    level: "A2",
    title: "Un mot au voisin",
    summary: "Write a polite note to a noisy neighbour.",
    tags: ["housing", "complaints"],
    minutes: 12,
    taskFr:
      "Votre voisin fait beaucoup de bruit le soir. Écrivez-lui un petit mot poli : expliquez le problème, ses conséquences pour vous, et proposez une solution.",
    taskEn:
      "Your neighbour makes a lot of noise in the evening. Write them a polite note: explain the problem and how it affects you, and suggest a solution.",
    words: [60, 90],
    criteria: [
      "Stays polite",
      "Describes the problem precisely",
      "Explains the consequences",
      "Proposes a solution",
    ],
    phrases: [
      ["Je me permets de vous écrire…", "I am writing to you…"],
      ["Depuis quelques semaines…", "For a few weeks…"],
      ["Je dois me lever tôt", "I have to get up early"],
      ["Est-ce que vous pourriez… ?", "Could you…?"],
    ],
    model:
      "Bonjour,\nJe suis votre voisine du deuxième étage. Je me permets de vous écrire parce que, depuis quelques semaines, j’entends de la musique forte chez vous après 23 heures. Je travaille dans une boulangerie et je dois me lever à quatre heures du matin, alors je suis très fatiguée. Est-ce que vous pourriez baisser le volume après 22 heures en semaine ? Le week-end, ce n’est pas un problème.\nMerci beaucoup pour votre compréhension.\nSophie, appartement 2B",
  }),
];
