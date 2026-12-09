// Original local draft content, not reviewed, not complete courses. No automatic translation service.
import {LANGUAGES,parsePair,pairId,type Language,type Pair} from "./learning.ts";
import {composeStarter,starterMaster,starterLocalisation} from "./starter-production.ts";
export const STARTER_KEYS=["greeting","thanks","farewell","apology","repetition"] as const;
type Phrases=readonly [string,string,string,string,string];
export const STARTER_PHRASES:Readonly<Record<Language,Phrases>>={
  "en": [
    "Hello",
    "Thank you",
    "Goodbye",
    "Sorry",
    "Could you repeat that?"
  ],
  "fr": [
    "Bonjour",
    "Merci",
    "Au revoir",
    "Pardon",
    "Vous pouvez répéter ?"
  ],
  "es": [
    "Hola",
    "Gracias",
    "Adiós",
    "Perdón",
    "¿Puede repetirlo?"
  ],
  "de": [
    "Hallo",
    "Danke",
    "Auf Wiedersehen",
    "Entschuldigung",
    "Können Sie das wiederholen?"
  ],
  "pt": [
    "Olá",
    "Obrigado",
    "Até logo",
    "Desculpe",
    "Pode repetir?"
  ],
  "it": [
    "Buongiorno",
    "Grazie",
    "Arrivederci",
    "Scusi",
    "Può ripetere?"
  ],
  "zh": [
    "你好",
    "谢谢",
    "再见",
    "对不起",
    "您能再说一遍吗？"
  ],
  "ja": [
    "こんにちは",
    "ありがとうございます",
    "さようなら",
    "すみません",
    "もう一度言っていただけますか。"
  ],
  "ko": [
    "안녕하세요",
    "감사합니다",
    "안녕히 가세요",
    "죄송합니다",
    "다시 말씀해 주시겠어요?"
  ],
  "ar": [
    "مرحبًا",
    "شكرًا",
    "إلى اللقاء",
    "عذرًا",
    "هل يمكنك أن تكرر؟"
  ],
  "hi": [
    "नमस्ते",
    "धन्यवाद",
    "अलविदा",
    "माफ़ कीजिए",
    "क्या आप फिर से कह सकते हैं?"
  ],
  "yo": [
    "Báwo ni?",
    "Ẹ ṣé",
    "Ó dàbọ̀",
    "Ẹ má bínú",
    "Ṣé ẹ lè tún un sọ?"
  ],
  "sw": [
    "Habari?",
    "Asante",
    "Kwaheri",
    "Samahani",
    "Unaweza kurudia?"
  ],
  "ha": [
    "Sannu",
    "Na gode",
    "Sai an jima",
    "Yi haƙuri",
    "Za ka iya maimaitawa?"
  ],
  "ig": [
    "Ndewo",
    "Daalụ",
    "Ka ọ dị",
    "Biko gbaghara m",
    "Ị nwere ike ikwughachi ya?"
  ],
  "ru": [
    "Здравствуйте",
    "Спасибо",
    "До свидания",
    "Извините",
    "Не могли бы вы повторить?"
  ],
  "tr": [
    "Merhaba",
    "Teşekkür ederim",
    "Hoşça kalın",
    "Özür dilerim",
    "Tekrar edebilir misiniz?"
  ],
  "nl": [
    "Hallo",
    "Dank u",
    "Tot ziens",
    "Sorry",
    "Kunt u dat herhalen?"
  ],
  "pl": [
    "Dzień dobry",
    "Dziękuję",
    "Do widzenia",
    "Przepraszam",
    "Czy może pan powtórzyć?"
  ],
  "ro": [
    "Bună ziua",
    "Mulțumesc",
    "La revedere",
    "Scuzați-mă",
    "Puteți repeta?"
  ]
};
export const STARTER_VARIETY:Readonly<Record<Language,string>>={
  "en": "General English",
  "fr": "Standard French, polite address",
  "es": "General Spanish, usted",
  "de": "Standard German, Sie",
  "pt": "Portuguese; example obrigado is masculine, obrigada is feminine",
  "it": "Standard Italian, polite address",
  "zh": "Mandarin, simplified script, polite address",
  "ja": "Japanese; polite forms, farewell context-dependent",
  "ko": "Korean; polite farewell addressed to person leaving",
  "ar": "Modern Standard Arabic; address forms vary",
  "hi": "Standard Hindi; respectful address",
  "yo": "Yorùbá; respectful expressions, tonal spelling",
  "sw": "Kiswahili; singular interlocutor",
  "ha": "Hausa; Latin orthography; some forms address a man",
  "ig": "Igbo; standard-oriented spelling, regional review needed",
  "ru": "Standard Russian; formal address",
  "tr": "Standard Turkish; farewell to person staying",
  "nl": "Standard Dutch; polite address",
  "pl": "Standard Polish; pan addresses a man",
  "ro": "Standard Romanian; polite address"
};
export const STARTER_SOURCE={keys:STARTER_KEYS,phrases:STARTER_PHRASES,varieties:STARTER_VARIETY};
export const targetStarterMaster=(target:Language)=>starterMaster(target,STARTER_SOURCE);
export const directedStarterLocalisation=(pair:Pair)=>starterLocalisation(pair,STARTER_SOURCE);
export function starterLesson(instruction:unknown,target:unknown){
 const pair=parsePair(instruction,target);if(!pair)return null;const assembled=composeStarter(pair,STARTER_SOURCE);if(!assembled)return null;
 return {id:pairId(pair)+":Pre-A1:starter",version:"starter-v1",pair,level:"Pre-A1" as const,state:"draft" as const,sourceVariety:STARTER_VARIETY[pair.instruction],targetVariety:STARTER_VARIETY[pair.target],activities:assembled.items.map(({master,local})=>({id:pairId(pair)+":"+master.id,concept:master.id,meaning:local.meaning,example:master.targetExample}))};
}
export function checkStarter(pair:Pair,activityId:string,response:unknown):"matches-example"|"retry"|"unavailable"{
 const activity=starterLesson(pair.instruction,pair.target)?.activities.find(a=>a.id===activityId);
 if(!activity||typeof response!=="string"||response.length>160)return "unavailable";
 return response.normalize("NFC")===activity.example.normalize("NFC")?"matches-example":"retry";
}
export function starterSummary(){return {languages:LANGUAGES.length,directedPairs:LANGUAGES.length*(LANGUAGES.length-1),examples:LANGUAGES.length*STARTER_KEYS.length,pairedActivities:LANGUAGES.length*(LANGUAGES.length-1)*STARTER_KEYS.length};}
