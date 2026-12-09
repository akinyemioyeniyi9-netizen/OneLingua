// Original supplementary self-checks, separate from scored version-2 records.
// Models are not exhaustive accepted variants or calibrated assessments.
import {DRAFT_LESSONS} from "./course-draft.ts";
type Row=readonly [string,string,string,string,string,string,string];
export const TRANSFER_VERSION="foundation-transfer-v2";
const ROWS:readonly Row[]=[
  [
    "greet",
    "At a bakery at ten in the morning, write a polite greeting.",
    "Bonjour !",
    "A visitor says « Bonjour, Monsieur. » Reply without assuming their title.",
    "Bonjour ! Comment allez-vous ?",
    "A daytime greeting is appropriate; a title and follow-up question are optional.",
    "Greet a partner, wait for a reply, then say goodbye."
  ],
  [
    "polite",
    "A stranger holds a door open for you. Thank them in French.",
    "Merci beaucoup.",
    "At reception, ask politely for a pen.",
    "Un stylo, s’il vous plaît.",
    "Distinguish thanking from making a polite request.",
    "Ask for an object, thank the partner and respond to their thanks."
  ],
  [
    "numbers",
    "Read « quatre pommes ». How many apples? Answer in English.",
    "Four.",
    "Ask for four notebooks at a shop.",
    "Quatre cahiers, s’il vous plaît.",
    "Match quantity to noun; use the written plural cahiers.",
    "A partner says a number between one and ten; repeat it and request that many objects."
  ],
  [
    "identity",
    "Read « Je m’appelle Amira. » Give the name.",
    "Amira.",
    "Introduce a fictional person named Luc in the first person and ask the other person's name politely.",
    "Je m’appelle Luc. Comment vous appelez-vous ?",
    "Use a reflexive introduction and polite vous.",
    "Introduce yourself using a fictional name; ask for and repeat a partner's fictional name."
  ],
  [
    "places",
    "Read « J’habite à Nice. » Which city?",
    "Nice.",
    "Say that you live in Marseille in a fictional role.",
    "J’habite à Marseille.",
    "Use à with these city names; country prepositions may differ.",
    "Tell a partner your fictional city and ask where they live."
  ],
  [
    "family",
    "Read « Voici ma sœur Ana. » How is Ana related to the speaker?",
    "Sister.",
    "Introduce a fictional brother named Paul.",
    "Voici mon frère Paul.",
    "Use mon with frère and ma with sœur in these examples.",
    "Introduce two fictional relatives using a family picture or text description."
  ],
  [
    "days",
    "A notice says « Ouvert jeudi à 10 h. » Give the day and time in English.",
    "Thursday at ten.",
    "Write a notice saying a shop is open on Friday at nine.",
    "Ouvert vendredi à 9 h.",
    "Use à for the time; weekdays are normally lowercase.",
    "Ask what time a fictional shop opens; repeat the answer to confirm."
  ],
  [
    "classroom",
    "A teacher writes « Lisez puis écrivez. » Which action comes first?",
    "Read.",
    "You did not hear a question. Ask politely for repetition.",
    "Vous pouvez répéter, s’il vous plaît ?",
    "Use pouvez with the infinitive; distinguish repetition from explanation.",
    "Ask a partner to repeat a short instruction; then follow or restate it."
  ],
  [
    "routine",
    "Read « À six heures, je me lève. À sept heures, je prends mon petit-déjeuner. » When is breakfast?",
    "At seven.",
    "Write a fictional routine: get up at eight and work at nine.",
    "Je me lève à huit heures. Je travaille à neuf heures.",
    "Use the reflexive me lève and first-person travaille.",
    "Tell a partner two activities in your routine and ask when they start work."
  ],
  [
    "home",
    "Read « Il y a un salon et trois chambres. » How many bedrooms?",
    "Three.",
    "Describe a fictional flat with a kitchen and two bedrooms.",
    "Il y a une cuisine et deux chambres.",
    "Il y a does not change for plural nouns.",
    "Describe two rooms in a fictional home; answer a follow-up question."
  ],
  [
    "food",
    "Menu: thé 3 €, soupe 5 €, salade 7 €. Give the soup price.",
    "Five euros.",
    "Order a salad and some water politely.",
    "Je voudrais une salade et de l’eau, s’il vous plaît.",
    "Use une with salade and de l’ before eau.",
    "Role-play ordering a drink and asking its price; partner confirms the order."
  ],
  [
    "shopping",
    "Labels: sac bleu 14 €, robe noire 20 €. Which costs 20 euros?",
    "The black dress.",
    "Ask the price of the blue bag.",
    "Combien coûte le sac bleu ?",
    "Place bleu after sac in this noun phrase; identify the item.",
    "Ask the price of two labelled objects; choose one and confirm its price."
  ],
  [
    "transport",
    "Board: Nantes 11 h 15 voie 2; Dijon 11 h 45 voie 4. Give the Dijon platform.",
    "Platform four.",
    "Ask for a ticket to Nantes politely.",
    "Un billet pour Nantes, s’il vous plaît.",
    "Use pour with the destination in this ticket request.",
    "Role-play buying a ticket, asking departure time and confirming the platform."
  ],
  [
    "directions",
    "Read « Tournez à droite, puis allez tout droit. » Which way first?",
    "Right.",
    "Ask where the museum is.",
    "Où est le musée ?",
    "Use où with est and the singular noun le musée.",
    "With a fictional map, ask for a place and follow two short directions."
  ],
  [
    "hobbies",
    "Read « Malik aime nager, mais il n’aime pas courir. » What does Malik like?",
    "Swimming.",
    "Say that you like music but do not like dancing.",
    "J’aime la musique, mais je n’aime pas danser.",
    "Use n’ before aime and pas after it; an infinitive can follow aimer.",
    "Tell a partner one liked and one disliked activity; ask about their preference."
  ],
  [
    "weather",
    "Read « Aujourd’hui, il fait chaud. Demain, il neige. » Describe tomorrow in English.",
    "It will snow.",
    "Describe today as cold and rainy.",
    "Il fait froid et il pleut.",
    "Use il fait for temperature and il pleut for rain.",
    "Give a short weather report and choose an appropriate fictional activity."
  ],
  [
    "health",
    "Read « Nora a mal à la gorge. » What hurts?",
    "Her throat.",
    "Tell a fictional receptionist you have a stomach ache and need help.",
    "J’ai mal au ventre. J’ai besoin d’aide.",
    "Au contracts à + le; language exercise only, not medical advice.",
    "Role-play describing a symptom and asking for help, without diagnosis or medical decisions."
  ],
  [
    "appointments",
    "Note: « Rendez-vous lundi à 16 h, au musée. » Give the location and time.",
    "At the museum at 4 pm.",
    "Write a message proposing a meeting on Wednesday at three in the afternoon.",
    "On se voit mercredi à 15 h ?",
    "Use a weekday and à before the exact time.",
    "Propose a time, hear an alternative and agree on a fictional appointment."
  ],
  [
    "work",
    "Read « Karim travaille dans un hôtel. Il commence à neuf heures. » Where does he work?",
    "In a hotel.",
    "Say that you study French and work in a shop, in a fictional role.",
    "J’étudie le français et je travaille dans un magasin.",
    "Use étudier with a language and dans with a workplace.",
    "Introduce a fictional work or study role; ask a partner a simple question."
  ],
  [
    "messages",
    "Read « Salut ! Tu veux venir au parc dimanche ? » What is the invitation?",
    "To go to the park on Sunday.",
    "Reply that you cannot come on Sunday and suggest Monday.",
    "Je ne peux pas venir dimanche. Lundi ?",
    "Use ne peux pas plus infinitive; a polite apology is optional.",
    "Invite a partner to a fictional activity, respond to acceptance or refusal, then close politely."
  ]
];
export const FOUNDATION_TRANSFER=ROWS.map(([lesson,assessment,assessmentModel,transfer,transferModel,criterion,oral])=>{
 const base=DRAFT_LESSONS.find(l=>l.id===lesson);
 if(!base)throw Error("Unknown foundation lesson "+lesson);
 return {lesson,level:base.level,title:base.title,assessment,assessmentModel,transfer,transferModel,criterion,oral,version:TRANSFER_VERSION};
});
