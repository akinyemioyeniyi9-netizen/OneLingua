// Original model-authored, unreviewed study extracts. Not complete curricula, translations or level calibration.
import {LEVELS,parsePair,type Language,type Level,type Pair} from "./learning.ts";
import {compose,type Master,type Localisation} from "./production-model.ts";
import {STARTER_VARIETY} from "./multilingual-starters.ts";
type Row=readonly [string,string,string,string,string,string];
export const EXTRACT_VERSION="study-extract-v1";
export const EXTRACT_ROWS:Readonly<Record<Language,readonly Row[]>>={
  "en": [
    [
      "I am here.",
      "We are here.",
      "here",
      "Am agrees with I; are agrees with we.",
      "here",
      "Initial h is normally /h/."
    ],
    [
      "The shop opens at nine.",
      "The shop closes at five.",
      "shop",
      "With the singular subject the shop, the present-tense verbs take -s.",
      "shop",
      "Sh represents /ʃ/."
    ],
    [
      "I missed the bus, so I walked.",
      "I walked because I missed the bus.",
      "bus",
      "So introduces the result; because introduces the reason.",
      "bus",
      "The final s is /s/."
    ],
    [
      "If it rains, we'll meet inside.",
      "If it doesn't rain, we'll meet outside.",
      "rain",
      "The condition uses present tense; the result uses will.",
      "rain",
      "The vowel spelling ai here represents /eɪ/."
    ],
    [
      "Although the plan is costly, it may save time.",
      "The plan is costly, but it may save time.",
      "plan",
      "Although makes a subordinate clause; but coordinates contrasting clauses.",
      "plan",
      "The initial pl contains two consonants."
    ],
    [
      "The results suggest a link.",
      "They do not prove a cause.",
      "results",
      "Suggest expresses a tentative inference; do not prove makes an explicit negative.",
      "cause",
      "The final consonant is /z/."
    ],
    [
      "The claim sounds convincing.",
      "Its assumptions deserve closer examination.",
      "assumption",
      "Its is a possessive determiner; the plural assumptions takes deserve.",
      "assumption",
      "The ending -tion contains /ʃ/."
    ]
  ],
  "fr": [
    [
      "Je suis ici.",
      "Nous sommes ici.",
      "ici",
      "Suis is the first-person singular form of être; sommes is first-person plural.",
      "ici",
      "The c before i represents /s/."
    ],
    [
      "Le magasin ouvre à neuf heures.",
      "Le magasin ferme à cinq heures.",
      "magasin",
      "Le is the masculine singular article; ouvre and ferme are third-person singular.",
      "magasin",
      "The final in represents a nasal vowel /ɛ̃/ in a common reference pronunciation."
    ],
    [
      "J'ai raté le bus, alors j'ai marché.",
      "J'ai marché parce que j'ai raté le bus.",
      "bus",
      "Alors introduces a consequence; parce que introduces its cause.",
      "bus",
      "The final s is pronounced /s/ in this word."
    ],
    [
      "S'il pleut, nous nous retrouverons à l'intérieur.",
      "S'il ne pleut pas, nous nous retrouverons dehors.",
      "pluie",
      "Si is elided before il; the condition uses present and the result future.",
      "pluie",
      "The sequence ui includes the rounded glide /ɥ/."
    ],
    [
      "Bien que le projet soit coûteux, il pourrait faire gagner du temps.",
      "Le projet est coûteux, mais il pourrait faire gagner du temps.",
      "projet",
      "Bien que takes the subjunctive soit; mais introduces a contrast with est.",
      "projet",
      "The j represents /ʒ/."
    ],
    [
      "Les résultats suggèrent un lien.",
      "Ils ne prouvent pas une cause.",
      "résultats",
      "Suggèrent agrees with the plural subject; ne...pas negates prouvent.",
      "cause",
      "The s between vowels is /z/."
    ],
    [
      "L'affirmation paraît convaincante.",
      "Ses présupposés méritent un examen plus approfondi.",
      "présupposé",
      "Ses introduces a plural possessed noun; méritent agrees with the plural subject.",
      "examen",
      "The x in examen is normally /ɡz/."
    ]
  ],
  "es": [
    [
      "Estoy aquí.",
      "Estamos aquí.",
      "aquí",
      "Estoy and estamos are first-person singular and plural forms of estar.",
      "aquí",
      "Qu before i represents /k/."
    ],
    [
      "La tienda abre a las nueve.",
      "La tienda cierra a las cinco.",
      "tienda",
      "Abre and cierra agree with the singular subject la tienda.",
      "tienda",
      "Ie forms a diphthong in tienda."
    ],
    [
      "Perdí el autobús, así que fui a pie.",
      "Fui a pie porque perdí el autobús.",
      "autobús",
      "Así que introduces the consequence; porque introduces the reason.",
      "autobús",
      "The written accent marks final stress."
    ],
    [
      "Si llueve, nos reuniremos dentro.",
      "Si no llueve, nos reuniremos fuera.",
      "lluvia",
      "Si takes present indicative in this condition, followed by a future result.",
      "lluvia",
      "Ll pronunciation varies; many varieties use a y-like consonant."
    ],
    [
      "Aunque el plan es costoso, puede ahorrar tiempo.",
      "El plan es costoso, pero puede ahorrar tiempo.",
      "plan",
      "Aunque introduces a concession; pero joins contrasting clauses.",
      "plan",
      "The pl sequence contains two consonants."
    ],
    [
      "Los resultados sugieren una relación.",
      "No demuestran una causa.",
      "resultados",
      "Sugieren agrees with the plural subject; no precedes the negated verb.",
      "causa",
      "Au forms a diphthong."
    ],
    [
      "La afirmación parece convincente.",
      "Sus supuestos merecen un examen más detenido.",
      "supuesto",
      "Sus agrees in number with supuestos, not with the possessor.",
      "examen",
      "The x in examen generally represents /ks/."
    ]
  ],
  "de": [
    [
      "Ich bin hier.",
      "Wir sind hier.",
      "hier",
      "Bin agrees with ich; sind agrees with wir.",
      "hier",
      "Initial h is normally /h/."
    ],
    [
      "Das Geschäft öffnet um neun.",
      "Das Geschäft schließt um fünf.",
      "Geschäft",
      "Das is neuter singular; the finite verbs agree with Geschäft.",
      "Geschäft",
      "Sch represents /ʃ/."
    ],
    [
      "Ich habe den Bus verpasst, deshalb bin ich zu Fuß gegangen.",
      "Ich bin zu Fuß gegangen, weil ich den Bus verpasst habe.",
      "Bus",
      "Deshalb is followed by the finite verb; weil sends the finite verb to the subordinate clause end.",
      "Bus",
      "The final s is /s/."
    ],
    [
      "Wenn es regnet, treffen wir uns drinnen.",
      "Wenn es nicht regnet, treffen wir uns draußen.",
      "Regen",
      "Wenn introduces a verb-final subordinate clause; the main clause starts with the finite verb.",
      "Regen",
      "The first e in Regen is normally long /eː/."
    ],
    [
      "Obwohl der Plan teuer ist, könnte er Zeit sparen.",
      "Der Plan ist teuer, aber er könnte Zeit sparen.",
      "Plan",
      "Obwohl introduces a verb-final clause; aber connects main clauses.",
      "Plan",
      "The vowel in Plan is long /aː/."
    ],
    [
      "Die Ergebnisse deuten auf einen Zusammenhang hin.",
      "Sie beweisen keine Ursache.",
      "Ergebnisse",
      "Hin is the separable particle of hindeuten; keine negates the noun phrase.",
      "Ursache",
      "Ch after a is generally /x/."
    ],
    [
      "Die Behauptung klingt überzeugend.",
      "Ihre Annahmen verdienen eine genauere Prüfung.",
      "Annahme",
      "Ihre is possessive; Annahmen is plural and takes verdienen.",
      "Prüfung",
      "Ü represents a front rounded vowel, here /yː/."
    ]
  ],
  "pt": [
    [
      "Estou aqui.",
      "Estamos aqui.",
      "aqui",
      "Estou and estamos are first-person forms of estar.",
      "aqui",
      "Qu before i here represents /k/."
    ],
    [
      "A loja abre às nove.",
      "A loja fecha às cinco.",
      "loja",
      "Abre and fecha agree with a loja; às contracts a and as.",
      "loja",
      "J represents /ʒ/."
    ],
    [
      "Perdi o autocarro, por isso fui a pé.",
      "Fui a pé porque perdi o autocarro.",
      "autocarro",
      "Por isso introduces a consequence; porque introduces a reason.",
      "autocarro",
      "Double rr represents a strong r sound, which varies regionally."
    ],
    [
      "Se chover, encontramo-nos lá dentro.",
      "Se não chover, encontramo-nos lá fora.",
      "chuva",
      "Chover is future subjunctive after se in this conditional context.",
      "chuva",
      "Ch represents /ʃ/."
    ],
    [
      "Embora o plano seja dispendioso, pode poupar tempo.",
      "O plano é dispendioso, mas pode poupar tempo.",
      "plano",
      "Embora introduces subjunctive seja; mas contrasts clauses.",
      "plano",
      "Pl contains two initial consonants."
    ],
    [
      "Os resultados sugerem uma ligação.",
      "Não demonstram uma causa.",
      "resultados",
      "Sugerem agrees with os resultados; não precedes the negative verb.",
      "causa",
      "The s between vowels represents /z/."
    ],
    [
      "A afirmação parece convincente.",
      "Os seus pressupostos merecem uma análise mais aprofundada.",
      "pressuposto",
      "Os seus agrees with plural pressupostos; merecem is plural.",
      "afirmação",
      "The spelling ão marks a nasal diphthong."
    ]
  ],
  "it": [
    [
      "Sono qui.",
      "Siamo qui.",
      "qui",
      "Sono and siamo express first-person singular and plural without overt subjects.",
      "qui",
      "Qu represents /kw/."
    ],
    [
      "Il negozio apre alle nove.",
      "Il negozio chiude alle cinque.",
      "negozio",
      "Apre and chiude are singular; alle is a contracted preposition and article.",
      "chiude",
      "Ch before i represents /k/."
    ],
    [
      "Ho perso l'autobus, quindi sono andato a piedi.",
      "Sono andato a piedi perché ho perso l'autobus.",
      "autobus",
      "Quindi signals result; perché signals reason. Andato uses masculine agreement in this example.",
      "perché",
      "The final accented é marks stress and a close e vowel."
    ],
    [
      "Se piove, ci incontreremo dentro.",
      "Se non piove, ci incontreremo fuori.",
      "pioggia",
      "Se introduces a present indicative condition; incontreremo is future.",
      "pioggia",
      "Ggi before a marks the doubled affricate /dʒ/."
    ],
    [
      "Benché il piano sia costoso, potrebbe far risparmiare tempo.",
      "Il piano è costoso, ma potrebbe far risparmiare tempo.",
      "piano",
      "Benché takes the subjunctive sia; ma joins clauses.",
      "piano",
      "Pi before a contains a y-like glide."
    ],
    [
      "I risultati suggeriscono un legame.",
      "Non dimostrano una causa.",
      "risultati",
      "Suggeriscono agrees with the plural results; non precedes the negated verb.",
      "causa",
      "Au is a vowel sequence pronounced as a diphthong here."
    ],
    [
      "L'affermazione sembra convincente.",
      "I suoi presupposti meritano un esame più approfondito.",
      "presupposto",
      "I suoi agrees with plural presupposti; meritano is plural.",
      "affermazione",
      "Double ff indicates a longer consonant."
    ]
  ],
  "zh": [
    [
      "我在这里。",
      "我们在这里。",
      "这里",
      "们 makes the pronoun 我 plural; 在这里 stays unchanged.",
      "这里",
      "The zh initial in 这 is retroflex in standard Mandarin."
    ],
    [
      "商店九点开门。",
      "商店五点关门。",
      "商店",
      "The time expression precedes the verb; 开门 and 关门 contrast opening and closing.",
      "商店",
      "商 shāng has first tone; 店 diàn has fourth tone."
    ],
    [
      "我没赶上公交车，所以走路去了。",
      "因为没赶上公交车，我走路去了。",
      "公交车",
      "所以 introduces the result; 因为 introduces the cause.",
      "公交车",
      "车 chē has first tone."
    ],
    [
      "如果下雨，我们就在室内见面。",
      "如果不下雨，我们就在室外见面。",
      "雨",
      "如果 introduces the condition, 就 introduces its result; 不 marks negation.",
      "雨",
      "雨 yǔ has third tone in isolation."
    ],
    [
      "虽然这个计划成本很高，但可能节省时间。",
      "这个计划成本很高，但可能节省时间。",
      "计划",
      "虽然...但 frames a concession; 但 alone connects contrasting clauses.",
      "计划",
      "计 jì and 划 huà both have fourth tone here."
    ],
    [
      "结果表明可能存在联系。",
      "这些结果并不能证明因果关系。",
      "结果",
      "可能 expresses possibility; 并不能 strengthens the negative assertion.",
      "因果",
      "因 yīn has first tone; 果 guǒ has third tone in isolation."
    ],
    [
      "这个说法听起来很有说服力。",
      "它的前提假设值得进一步审查。",
      "假设",
      "它的 marks possession; 值得 precedes the action of examining.",
      "假设",
      "假 jiǎ has third tone; 设 shè has fourth tone."
    ]
  ],
  "ja": [
    [
      "私はここにいます。",
      "私たちはここにいます。",
      "ここ",
      "たち pluralises 私; に marks location with います.",
      "ここ",
      "Each こ is a mora with a k onset."
    ],
    [
      "店は九時に開きます。",
      "店は五時に閉まります。",
      "店",
      "は marks the topic; に marks the time; the verbs use polite -ます.",
      "店",
      "店 in this context is みせ, two morae."
    ],
    [
      "バスに乗り遅れたので、歩いて行きました。",
      "バスに乗り遅れたから、歩いて行きました。",
      "バス",
      "ので and から both introduce reasons; the examples differ in connective choice, not meaning.",
      "バス",
      "バス consists of ba and su, two morae."
    ],
    [
      "雨が降ったら、屋内で会いましょう。",
      "雨が降らなかったら、屋外で会いましょう。",
      "雨",
      "-たら forms a conditional; the negative is 降らなかったら.",
      "雨",
      "雨 is あめ; pitch accent varies by dialect."
    ],
    [
      "計画は費用がかかるものの、時間を節約できるかもしれません。",
      "計画は費用がかかりますが、時間を節約できるかもしれません。",
      "計画",
      "ものの and が mark concession or contrast; かもしれません expresses possibility.",
      "計画",
      "けいかく is four morae, including the long vowel spelling けい."
    ],
    [
      "結果は関連性を示唆しています。",
      "因果関係を証明しているわけではありません。",
      "結果",
      "わけではありません limits or denies an inference; it is not simple verb negation.",
      "結果",
      "けっか contains a small っ, marking a consonant timing unit."
    ],
    [
      "その主張は説得力があるように聞こえます。",
      "その前提には、より綿密な検討が必要です。",
      "前提",
      "ように qualifies the appearance of persuasiveness; には frames the topic of scrutiny.",
      "前提",
      "ぜんてい has four morae; ん counts as one."
    ]
  ],
  "ko": [
    [
      "저는 여기에 있어요.",
      "저희는 여기에 있어요.",
      "여기",
      "저희 is a humble plural pronoun; 는 marks the topic and 에 location.",
      "여기",
      "여 begins with a y-like glide."
    ],
    [
      "가게는 아홉 시에 열어요.",
      "가게는 다섯 시에 닫아요.",
      "가게",
      "는 marks topic; 에 follows the time expression; -어요 marks polite speech.",
      "가게",
      "ㄱ has context-dependent voicing; the two positions need not sound identical."
    ],
    [
      "버스를 놓쳐서 걸어갔어요.",
      "버스를 놓쳤기 때문에 걸어갔어요.",
      "버스",
      "-어서 and -기 때문에 both connect the reason to the consequence.",
      "버스",
      "ㅓ and ㅡ represent different vowel qualities."
    ],
    [
      "비가 오면 실내에서 만나요.",
      "비가 오지 않으면 밖에서 만나요.",
      "비",
      "-면 makes a condition; -지 않으면 is its negated form.",
      "비",
      "ㅂ is a plain stop, with context-dependent realization."
    ],
    [
      "계획에 비용이 많이 들기는 하지만 시간을 절약할 수 있어요.",
      "계획에 비용이 많이 들지만 시간을 절약할 수 있어요.",
      "계획",
      "-기는 하지만 emphasises concession; -지만 marks contrast.",
      "계획",
      "Final ㄱ in 획 is a syllable-final stop."
    ],
    [
      "결과는 연관성이 있음을 시사합니다.",
      "그러나 인과관계를 입증하지는 못합니다.",
      "결과",
      "-음을 nominalises a proposition; -지는 못합니다 limits the claim.",
      "결과",
      "결 ends in ㄹ, a syllable-final lateral."
    ],
    [
      "그 주장은 설득력 있게 들립니다.",
      "그 전제는 더 면밀히 검토할 필요가 있습니다.",
      "전제",
      "-게 makes an adverbial expression; -ㄹ 필요가 있다 expresses need.",
      "전제",
      "ㅈ is an affricate; its realization depends on position."
    ]
  ],
  "ar": [
    [
      "أنا هنا.",
      "نحن هنا.",
      "هنا",
      "أنا is singular and نحن plural; the locative هنا remains unchanged.",
      "هنا",
      "The initial ه is /h/, distinct from ح."
    ],
    [
      "يفتح المتجر الساعة التاسعة.",
      "يغلق المتجر الساعة الخامسة.",
      "متجر",
      "The verbs differ in meaning but both agree with the masculine singular المتجر.",
      "متجر",
      "ج has regional realizations; /dʒ/ is one standard reference."
    ],
    [
      "فاتتني الحافلة، لذلك ذهبت مشيًا.",
      "ذهبت مشيًا لأن الحافلة فاتتني.",
      "حافلة",
      "لذلك introduces a result; لأن introduces the reason.",
      "حافلة",
      "ح represents a pharyngeal consonant /ħ/."
    ],
    [
      "إذا هطل المطر، سنلتقي في الداخل.",
      "إذا لم يهطل المطر، سنلتقي في الخارج.",
      "مطر",
      "إذا introduces the condition; لم negates a following jussive imperfect verb.",
      "مطر",
      "ط represents an emphatic consonant."
    ],
    [
      "على الرغم من أن الخطة مكلفة، فقد توفر الوقت.",
      "الخطة مكلفة، لكنها قد توفر الوقت.",
      "خطة",
      "على الرغم من أن frames concession; لكن introduces contrast.",
      "خطة",
      "خ represents a velar or uvular fricative; ط is emphatic."
    ],
    [
      "تشير النتائج إلى وجود صلة.",
      "لكنها لا تثبت وجود علاقة سببية.",
      "نتائج",
      "تشير agrees with a nonhuman plural subject using feminine singular agreement; لا negates تثبت.",
      "صلة",
      "ص is an emphatic sibilant."
    ],
    [
      "يبدو الادعاء مقنعًا.",
      "لكن افتراضاته تستحق تمحيصًا أدق.",
      "افتراض",
      "يبدو agrees with the masculine subject الادعاء; افتراضاته includes a possessive suffix.",
      "افتراض",
      "ض is an emphatic consonant; its realization varies."
    ]
  ],
  "hi": [
    [
      "मैं यहाँ हूँ।",
      "हम यहाँ हैं।",
      "यहाँ",
      "मैं and हम take हूँ and हैं respectively.",
      "यहाँ",
      "The chandrabindu marks nasalisation of the vowel."
    ],
    [
      "दुकान नौ बजे खुलती है।",
      "दुकान पाँच बजे बंद होती है।",
      "दुकान",
      "खुलती and होती agree with feminine singular दुकान.",
      "दुकान",
      "द is a dental stop, distinct from retroflex ड."
    ],
    [
      "मेरी बस छूट गई, इसलिए मैं पैदल गया।",
      "मैं पैदल गया क्योंकि मेरी बस छूट गई।",
      "बस",
      "इसलिए introduces the result; क्योंकि introduces the cause. गया is masculine here.",
      "छूट",
      "छ is an aspirated affricate."
    ],
    [
      "अगर बारिश हुई, तो हम अंदर मिलेंगे।",
      "अगर बारिश नहीं हुई, तो हम बाहर मिलेंगे।",
      "बारिश",
      "अगर introduces the condition; तो introduces the result and नहीं negates the condition.",
      "बारिश",
      "श represents /ʃ/ in a standard reference."
    ],
    [
      "हालाँकि योजना महँगी है, इससे समय बच सकता है।",
      "योजना महँगी है, लेकिन इससे समय बच सकता है।",
      "योजना",
      "हालाँकि introduces a concession; लेकिन connects contrasting clauses.",
      "योजना",
      "ज is an affricate, normally /dʒ/."
    ],
    [
      "नतीजे किसी संबंध का संकेत देते हैं।",
      "वे किसी कारण को सिद्ध नहीं करते।",
      "नतीजे",
      "देते हैं agrees with plural नतीजे; नहीं negates करते.",
      "संबंध",
      "The written अनुस्वार represents a nasal sound in context."
    ],
    [
      "दावा विश्वसनीय लगता है।",
      "उसकी मान्यताओं की और बारीकी से जाँच होनी चाहिए।",
      "मान्यता",
      "उसकी agrees with the possessed phrase; चाहिए expresses a recommendation.",
      "जाँच",
      "The chandrabindu indicates nasalisation."
    ]
  ],
  "yo": [
    [
      "Mo wà níbí.",
      "A wà níbí.",
      "níbí",
      "Mo refers to the speaker; A refers to a group including the speaker.",
      "níbí",
      "The acute marks high tone; unmarked vowels in standard tone notation have mid tone."
    ],
    [
      "Ilé ìtajà náà máa ń ṣí ní aago mẹ́sàn-án.",
      "Ilé ìtajà náà máa ń tì ní aago márùn-ún.",
      "ìtajà",
      "Máa ń expresses habitual action; ṣí and tì contrast opening and closing.",
      "ṣí",
      "Ṣ represents /ʃ/, distinct from s."
    ],
    [
      "Mo pàdánù ọkọ̀ akérò, nítorí náà mo rìn lọ.",
      "Mo rìn lọ nítorí pé mo pàdánù ọkọ̀ akérò.",
      "ọkọ̀ akérò",
      "Nítorí náà introduces a result; nítorí pé introduces a reason.",
      "ọkọ̀",
      "Ọ marks an open-mid back vowel distinct from o; grave marks low tone."
    ],
    [
      "Tí òjò bá rọ̀, a ó pàdé nínú ilé.",
      "Tí òjò kò bá rọ̀, a ó pàdé níta.",
      "òjò",
      "Tí...bá frames a condition; kò negates it; ó marks futurity here.",
      "òjò",
      "Both grave accents mark low tones."
    ],
    [
      "Bí ó tilẹ̀ jẹ́ pé ètò náà náwó púpọ̀, ó lè dín àkókò kù.",
      "Ètò náà náwó púpọ̀, ṣùgbọ́n ó lè dín àkókò kù.",
      "ètò",
      "Bí ó tilẹ̀ jẹ́ pé introduces concession; ṣùgbọ́n introduces contrast.",
      "ètò",
      "Both grave accents in ètò mark low tones."
    ],
    [
      "Àwọn àbájáde náà fi hàn pé ìbáṣepọ̀ kan lè wà.",
      "Wọn kò fi ìdí ohun tó fa á múlẹ̀.",
      "àbájáde",
      "Àwọn marks plurality; kò introduces negation.",
      "àbájáde",
      "Tone marks distinguish low à from high á."
    ],
    [
      "Ọ̀rọ̀ tí a sọ náà dà bí ohun tó ṣeé gbàgbọ́.",
      "Ó yẹ kí a túbọ̀ ṣàyẹ̀wò àwọn ohun tí a gbà pé ó jẹ́ òótọ́.",
      "àyẹ̀wò",
      "Tí introduces a relative clause; ó yẹ kí introduces an appropriate or necessary action.",
      "àyẹ̀wò",
      "Ẹ and e are distinct vowel letters; ẹ̀ carries low tone."
    ]
  ],
  "sw": [
    [
      "Niko hapa.",
      "Tuko hapa.",
      "hapa",
      "Ni- and tu- mark first-person singular and plural in these locative forms.",
      "hapa",
      "H represents /h/."
    ],
    [
      "Duka linafunguliwa saa tatu asubuhi.",
      "Duka linafungwa saa kumi na moja jioni.",
      "duka",
      "Li- agrees with duka; the passive forms contrast opening and closing. The customary Swahili clock here means 09:00 and 17:00.",
      "duka",
      "D is a voiced stop."
    ],
    [
      "Nilikosa basi, kwa hiyo nilitembea kwa miguu.",
      "Nilitembea kwa miguu kwa sababu nilikosa basi.",
      "basi",
      "Ni-li- marks first-person singular past; kwa hiyo signals result and kwa sababu reason.",
      "basi",
      "The vowels a and i have distinct qualities."
    ],
    [
      "Mvua ikinyesha, tutakutana ndani.",
      "Mvua isiponyesha, tutakutana nje.",
      "mvua",
      "-ki- introduces the condition; -sipo- its negative form; tu-ta- marks future plural.",
      "mvua",
      "Mv- contains a nasal and a voiced fricative."
    ],
    [
      "Ingawa mpango huo ni wa gharama kubwa, unaweza kuokoa muda.",
      "Mpango huo ni wa gharama kubwa, lakini unaweza kuokoa muda.",
      "mpango",
      "Ingawa introduces concession; lakini coordinates contrast; u- agrees with mpango.",
      "mpango",
      "Mp- begins with a nasal-plus-stop sequence."
    ],
    [
      "Matokeo yanaashiria uhusiano.",
      "Hayathibitishi sababu.",
      "matokeo",
      "Ya- agrees with matokeo; haya- marks the negative subject form.",
      "sababu",
      "Both b sounds are voiced stops in a standard reference."
    ],
    [
      "Dai hilo linaonekana kushawishi.",
      "Dhana zinazolitegemeza zinahitaji uchunguzi wa kina zaidi.",
      "dhana",
      "Hilo agrees with dai; zi- agrees with plural dhana in this context.",
      "dhana",
      "Dh may represent /ð/ in careful speech; realization varies."
    ]
  ],
  "ha": [
    [
      "Ina nan.",
      "Muna nan.",
      "nan",
      "Ina and muna mark first-person singular and plural in this locative construction.",
      "nan",
      "The initial n is a nasal consonant."
    ],
    [
      "Shagon yana buɗewa da ƙarfe tara.",
      "Shagon yana rufewa da ƙarfe biyar.",
      "shago",
      "Yana agrees with masculine singular shagon; the two verbal forms contrast opening and closing.",
      "buɗewa",
      "Ɗ represents an implosive consonant distinct from d."
    ],
    [
      "Na rasa motar bas, saboda haka na yi tafiya a ƙafa.",
      "Na yi tafiya a ƙafa saboda na rasa motar bas.",
      "bas",
      "Na marks first-person completed action; saboda haka indicates consequence, saboda reason.",
      "ƙafa",
      "Ƙ represents a glottalised consonant, distinct from k."
    ],
    [
      "Idan aka yi ruwan sama, za mu haɗu a ciki.",
      "Idan ba a yi ruwan sama ba, za mu haɗu a waje.",
      "ruwan sama",
      "Idan introduces a condition; ba...ba negates it; za mu marks first-person plural future.",
      "haɗu",
      "Ɗ is distinct from d in standard Hausa."
    ],
    [
      "Ko da yake shirin yana da tsada, zai iya rage lokacin da ake kashewa.",
      "Shirin yana da tsada, amma zai iya rage lokacin da ake kashewa.",
      "shiri",
      "Ko da yake introduces concession; amma contrasts clauses.",
      "shiri",
      "Sh represents /ʃ/."
    ],
    [
      "Sakamakon ya nuna yiwuwar akwai alaƙa.",
      "Bai tabbatar da dalili ba.",
      "sakamako",
      "Ya is a masculine subject marker; bai...ba marks negative completed action.",
      "alaƙa",
      "The letter ƙ is distinct from k."
    ],
    [
      "Da'awar tana kama da abin da zai iya gamsarwa.",
      "Abubuwan da aka ɗauka a matsayin gaskiya suna buƙatar ƙarin bincike.",
      "da'awa",
      "Tana agrees with feminine da'awar; suna agrees with plural abubuwa.",
      "da'awa",
      "The apostrophe separates vowels at a glottal boundary in this word."
    ]
  ],
  "ig": [
    [
      "Anọ m ebe a.",
      "Anyị nọ ebe a.",
      "ebe a",
      "M marks the singular speaker; anyị is the plural subject pronoun.",
      "nọ",
      "Ọ marks a distinct vowel from o."
    ],
    [
      "Ụlọ ahịa na-emeghe n'elekere itoolu.",
      "Ụlọ ahịa na-emechi n'elekere ise.",
      "ụlọ ahịa",
      "Na- marks ongoing or habitual action in these forms; -meghe and -mechi contrast open and close.",
      "ụlọ",
      "Ụ and ọ have underdots distinguishing them from u and o."
    ],
    [
      "Ụgbọ bọs hapụrụ m, ya mere m ji ụkwụ gaa.",
      "M ji ụkwụ gaa n'ihi na ụgbọ bọs hapụrụ m.",
      "bọs",
      "Ya mere introduces a consequence; n'ihi na introduces the reason.",
      "ụkwụ",
      "Kw is a labialised consonant sequence in standard-oriented spelling."
    ],
    [
      "Ọ bụrụ na mmiri ezoo, anyị ga-ezukọ n'ime ụlọ.",
      "Ọ bụrụ na mmiri ezoghị, anyị ga-ezukọ n'èzí.",
      "mmiri",
      "Ọ bụrụ na introduces a condition; ga- marks the future.",
      "mmiri",
      "Initial mm includes a sustained or syllabic nasal in standard-oriented pronunciation."
    ],
    [
      "Ọ bụ ezie na atụmatụ ahụ dị oke ọnụ, ọ nwere ike ịzọpụta oge.",
      "Atụmatụ ahụ dị oke ọnụ, mana ọ nwere ike ịzọpụta oge.",
      "atụmatụ",
      "Ọ bụ ezie na frames a concession; mana joins contrasting clauses.",
      "atụmatụ",
      "Ụ and u are distinct written vowel qualities; tone is also important."
    ],
    [
      "Nsonaazụ ahụ na-egosi na njikọ nwere ike ịdị.",
      "Ha anaghị egosi kpọmkwem ihe kpatara ya.",
      "nsonaazụ",
      "Na-egosi expresses showing; anaghị negates the action in the second sentence.",
      "njikọ",
      "J is generally an affricate in standard-oriented Igbo."
    ],
    [
      "Nkwupụta ahụ yiri ihe na-ekwenye mmadụ.",
      "Ihe ndị e chere na ha bụ eziokwu kwesịrị ka e nyochaa ha nke ọma karị.",
      "nkwupụta",
      "Ndị marks plural association; kwesịrị ka introduces a recommended action.",
      "nkwupụta",
      "Kw is distinct from plain k; ụ is distinct from u."
    ]
  ],
  "ru": [
    [
      "Я здесь.",
      "Мы здесь.",
      "здесь",
      "Present-tense быть is omitted in these locative statements; я contrasts with мы.",
      "здесь",
      "The soft sign indicates palatalisation of the preceding consonant."
    ],
    [
      "Магазин открывается в девять.",
      "Магазин закрывается в пять.",
      "магазин",
      "Открывается and закрывается are third-person singular reflexive forms.",
      "магазин",
      "The stress is on the final syllable."
    ],
    [
      "Я опоздал на автобус, поэтому пошёл пешком.",
      "Я пошёл пешком, потому что опоздал на автобус.",
      "автобус",
      "Поэтому introduces the consequence; потому что introduces the reason. Past forms here are masculine.",
      "автобус",
      "Stress falls on the vowel у in автобус."
    ],
    [
      "Если пойдёт дождь, мы встретимся в помещении.",
      "Если дождя не будет, мы встретимся на улице.",
      "дождь",
      "Если introduces a condition; дождя is genitive with the negative existential не будет.",
      "дождь",
      "The final ь marks softness; final consonants undergo devoicing in standard speech."
    ],
    [
      "Хотя план дорогостоящий, он может сэкономить время.",
      "План дорогостоящий, но он может сэкономить время.",
      "план",
      "Хотя introduces concession; но coordinates contrast.",
      "план",
      "Пл begins with two consonants."
    ],
    [
      "Результаты указывают на возможную связь.",
      "Они не доказывают причинно-следственную связь.",
      "результат",
      "Указывают and доказывают agree with plural subjects; не marks negation.",
      "связь",
      "The final voiced consonant is normally devoiced; ь marks softness."
    ],
    [
      "Утверждение звучит убедительно.",
      "Его предпосылки заслуживают более тщательного анализа.",
      "предпосылка",
      "Его is an invariant possessive here; заслуживают agrees with plural предпосылки.",
      "утверждение",
      "Ж is generally a hard consonant in standard Russian."
    ]
  ],
  "tr": [
    [
      "Buradayım.",
      "Buradayız.",
      "burada",
      "-yım marks first-person singular and -yız first-person plural after a vowel.",
      "burada",
      "The written u represents a rounded back vowel."
    ],
    [
      "Dükkân saat dokuzda açılıyor.",
      "Dükkân saat beşte kapanıyor.",
      "dükkân",
      "-da and -te mark time location with consonant and vowel harmony; -ıyor expresses ongoing action.",
      "dükkân",
      "Ü is a front rounded vowel."
    ],
    [
      "Otobüsü kaçırdım, bu yüzden yürüdüm.",
      "Otobüsü kaçırdığım için yürüdüm.",
      "otobüs",
      "Bu yüzden introduces result; -dığım için nominalises a reason with person marking.",
      "otobüs",
      "Ü contrasts with back rounded u."
    ],
    [
      "Yağmur yağarsa içeride buluşacağız.",
      "Yağmur yağmazsa dışarıda buluşacağız.",
      "yağmur",
      "-arsa introduces the condition; -mazsa is negative conditional; -acağız is future.",
      "yağmur",
      "Ğ often lengthens or links surrounding vowels rather than acting as a hard g."
    ],
    [
      "Plan maliyetli olsa da zaman kazandırabilir.",
      "Plan maliyetli, ama zaman kazandırabilir.",
      "plan",
      "Olsa da introduces concession; ama coordinates contrast; -abilir expresses possibility.",
      "plan",
      "Pl is an initial consonant cluster in this loanword."
    ],
    [
      "Sonuçlar bir bağlantı olabileceğini gösteriyor.",
      "Bir neden olduğunu kanıtlamıyor.",
      "sonuç",
      "-lar pluralises; -abileceğini embeds a possible proposition; -mıyor negates the verb.",
      "sonuç",
      "Ç represents /tʃ/."
    ],
    [
      "İddia ikna edici görünüyor.",
      "Dayandığı varsayımlar daha yakından incelenmeli.",
      "varsayım",
      "-dığı forms an attributive clause; -meli expresses necessity.",
      "varsayım",
      "Dotless ı represents an unrounded back vowel."
    ]
  ],
  "nl": [
    [
      "Ik ben hier.",
      "Wij zijn hier.",
      "hier",
      "Ben agrees with ik; zijn agrees with wij.",
      "hier",
      "Initial h is normally /h/."
    ],
    [
      "De winkel gaat om negen uur open.",
      "De winkel gaat om vijf uur dicht.",
      "winkel",
      "Gaat agrees with singular winkel; open and dicht distinguish states.",
      "winkel",
      "W has a variable labial realization, often /ʋ/ in the Netherlands."
    ],
    [
      "Ik miste de bus, dus ging ik lopen.",
      "Ik ging lopen omdat ik de bus miste.",
      "bus",
      "Dus can introduce the result with inversion; omdat introduces a verb-final subordinate clause.",
      "bus",
      "U in bus is generally /ʏ/ in standard Dutch."
    ],
    [
      "Als het regent, spreken we binnen af.",
      "Als het niet regent, spreken we buiten af.",
      "regen",
      "Als introduces the verb-final condition; af is the separable particle of afspreken.",
      "regen",
      "G varies regionally between velar and uvular fricative realizations."
    ],
    [
      "Hoewel het plan duur is, kan het tijd besparen.",
      "Het plan is duur, maar het kan tijd besparen.",
      "plan",
      "Hoewel introduces a verb-final clause; maar connects main clauses.",
      "plan",
      "Pl contains two initial consonants."
    ],
    [
      "De resultaten wijzen op een mogelijk verband.",
      "Ze bewijzen geen oorzakelijk verband.",
      "resultaten",
      "Wijzen and bewijzen agree with plural results; geen negates the noun phrase.",
      "oorzaak",
      "Oo represents a long o vowel."
    ],
    [
      "De bewering klinkt overtuigend.",
      "De aannames erachter verdienen nader onderzoek.",
      "aanname",
      "Aannames is plural and takes verdienen; erachter refers to what underlies the claim.",
      "aanname",
      "Aa represents a long vowel in the first syllable."
    ]
  ],
  "pl": [
    [
      "Jestem tutaj.",
      "Jesteśmy tutaj.",
      "tutaj",
      "Jestem and jesteśmy express first-person singular and plural.",
      "tutaj",
      "J represents a y-like glide /j/."
    ],
    [
      "Sklep otwiera się o dziewiątej.",
      "Sklep zamyka się o piątej.",
      "sklep",
      "Się forms the reflexive opening/closing expressions; o introduces time.",
      "sklep",
      "The sk cluster contains two consonants."
    ],
    [
      "Spóźniłem się na autobus, więc poszedłem pieszo.",
      "Poszedłem pieszo, ponieważ spóźniłem się na autobus.",
      "autobus",
      "Więc introduces result; ponieważ introduces reason. The past forms here are masculine.",
      "pieszo",
      "Sz represents a retroflex-like postalveolar fricative."
    ],
    [
      "Jeśli będzie padać, spotkamy się w środku.",
      "Jeśli nie będzie padać, spotkamy się na zewnątrz.",
      "deszcz",
      "Jeśli introduces a condition; nie negates the verb; spotkamy is future.",
      "deszcz",
      "Szcz combines two consonant sounds."
    ],
    [
      "Chociaż plan jest kosztowny, może zaoszczędzić czas.",
      "Plan jest kosztowny, ale może zaoszczędzić czas.",
      "plan",
      "Chociaż introduces concession; ale connects contrast.",
      "czas",
      "Cz represents an affricate distinct from c."
    ],
    [
      "Wyniki wskazują na możliwy związek.",
      "Nie dowodzą związku przyczynowego.",
      "wyniki",
      "Wskazują agrees with plural wyniki; the negative dowodzą construction takes genitive związku.",
      "związek",
      "Ą marks a nasal vowel or nasal sequence depending on context."
    ],
    [
      "Twierdzenie brzmi przekonująco.",
      "Założenia, na których się opiera, wymagają dokładniejszej analizy.",
      "założenie",
      "Na których begins a relative clause; wymagają governs a genitive complement.",
      "założenie",
      "Ł is normally /w/ in modern standard Polish."
    ]
  ],
  "ro": [
    [
      "Sunt aici.",
      "Suntem aici.",
      "aici",
      "Sunt and suntem mark singular and plural first person in these examples.",
      "aici",
      "C before i represents an affricate /tʃ/."
    ],
    [
      "Magazinul se deschide la nouă.",
      "Magazinul se închide la cinci.",
      "magazin",
      "The definite article is suffixed in magazinul; se marks the reflexive forms.",
      "deschide",
      "Ch before i represents /k/."
    ],
    [
      "Am pierdut autobuzul, așa că am mers pe jos.",
      "Am mers pe jos pentru că am pierdut autobuzul.",
      "autobuz",
      "Așa că introduces result; pentru că introduces reason; -ul marks definiteness.",
      "așa",
      "Ș represents /ʃ/."
    ],
    [
      "Dacă plouă, ne vom întâlni înăuntru.",
      "Dacă nu plouă, ne vom întâlni afară.",
      "ploaie",
      "Dacă introduces a condition; nu negates; vom marks first-person plural future.",
      "ploaie",
      "Oa forms a diphthong in this word."
    ],
    [
      "Deși planul este costisitor, ar putea economisi timp.",
      "Planul este costisitor, dar ar putea economisi timp.",
      "plan",
      "Deși introduces concession; dar connects contrasting clauses; ar putea expresses possibility.",
      "plan",
      "Pl contains two initial consonants."
    ],
    [
      "Rezultatele sugerează existența unei legături.",
      "Ele nu dovedesc existența unei cauze.",
      "rezultat",
      "Sugerează and dovedesc agree with plural results; unei introduces a genitive singular noun phrase.",
      "cauză",
      "Z represents /z/; ă is a central vowel."
    ],
    [
      "Afirmația pare convingătoare.",
      "Ipotezele pe care se bazează merită o analiză mai atentă.",
      "ipoteză",
      "Pe care introduces the relative clause; merită agrees with plural ipotezele.",
      "afirmație",
      "Ț represents /ts/."
    ]
  ]
};
export const FOUNDATION_READING:Readonly<Record<Language,readonly [string,string,string,string]>>={
  "en": [
    "Who is here in the second sentence?",
    "We.",
    "When does the shop open?",
    "At nine."
  ],
  "fr": [
    "Qui est ici dans la deuxième phrase ?",
    "Nous.",
    "À quelle heure le magasin ouvre-t-il ?",
    "À neuf heures."
  ],
  "es": [
    "¿Quién está aquí en la segunda frase?",
    "Nosotros.",
    "¿A qué hora abre la tienda?",
    "A las nueve."
  ],
  "de": [
    "Wer ist im zweiten Satz hier?",
    "Wir.",
    "Um wie viel Uhr öffnet das Geschäft?",
    "Um neun."
  ],
  "pt": [
    "Quem está aqui na segunda frase?",
    "Nós.",
    "A que horas abre a loja?",
    "Às nove."
  ],
  "it": [
    "Chi è qui nella seconda frase?",
    "Noi.",
    "A che ora apre il negozio?",
    "Alle nove."
  ],
  "zh": [
    "第二句话里谁在这里？",
    "我们。",
    "商店几点开门？",
    "九点。"
  ],
  "ja": [
    "二つ目の文では誰がここにいますか。",
    "私たちです。",
    "店は何時に開きますか。",
    "九時です。"
  ],
  "ko": [
    "두 번째 문장에서는 누가 여기에 있어요?",
    "저희요.",
    "가게는 몇 시에 열어요?",
    "아홉 시에요."
  ],
  "ar": [
    "من هنا في الجملة الثانية؟",
    "نحن.",
    "متى يفتح المتجر؟",
    "الساعة التاسعة."
  ],
  "hi": [
    "दूसरे वाक्य में यहाँ कौन है?",
    "हम।",
    "दुकान कितने बजे खुलती है?",
    "नौ बजे।"
  ],
  "yo": [
    "Ta ni ó wà níbí nínú gbólóhùn kejì?",
    "Àwa.",
    "Aago mélòó ni ilé ìtajà náà máa ń ṣí?",
    "Aago mẹ́sàn-án."
  ],
  "sw": [
    "Ni nani walioko hapa katika sentensi ya pili?",
    "Sisi.",
    "Duka linafunguliwa saa ngapi?",
    "Saa tatu asubuhi."
  ],
  "ha": [
    "Waɗanne ne suke nan a jumla ta biyu?",
    "Mu.",
    "Da ƙarfe nawa shagon yake buɗewa?",
    "Da ƙarfe tara."
  ],
  "ig": [
    "Ole ndị nọ ebe a n'ahịrịokwu nke abụọ?",
    "Anyị.",
    "Kedu oge ụlọ ahịa na-emeghe?",
    "N'elekere itoolu."
  ],
  "ru": [
    "Кто здесь во втором предложении?",
    "Мы.",
    "Во сколько открывается магазин?",
    "В девять."
  ],
  "tr": [
    "İkinci cümlede kim burada?",
    "Biz.",
    "Dükkân saat kaçta açılıyor?",
    "Saat dokuzda."
  ],
  "nl": [
    "Wie zijn hier in de tweede zin?",
    "Wij.",
    "Hoe laat gaat de winkel open?",
    "Om negen uur."
  ],
  "pl": [
    "Kto jest tutaj w drugim zdaniu?",
    "My.",
    "O której otwiera się sklep?",
    "O dziewiątej."
  ],
  "ro": [
    "Cine este aici în a doua propoziție?",
    "Noi.",
    "La ce oră se deschide magazinul?",
    "La nouă."
  ]
};
function row(language:Language,level:Level):Row {const index=LEVELS.indexOf(level);if(index<0)throw Error("Unknown study level");return EXTRACT_ROWS[language][index];}
export function extractMaster(target:Language,level:Level):Master {
 const r=row(target,level);
 return {target,level,version:EXTRACT_VERSION,variety:STARTER_VARIETY[target],referenceRefs:[],items:[
 {id:"study-expression-1",lessonId:"study-extract",section:"linguistic-range",descriptorIds:[],targetExample:r[0],context:"Original parallel scenario; draft only",rightsRef:"original model-authored draft; review pending",tasks:[]},
 {id:"study-expression-2",lessonId:"study-extract",section:"grammar",descriptorIds:[],targetExample:r[1],context:"Original contrasting example; draft only",rightsRef:"original model-authored draft; review pending",tasks:[]},
 {id:"study-word",lessonId:"study-extract",section:"vocabulary",descriptorIds:[],targetExample:r[2],context:"Original contextual vocabulary; draft only",rightsRef:"original model-authored draft; review pending",tasks:[]},
 {id:"study-sound",lessonId:"study-extract",section:"phonology",descriptorIds:[],targetExample:r[4],context:"Written sound observation; not an assessed speech task",rightsRef:"original model-authored draft; review pending",tasks:[]}
 ]};
}
export function extractLocalisation(pair:Pair,level:Level):Localisation {
 const r=row(pair.instruction,level),t=row(pair.target,level);
 // Grammar/sound editorial notes are explicitly English; no implicit translation or validated equivalence.
 return {pair,level,masterVersion:EXTRACT_VERSION,version:EXTRACT_VERSION,items:[
 {itemId:"study-expression-1",meaning:r[0],explanation:"",contrastiveNote:"",accessibleAlternative:"",taskInstructions:[]},
 {itemId:"study-expression-2",meaning:r[1],explanation:t[3],contrastiveNote:"",accessibleAlternative:"",taskInstructions:[]},
 {itemId:"study-word",meaning:r[2],explanation:"",contrastiveNote:"",accessibleAlternative:"",taskInstructions:[]},
 {itemId:"study-sound",meaning:r[0],explanation:t[5],contrastiveNote:"",accessibleAlternative:"",taskInstructions:[]}
 ]};
}
export function studyExtract(instruction:unknown,target:unknown,level:Level){
 const pair=parsePair(instruction,target);if(!pair||!LEVELS.includes(level))return null;
 const assembled=compose(extractMaster(pair.target,level),extractLocalisation(pair,level));if(!assembled)return null;
 const r=row(pair.target,level),l=row(pair.instruction,level);
 const [first,second,word,sound]=assembled.items;
 return {pair,level,version:EXTRACT_VERSION,first:{target:first.master.targetExample,meaning:first.local.meaning},second:{target:second.master.targetExample,meaning:second.local.meaning},word:{target:word.master.targetExample,meaning:word.local.meaning},grammarNote:r[3],sound:{target:sound.master.targetExample,note:r[5]},reading:level==="Pre-A1"||level==="A1"?{passage:r[0]+" "+r[1],translation:l[0]+" "+l[1],question:FOUNDATION_READING[pair.instruction][level==="Pre-A1"?0:2],answer:FOUNDATION_READING[pair.instruction][level==="Pre-A1"?1:3]}:null};
}
