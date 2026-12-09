// Original draft teaching and answer material; review and release evidence remain separate.
// Level labels describe the planned learning sequence, not certified CEFR attainment.
export type FoundationSkill="vocabulary"|"reading"|"grammar"|"writing";
export type FoundationTask=readonly [FoundationSkill,string,string,string,readonly string[]];
export type FoundationLesson=readonly [string,"Pre-A1"|"A1",string,string,string,string,readonly string[],FoundationTask,FoundationTask,FoundationTask,FoundationTask];
export const FOUNDATION_LESSONS:readonly FoundationLesson[]=[
  [
    "numbers",
    "Pre-A1",
    "Numbers and quantities",
    "Count small quantities",
    "J'ai deux livres.",
    "I have two books.",
    [
      "I have two books",
      "I have two books."
    ],
    [
      "vocabulary",
      "Recognise a number",
      "Un, deux, trois, quatre, cinq mean one, two, three, four, five.",
      "What is the French word for three?",
      [
        "trois"
      ]
    ],
    [
      "reading",
      "Read a quantity",
      "In une pomme, une means one; in deux pommes, deux means two.",
      "How many apples are in trois pommes?",
      [
        "3",
        "three"
      ]
    ],
    [
      "grammar",
      "Match singular and plural",
      "Un livre is one book; deux livres is two books. Most written plurals add s.",
      "Complete deux ___ (book, plural).",
      [
        "livres"
      ]
    ],
    [
      "writing",
      "State a quantity",
      "J'ai means I have. J'ai deux livres means I have two books.",
      "Write I have three books in French.",
      [
        "J'ai trois livres",
        "J’ai trois livres"
      ]
    ]
  ],
  [
    "identity",
    "Pre-A1",
    "Names and introductions",
    "Introduce yourself",
    "Je m'appelle Léa.",
    "My name is Léa.",
    [
      "My name is Léa",
      "My name is Léa.",
      "My name is Lea",
      "My name is Lea."
    ],
    [
      "vocabulary",
      "Recognise a name question",
      "Comment vous appelez-vous ? is a polite way to ask someone's name.",
      "What does nom mean?",
      [
        "name"
      ]
    ],
    [
      "reading",
      "Find a name",
      "Je m'appelle Sam is an introduction.",
      "What is the person's name in Je m'appelle Sam ?",
      [
        "Sam"
      ]
    ],
    [
      "grammar",
      "Use a first-person expression",
      "Je m'appelle means my name is; Tu t'appelles means your name is (informal).",
      "Complete Je ___ Léa.",
      [
        "m'appelle",
        "m’appelle"
      ]
    ],
    [
      "writing",
      "Write an introduction",
      "Use Je m'appelle followed by a name. Practise with fictional names.",
      "Write My name is Ali in French.",
      [
        "Je m'appelle Ali",
        "Je m’appelle Ali"
      ]
    ]
  ],
  [
    "places",
    "Pre-A1",
    "Countries and languages",
    "State where you live",
    "J'habite à Paris.",
    "I live in Paris.",
    [
      "I live in Paris",
      "I live in Paris."
    ],
    [
      "vocabulary",
      "Recognise a language",
      "Le français is French; l'anglais is English.",
      "What does le français mean?",
      [
        "French",
        "French language"
      ]
    ],
    [
      "reading",
      "Read a place",
      "J'habite à Lyon means I live in Lyon.",
      "Which city is named in J'habite à Lyon ?",
      [
        "Lyon"
      ]
    ],
    [
      "grammar",
      "Choose a city preposition",
      "Use à before a city: à Paris, à Lyon. Country prepositions differ.",
      "Complete J'habite ___ Paris.",
      [
        "à"
      ]
    ],
    [
      "writing",
      "State a city",
      "J'habite à is used before a city.",
      "Write I live in Lyon in French.",
      [
        "J'habite à Lyon",
        "J’habite à Lyon"
      ]
    ]
  ],
  [
    "family",
    "Pre-A1",
    "Family and people",
    "Identify a family member",
    "Voici ma sœur.",
    "Here is my sister.",
    [
      "Here is my sister",
      "This is my sister"
    ],
    [
      "vocabulary",
      "Recognise a family word",
      "La mère means mother; le père means father; la sœur means sister.",
      "What does le père mean?",
      [
        "father"
      ]
    ],
    [
      "reading",
      "Read a family introduction",
      "Voici mon frère Paul. Voici introduces someone or something.",
      "In Voici mon frère Paul, what is Paul's relationship to the speaker?",
      [
        "brother",
        "my brother"
      ]
    ],
    [
      "grammar",
      "Choose a possessive",
      "Mon frère and ma sœur illustrate possessives with masculine and feminine nouns.",
      "Complete ___ sœur (my sister).",
      [
        "ma"
      ]
    ],
    [
      "writing",
      "Introduce a relative",
      "Voici ma sœur presents a sister.",
      "Write Here is my brother in French.",
      [
        "Voici mon frère"
      ]
    ]
  ],
  [
    "days",
    "Pre-A1",
    "Days and clock time",
    "Understand a day or time",
    "Il est huit heures.",
    "It is eight o'clock.",
    [
      "It is eight o'clock",
      "It's eight o'clock",
      "8 o'clock"
    ],
    [
      "vocabulary",
      "Recognise a weekday",
      "Lundi, mardi, mercredi are Monday, Tuesday, Wednesday.",
      "What is Tuesday in French?",
      [
        "mardi"
      ]
    ],
    [
      "reading",
      "Read an opening time",
      "Ouvert lundi à 9 h means open Monday at 9.",
      "Read « Ouvert lundi à 9 h. » Which day is shown?",
      [
        "Monday"
      ]
    ],
    [
      "grammar",
      "Tell the time",
      "Il est followed by a number and heure(s) tells the time. Il est une heure uses singular.",
      "Complete Il est trois ___.",
      [
        "heures"
      ]
    ],
    [
      "writing",
      "State a time",
      "Il est deux heures means it is two o'clock.",
      "Write It is five o'clock in French.",
      [
        "Il est cinq heures"
      ]
    ]
  ],
  [
    "classroom",
    "Pre-A1",
    "Learning and asking for help",
    "Ask for repetition",
    "Vous pouvez répéter ?",
    "Can you repeat?",
    [
      "Can you repeat",
      "Can you repeat?",
      "Could you repeat?",
      "Could you repeat",
      "Can you repeat that?"
    ],
    [
      "vocabulary",
      "Recognise a classroom object",
      "Un stylo is a pen; un cahier is a notebook.",
      "What does un cahier mean?",
      [
        "notebook",
        "a notebook"
      ]
    ],
    [
      "reading",
      "Understand a simple instruction",
      "Écoutez puis écrivez means listen then write.",
      "Read « Écoutez puis écrivez. » Which action comes first?",
      [
        "listen",
        "listening"
      ]
    ],
    [
      "grammar",
      "Use a polite question",
      "Vous pouvez + infinitive asks whether someone can do something.",
      "Complete Vous pouvez ___ ? (repeat).",
      [
        "répéter"
      ]
    ],
    [
      "writing",
      "Ask for help",
      "Je ne comprends pas means I do not understand.",
      "Write I do not understand in French.",
      [
        "Je ne comprends pas"
      ]
    ]
  ],
  [
    "routine",
    "A1",
    "Daily routine",
    "Describe a routine",
    "Je commence à neuf heures.",
    "I start at nine o'clock.",
    [
      "I start at nine",
      "I start at nine o'clock"
    ],
    [
      "vocabulary",
      "Recognise a daily activity",
      "Se lever means get up; travailler means work.",
      "What does travailler mean?",
      [
        "work",
        "to work"
      ]
    ],
    [
      "reading",
      "Read a short routine",
      "À sept heures, je me lève. À huit heures, je prends le bus.",
      "Read « À sept heures, je me lève. À huit heures, je prends le bus. » What time does the person take the bus?",
      [
        "eight",
        "8",
        "8 o'clock"
      ]
    ],
    [
      "grammar",
      "Conjugate a regular verb",
      "Je travaille, tu travailles, il travaille: regular -er verbs have different endings.",
      "Complete Tu ___ (travailler).",
      [
        "travailles"
      ]
    ],
    [
      "writing",
      "Describe a habit",
      "Je travaille le lundi means I work on Mondays.",
      "Write I work on Tuesdays in French.",
      [
        "Je travaille le mardi"
      ]
    ]
  ],
  [
    "home",
    "A1",
    "Home and rooms",
    "Describe a simple home",
    "Il y a une cuisine.",
    "There is a kitchen.",
    [
      "There is a kitchen",
      "There's a kitchen"
    ],
    [
      "vocabulary",
      "Recognise a room",
      "La cuisine is the kitchen; la chambre is the bedroom.",
      "What does la chambre mean?",
      [
        "bedroom",
        "the bedroom"
      ]
    ],
    [
      "reading",
      "Understand a description",
      "Mon appartement a deux chambres et une cuisine.",
      "Read « Mon appartement a deux chambres et une cuisine. » How many bedrooms are mentioned?",
      [
        "two",
        "2"
      ]
    ],
    [
      "grammar",
      "Describe existence",
      "Il y a means there is or there are. It does not change for plural nouns.",
      "Complete Il ___ deux chambres.",
      [
        "y a"
      ]
    ],
    [
      "writing",
      "Describe a room",
      "Il y a un salon means there is a living room.",
      "Write There is a bedroom in French.",
      [
        "Il y a une chambre"
      ]
    ]
  ],
  [
    "food",
    "A1",
    "Food and ordering",
    "Order something politely",
    "Je voudrais un café, s'il vous plaît.",
    "I would like a coffee, please.",
    [
      "I would like a coffee, please",
      "I'd like a coffee, please"
    ],
    [
      "vocabulary",
      "Recognise a drink",
      "De l'eau means some water; du thé means some tea.",
      "What does du thé mean?",
      [
        "tea",
        "some tea"
      ]
    ],
    [
      "reading",
      "Read a short menu",
      "Menu: soupe 5 €, sandwich 6 €, café 2 €.",
      "Read « Menu : soupe 5 €, sandwich 6 €, café 2 €. » How much does the sandwich cost in euros?",
      [
        "6",
        "6 €",
        "six"
      ]
    ],
    [
      "grammar",
      "Choose a partitive article",
      "Use du before masculine singular nouns, de la before feminine singular nouns, de l' before a vowel in this use.",
      "Complete with the partitive article for an unspecified amount: Je voudrais ___ soupe.",
      [
        "de la"
      ]
    ],
    [
      "writing",
      "Make a polite request",
      "Je voudrais un café, s'il vous plaît is a polite order.",
      "Write I would like a tea, please in French.",
      [
        "Je voudrais un thé, s'il vous plaît",
        "Je voudrais un thé, s’il vous plaît"
      ]
    ]
  ],
  [
    "shopping",
    "A1",
    "Shopping and prices",
    "Ask about a price",
    "Combien ça coûte ?",
    "How much does it cost?",
    [
      "How much does it cost",
      "How much does it cost?"
    ],
    [
      "vocabulary",
      "Recognise a price word",
      "Cher means expensive (masculine); chère is the feminine form.",
      "What does cher mean?",
      [
        "expensive"
      ]
    ],
    [
      "reading",
      "Read a price label",
      "Chemise 18 €; pantalon 25 €; sac 12 €.",
      "Read « Chemise 18 € ; pantalon 25 € ; sac 12 €. » Which item costs 12 euros?",
      [
        "bag",
        "the bag",
        "sac"
      ]
    ],
    [
      "grammar",
      "Agree a colour adjective",
      "Un sac noir and une robe noire show masculine and feminine forms.",
      "Complete une robe ___ (black).",
      [
        "noire"
      ]
    ],
    [
      "writing",
      "Ask for a price",
      "Combien ça coûte ? asks the price of something.",
      "Write How much does it cost? in French.",
      [
        "Combien ça coûte ?",
        "Combien ça coûte?"
      ]
    ]
  ],
  [
    "transport",
    "A1",
    "Travel and tickets",
    "Buy a ticket",
    "Un billet pour Lyon, s'il vous plaît.",
    "A ticket to Lyon, please.",
    [
      "A ticket to Lyon, please",
      "One ticket to Lyon, please"
    ],
    [
      "vocabulary",
      "Recognise transport",
      "Le train is the train; le bus is the bus; un billet is a ticket.",
      "What does un billet mean?",
      [
        "ticket",
        "a ticket"
      ]
    ],
    [
      "reading",
      "Read a departure board",
      "Lyon 10 h 20, voie 3. Lille 10 h 45, voie 5.",
      "Read « Lyon 10 h 20, voie 3. Lille 10 h 45, voie 5. » Which platform is the Lyon train on?",
      [
        "3",
        "three",
        "platform 3"
      ]
    ],
    [
      "grammar",
      "Use a destination",
      "Pour can mean for or to in ticket requests: un billet pour Lyon.",
      "Complete un billet ___ Lille.",
      [
        "pour"
      ]
    ],
    [
      "writing",
      "Request a ticket",
      "Un billet pour Lyon, s'il vous plaît is a simple request.",
      "Write A ticket to Lille, please in French.",
      [
        "Un billet pour Lille, s'il vous plaît",
        "Un billet pour Lille, s’il vous plaît"
      ]
    ]
  ],
  [
    "directions",
    "A1",
    "Directions and location",
    "Ask where a place is",
    "Où est la gare ?",
    "Where is the station?",
    [
      "Where is the station",
      "Where is the station?"
    ],
    [
      "vocabulary",
      "Recognise a direction",
      "À gauche means to the left; à droite means to the right.",
      "What does à droite mean?",
      [
        "right",
        "to the right"
      ]
    ],
    [
      "reading",
      "Follow a short direction",
      "Allez tout droit, puis tournez à gauche.",
      "Read « Allez tout droit, puis tournez à gauche. » After going straight, which way do you turn?",
      [
        "left",
        "to the left"
      ]
    ],
    [
      "grammar",
      "Ask where something is",
      "Où est + singular noun asks where something is; Où sont + plural noun.",
      "Complete Où ___ la gare ?",
      [
        "est"
      ]
    ],
    [
      "writing",
      "Ask for a location",
      "Où est la gare ? asks where the station is.",
      "Write Where is the pharmacy? in French.",
      [
        "Où est la pharmacie ?",
        "Où est la pharmacie?"
      ]
    ]
  ],
  [
    "hobbies",
    "A1",
    "Free time and preferences",
    "Say what you enjoy",
    "J'aime lire.",
    "I like reading.",
    [
      "I like reading",
      "I like to read"
    ],
    [
      "vocabulary",
      "Recognise a hobby",
      "Lire means read; danser means dance; nager means swim.",
      "What does nager mean?",
      [
        "swim",
        "to swim"
      ]
    ],
    [
      "reading",
      "Understand a preference",
      "Nora aime lire mais elle n'aime pas danser.",
      "Read « Nora aime lire mais elle n’aime pas danser. » Which activity does Nora like?",
      [
        "reading",
        "to read",
        "read"
      ]
    ],
    [
      "grammar",
      "Express a negative preference",
      "J'aime lire is positive; Je n'aime pas lire is negative.",
      "Complete Je n'aime ___ danser.",
      [
        "pas"
      ]
    ],
    [
      "writing",
      "Express a preference",
      "J'aime lire means I like reading.",
      "Write I like swimming in French.",
      [
        "J'aime nager",
        "J’aime nager"
      ]
    ]
  ],
  [
    "weather",
    "A1",
    "Weather and seasons",
    "Describe today's weather",
    "Il fait froid.",
    "It is cold.",
    [
      "It is cold",
      "It's cold"
    ],
    [
      "vocabulary",
      "Recognise a season",
      "L'été is summer; l'hiver is winter.",
      "What does l'hiver mean?",
      [
        "winter"
      ]
    ],
    [
      "reading",
      "Understand a forecast",
      "Aujourd'hui, il pleut. Demain, il fait beau.",
      "Read « Aujourd’hui, il pleut. Demain, il fait beau. » What is the weather today?",
      [
        "rain",
        "rainy",
        "it is raining",
        "it's raining"
      ]
    ],
    [
      "grammar",
      "Use a weather expression",
      "Il fait chaud and Il fait froid describe temperature; Il pleut means it rains.",
      "Complete Il ___ chaud.",
      [
        "fait"
      ]
    ],
    [
      "writing",
      "Describe the weather",
      "Il fait beau means the weather is fine.",
      "Write It is hot in French.",
      [
        "Il fait chaud"
      ]
    ]
  ],
  [
    "health",
    "A1",
    "Wellbeing and basic needs",
    "Communicate a basic symptom",
    "J'ai mal à la tête.",
    "I have a headache.",
    [
      "I have a headache",
      "I've got a headache"
    ],
    [
      "vocabulary",
      "Recognise body vocabulary",
      "La tête is the head; la main is the hand.",
      "What does la main mean?",
      [
        "hand",
        "the hand"
      ]
    ],
    [
      "reading",
      "Understand a basic message",
      "Léo dit : J'ai mal au dos.",
      "Read « Léo dit : « J’ai mal au dos. » » Which part of his body hurts?",
      [
        "back",
        "his back"
      ]
    ],
    [
      "grammar",
      "Use à with an article",
      "Avoir mal à expresses pain. À + le becomes au; à la remains à la.",
      "Complete J'ai mal ___ dos.",
      [
        "au"
      ]
    ],
    [
      "writing",
      "Describe a basic need",
      "J'ai besoin d'aide means I need help. This is language practice, not medical advice.",
      "Write I need help in French.",
      [
        "J'ai besoin d'aide",
        "J’ai besoin d’aide"
      ]
    ]
  ],
  [
    "appointments",
    "A1",
    "Dates and appointments",
    "Arrange a simple meeting",
    "On se voit mardi ?",
    "Shall we meet on Tuesday?",
    [
      "Shall we meet on Tuesday",
      "Shall we meet on Tuesday?",
      "See you Tuesday?",
      "See you on Tuesday?"
    ],
    [
      "vocabulary",
      "Recognise a meeting word",
      "Un rendez-vous is an appointment or arranged meeting.",
      "What does un rendez-vous mean?",
      [
        "appointment",
        "an appointment",
        "meeting"
      ]
    ],
    [
      "reading",
      "Read an appointment note",
      "Rendez-vous jeudi, 14 h, à la bibliothèque.",
      "Read « Rendez-vous jeudi, 14 h, à la bibliothèque. » Which day is the appointment?",
      [
        "Thursday"
      ]
    ],
    [
      "grammar",
      "Use a time preposition",
      "Use à for an exact time: à quatorze heures.",
      "Complete Rendez-vous ___ 14 h.",
      [
        "à"
      ]
    ],
    [
      "writing",
      "Confirm a meeting",
      "À demain means see you tomorrow.",
      "Write See you tomorrow in French.",
      [
        "À demain"
      ]
    ]
  ],
  [
    "work",
    "A1",
    "Work and study",
    "State a simple occupation",
    "Je suis étudiant.",
    "I am a student.",
    [
      "I am a student",
      "I'm a student",
      "I am a student."
    ],
    [
      "vocabulary",
      "Recognise a workplace",
      "Un bureau is an office or desk; une école is a school.",
      "What does une école mean?",
      [
        "school",
        "a school"
      ]
    ],
    [
      "reading",
      "Read a profile",
      "Mina travaille dans une école. Elle commence à huit heures.",
      "Read « Mina travaille dans une école. Elle commence à huit heures. » Where does Mina work?",
      [
        "school",
        "a school",
        "in a school"
      ]
    ],
    [
      "grammar",
      "Use être",
      "Je suis, tu es, il/elle est are present-tense forms of être. Étudiant is masculine; étudiante is feminine. The verb es is the same for both.",
      "Complete Tu ___ étudiant (masculine) / étudiante (feminine).",
      [
        "es"
      ]
    ],
    [
      "writing",
      "State a study activity",
      "J'étudie le français means I study French.",
      "Write I study English in French.",
      [
        "J'étudie l'anglais",
        "J’étudie l’anglais"
      ]
    ]
  ],
  [
    "messages",
    "A1",
    "Messages and everyday plans",
    "Understand a short invitation",
    "Tu veux venir au café ?",
    "Do you want to come to the café?",
    [
      "Do you want to come to the café",
      "Do you want to come to the café?",
      "Do you want to come to the cafe?"
    ],
    [
      "vocabulary",
      "Recognise an invitation word",
      "Venir means come; partir means leave.",
      "What does venir mean?",
      [
        "come",
        "to come"
      ]
    ],
    [
      "reading",
      "Read a short message",
      "Salut ! On se voit samedi à 15 h au café. À bientôt !",
      "Read « Salut ! On se voit samedi à 15 h au café. À bientôt ! » Where is the meeting?",
      [
        "café",
        "cafe",
        "the café",
        "the cafe"
      ]
    ],
    [
      "grammar",
      "Use a near-future expression",
      "Je vais + infinitive expresses an intended action: Je vais venir.",
      "Complete Je vais ___ (come).",
      [
        "venir"
      ]
    ],
    [
      "writing",
      "Accept a simple invitation",
      "Oui, avec plaisir means yes, with pleasure.",
      "Write Yes, with pleasure in French.",
      [
        "Oui, avec plaisir",
        "Oui avec plaisir"
      ]
    ]
  ]
];
