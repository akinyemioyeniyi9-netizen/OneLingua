// Original unreviewed A1 candidate utterances, not validated descriptor coverage.
// Context: polite everyday requests; station refers to rail station where specified.
import {parsePair,pairId,type Language,type Pair} from "./learning.ts";
import {STARTER_VARIETY} from "./multilingual-starters.ts";
import {starterMaster,starterLocalisation,composeStarter} from "./starter-production.ts";
export const EVERYDAY_KEYS=["station","price","help","understanding","water","time"] as const;
export const EVERYDAY_PHRASES:Readonly<Record<Language,readonly string[]>>={
  "en": [
    "Where is the station?",
    "How much does this cost?",
    "I need help.",
    "I don't understand.",
    "I'd like some water, please.",
    "What time is it?"
  ],
  "fr": [
    "Où est la gare ?",
    "Combien ça coûte ?",
    "J'ai besoin d'aide.",
    "Je ne comprends pas.",
    "Je voudrais de l'eau, s'il vous plaît.",
    "Quelle heure est-il ?"
  ],
  "es": [
    "¿Dónde está la estación?",
    "¿Cuánto cuesta esto?",
    "Necesito ayuda.",
    "No entiendo.",
    "Quisiera agua, por favor.",
    "¿Qué hora es?"
  ],
  "de": [
    "Wo ist der Bahnhof?",
    "Wie viel kostet das?",
    "Ich brauche Hilfe.",
    "Ich verstehe das nicht.",
    "Ich hätte gern etwas Wasser, bitte.",
    "Wie spät ist es?"
  ],
  "pt": [
    "Onde fica a estação?",
    "Quanto custa isto?",
    "Preciso de ajuda.",
    "Não entendo.",
    "Queria um pouco de água, por favor.",
    "Que horas são?"
  ],
  "it": [
    "Dov'è la stazione?",
    "Quanto costa questo?",
    "Ho bisogno di aiuto.",
    "Non capisco.",
    "Vorrei dell'acqua, per favore.",
    "Che ore sono?"
  ],
  "zh": [
    "车站在哪里？",
    "这个多少钱？",
    "我需要帮助。",
    "我不明白。",
    "请给我一些水。",
    "现在几点了？"
  ],
  "ja": [
    "駅はどこですか。",
    "これはいくらですか。",
    "助けが必要です。",
    "わかりません。",
    "お水をお願いします。",
    "今何時ですか。"
  ],
  "ko": [
    "역이 어디예요?",
    "이거 얼마예요?",
    "도움이 필요해요.",
    "이해하지 못했어요.",
    "물 좀 주세요.",
    "지금 몇 시예요?"
  ],
  "ar": [
    "أين المحطة؟",
    "كم سعر هذا؟",
    "أحتاج إلى المساعدة.",
    "لا أفهم.",
    "أريد بعض الماء، من فضلك.",
    "كم الساعة الآن؟"
  ],
  "hi": [
    "स्टेशन कहाँ है?",
    "इसकी कीमत कितनी है?",
    "मुझे मदद चाहिए।",
    "मुझे समझ नहीं आया।",
    "कृपया मुझे थोड़ा पानी दीजिए।",
    "अभी कितने बजे हैं?"
  ],
  "yo": [
    "Ibo ni ibùdó ọkọ̀ ojú irin wà?",
    "Èló ni èyí?",
    "Mo nílò ìrànlọ́wọ́.",
    "Mi ò lóye.",
    "Ẹ jọ̀ọ́, mo fẹ́ omi díẹ̀.",
    "Aago mélòó ni?"
  ],
  "sw": [
    "Kituo cha treni kiko wapi?",
    "Hii inagharimu kiasi gani?",
    "Nahitaji msaada.",
    "Sielewi.",
    "Naomba maji.",
    "Saa ngapi sasa?"
  ],
  "ha": [
    "Ina tashar jirgin ƙasa take?",
    "Nawa ne wannan?",
    "Ina buƙatar taimako.",
    "Ban gane ba.",
    "Don Allah, ina son ruwa.",
    "Ƙarfe nawa ne yanzu?"
  ],
  "ig": [
    "Ebee ka ọdụ ụgbọ oloko dị?",
    "Ego ole ka nke a bụ?",
    "Achọrọ m enyemaka.",
    "Aghọtaghị m.",
    "Biko, achọrọ m obere mmiri.",
    "Oge ole ka ọ bụ ugbu a?"
  ],
  "ru": [
    "Где вокзал?",
    "Сколько это стоит?",
    "Мне нужна помощь.",
    "Я не понимаю.",
    "Мне бы воды, пожалуйста.",
    "Который час?"
  ],
  "tr": [
    "Tren istasyonu nerede?",
    "Bu ne kadar?",
    "Yardıma ihtiyacım var.",
    "Anlamıyorum.",
    "Biraz su alabilir miyim, lütfen?",
    "Saat kaç?"
  ],
  "nl": [
    "Waar is het station?",
    "Hoeveel kost dit?",
    "Ik heb hulp nodig.",
    "Ik begrijp het niet.",
    "Ik wil graag wat water, alstublieft.",
    "Hoe laat is het?"
  ],
  "pl": [
    "Gdzie jest dworzec?",
    "Ile to kosztuje?",
    "Potrzebuję pomocy.",
    "Nie rozumiem.",
    "Poproszę trochę wody.",
    "Która jest godzina?"
  ],
  "ro": [
    "Unde este gara?",
    "Cât costă asta?",
    "Am nevoie de ajutor.",
    "Nu înțeleg.",
    "Aș dori puțină apă, vă rog.",
    "Cât este ceasul?"
  ]
};
const source={keys:EVERYDAY_KEYS,phrases:EVERYDAY_PHRASES,varieties:STARTER_VARIETY,level:"A1" as const,version:"everyday-v1",lessonId:"everyday-requests"};
export const everydayMaster=(target:Language)=>starterMaster(target,source);
export const everydayLocalisation=(pair:Pair)=>starterLocalisation(pair,source);
export function everydayLesson(instruction:unknown,target:unknown){
 const pair=parsePair(instruction,target);if(!pair)return null;
 const assembled=composeStarter(pair,source);if(!assembled)return null;
 return {id:pairId(pair)+":A1:everyday",version:source.version,pair,level:"A1" as const,state:"draft" as const,sourceVariety:STARTER_VARIETY[pair.instruction],targetVariety:STARTER_VARIETY[pair.target],activities:assembled.items.map(({master,local})=>({id:pairId(pair)+":"+master.id,concept:master.id,meaning:local.meaning,example:master.targetExample}))};
}
