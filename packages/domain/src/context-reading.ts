// Original fictional messages; model-drafted, not qualified or validated CEFR coverage.
import {parsePair,type Language,type Pair} from "./learning.ts";
import {compose,type Master,type Localisation} from "./production-model.ts";
import {STARTER_VARIETY} from "./multilingual-starters.ts";
export const READING_KEYS=["library-notice","delayed-train"] as const;
type Row=readonly [passage:string,question:string,modelAnswer:string];
export const READING_TEXT:Readonly<Record<Language,readonly [Row,Row]>>={
  "en": [
    [
      "The library is closed on Monday. It opens on Tuesday at ten. Bring your library card if you want to borrow a book.",
      "When does the library open again?",
      "Tuesday at ten."
    ],
    [
      "Hi, Sam. Our train is late, so we'll meet at the café at three instead of two. See you there!",
      "What time will they meet at the café?",
      "At three."
    ]
  ],
  "fr": [
    [
      "La bibliothèque est fermée le lundi. Elle ouvre le mardi à dix heures. Apportez votre carte de bibliothèque si vous voulez emprunter un livre.",
      "Quand la bibliothèque ouvre-t-elle de nouveau ?",
      "Mardi à dix heures."
    ],
    [
      "Salut Sam ! Notre train est en retard, alors on se retrouve au café à trois heures au lieu de deux. À tout à l'heure !",
      "À quelle heure vont-ils se retrouver au café ?",
      "À trois heures."
    ]
  ],
  "es": [
    [
      "La biblioteca está cerrada el lunes. Abre el martes a las diez. Trae tu carné de la biblioteca si quieres sacar un libro.",
      "¿Cuándo vuelve a abrir la biblioteca?",
      "El martes a las diez."
    ],
    [
      "¡Hola, Sam! Nuestro tren lleva retraso, así que nos vemos en el café a las tres en vez de a las dos. ¡Hasta luego!",
      "¿A qué hora se encontrarán en el café?",
      "A las tres."
    ]
  ],
  "de": [
    [
      "Die Bibliothek ist am Montag geschlossen. Sie öffnet am Dienstag um zehn Uhr. Bring deinen Bibliotheksausweis mit, wenn du ein Buch ausleihen möchtest.",
      "Wann öffnet die Bibliothek wieder?",
      "Am Dienstag um zehn Uhr."
    ],
    [
      "Hallo Sam! Unser Zug hat Verspätung. Deshalb treffen wir uns um drei statt um zwei im Café. Bis dann!",
      "Um wie viel Uhr treffen sie sich im Café?",
      "Um drei Uhr."
    ]
  ],
  "pt": [
    [
      "A biblioteca está fechada na segunda-feira. Abre na terça-feira às dez. Traz o teu cartão da biblioteca se quiseres requisitar um livro.",
      "Quando volta a abrir a biblioteca?",
      "Na terça-feira às dez."
    ],
    [
      "Olá, Sam! O nosso comboio está atrasado, por isso encontramo-nos no café às três em vez das duas. Até já!",
      "A que horas se vão encontrar no café?",
      "Às três."
    ]
  ],
  "it": [
    [
      "La biblioteca è chiusa il lunedì. Apre il martedì alle dieci. Porta la tessera della biblioteca se vuoi prendere un libro in prestito.",
      "Quando riapre la biblioteca?",
      "Martedì alle dieci."
    ],
    [
      "Ciao Sam! Il nostro treno è in ritardo, quindi ci vediamo al bar alle tre invece che alle due. A dopo!",
      "A che ora si incontreranno al bar?",
      "Alle tre."
    ]
  ],
  "zh": [
    [
      "图书馆周一闭馆，周二上午十点开门。如果你想借书，请带上借书证。",
      "图书馆什么时候重新开门？",
      "周二上午十点。"
    ],
    [
      "萨姆，你好！我们的火车晚点了，所以我们三点在咖啡馆见面，不是两点。到时候见！",
      "他们几点在咖啡馆见面？",
      "三点。"
    ]
  ],
  "ja": [
    [
      "図書館は月曜日は休みです。火曜日の午前十時に開きます。本を借りたい人は図書館のカードを持ってきてください。",
      "図書館はいつまた開きますか。",
      "火曜日の午前十時です。"
    ],
    [
      "サム、こんにちは！電車が遅れているので、カフェで二時ではなく三時に会いましょう。また後で！",
      "二人は何時にカフェで会いますか。",
      "三時です。"
    ]
  ],
  "ko": [
    [
      "도서관은 월요일에 문을 닫습니다. 화요일 오전 열 시에 다시 엽니다. 책을 빌리고 싶으면 도서관 카드를 가져오세요.",
      "도서관은 언제 다시 문을 엽니까?",
      "화요일 오전 열 시입니다."
    ],
    [
      "샘, 안녕! 우리 기차가 늦어서 카페에서 두 시 대신 세 시에 만나자. 이따 봐!",
      "두 사람은 카페에서 몇 시에 만납니까?",
      "세 시입니다."
    ]
  ],
  "ar": [
    [
      "المكتبة مغلقة يوم الاثنين. تفتح يوم الثلاثاء الساعة العاشرة صباحًا. أحضر بطاقة المكتبة إذا أردت استعارة كتاب.",
      "متى تفتح المكتبة من جديد؟",
      "يوم الثلاثاء الساعة العاشرة صباحًا."
    ],
    [
      "مرحبًا سام! قطارنا متأخر، لذا سنلتقي في المقهى الساعة الثالثة بدلًا من الثانية. إلى اللقاء!",
      "في أي ساعة سيلتقيان في المقهى؟",
      "الساعة الثالثة."
    ]
  ],
  "hi": [
    [
      "पुस्तकालय सोमवार को बंद रहता है। यह मंगलवार को सुबह दस बजे खुलता है। अगर आप कोई किताब उधार लेना चाहते हैं, तो अपना पुस्तकालय कार्ड लाएँ।",
      "पुस्तकालय फिर कब खुलेगा?",
      "मंगलवार को सुबह दस बजे।"
    ],
    [
      "नमस्ते सैम! हमारी ट्रेन देर से आ रही है, इसलिए हम कैफ़े में दो बजे के बजाय तीन बजे मिलेंगे। फिर मिलते हैं!",
      "वे कैफ़े में कितने बजे मिलेंगे?",
      "तीन बजे।"
    ]
  ],
  "yo": [
    [
      "Ilé ìkàwé kò ṣí ní ọjọ́ Ajé. Ó máa ṣí ní aago mẹ́wàá òwúrọ̀ ọjọ́ Ìṣẹ́gun. Mú káàdì ilé ìkàwé rẹ wá bí o bá fẹ́ yá ìwé.",
      "Ìgbà wo ni ilé ìkàwé máa tún ṣí?",
      "Ọjọ́ Ìṣẹ́gun ní aago mẹ́wàá òwúrọ̀."
    ],
    [
      "Báwo ni, Sam! Ọkọ̀ ojú irin wa ti pẹ́, nítorí náà a ó pàdé ní ilé kọfí ní aago mẹ́ta dípò aago méjì. A ó rí ara wa!",
      "Aago mélòó ni wọ́n máa pàdé ní ilé kọfí?",
      "Aago mẹ́ta."
    ]
  ],
  "sw": [
    [
      "Maktaba imefungwa siku ya Jumatatu. Itafunguliwa Jumanne saa nne asubuhi. Leta kadi yako ya maktaba kama unataka kuazima kitabu.",
      "Maktaba itafunguliwa tena lini?",
      "Jumanne saa nne asubuhi."
    ],
    [
      "Habari Sam! Treni yetu imechelewa, kwa hiyo tutakutana kwenye mkahawa saa tisa alasiri badala ya saa nane. Tuonane!",
      "Watakutana kwenye mkahawa saa ngapi?",
      "Saa tisa alasiri."
    ]
  ],
  "ha": [
    [
      "An rufe ɗakin karatu ranar Litinin. Za a buɗe shi ranar Talata da ƙarfe goma na safe. Ka kawo katin ɗakin karatu idan kana son aron littafi.",
      "Yaushe za a sake buɗe ɗakin karatu?",
      "Ranar Talata da ƙarfe goma na safe."
    ],
    [
      "Sannu Sam! Jirgin ƙasanmu ya yi jinkiri, saboda haka za mu haɗu a gidan shan kofi da ƙarfe uku maimakon ƙarfe biyu. Sai an jima!",
      "Da ƙarfe nawa za su haɗu a gidan shan kofi?",
      "Da ƙarfe uku."
    ]
  ],
  "ig": [
    [
      "A na-emechi ọ́bá akwụkwọ na Mọnde. Ọ ga-emepe na Tuzdee n'elekere iri nke ụtụtụ. Weta kaadị ọ́bá akwụkwọ gị ma ọ bụrụ na ị chọrọ ibiri akwụkwọ.",
      "Olee mgbe ọ́bá akwụkwọ ga-emepe ọzọ?",
      "Na Tuzdee n'elekere iri nke ụtụtụ."
    ],
    [
      "Ndewo Sam! Ụgbọ oloko anyị egbuola oge, ya mere anyị ga-ezute n'ụlọ kọfị n'elekere atọ kama elekere abụọ. Ka anyị hụ ọzọ!",
      "N'elekere ole ka ha ga-ezute n'ụlọ kọfị?",
      "N'elekere atọ."
    ]
  ],
  "ru": [
    [
      "Библиотека закрыта в понедельник. Она откроется во вторник в десять утра. Возьмите читательский билет, если хотите взять книгу.",
      "Когда библиотека снова откроется?",
      "Во вторник в десять утра."
    ],
    [
      "Привет, Сэм! Наш поезд опаздывает, поэтому встретимся в кафе в три, а не в два. До встречи!",
      "Во сколько они встретятся в кафе?",
      "В три часа."
    ]
  ],
  "tr": [
    [
      "Kütüphane pazartesi günü kapalı. Salı günü saat onda açılıyor. Kitap ödünç almak istiyorsanız kütüphane kartınızı getirin.",
      "Kütüphane ne zaman yeniden açılıyor?",
      "Salı günü saat onda."
    ],
    [
      "Merhaba Sam! Trenimiz gecikti, bu yüzden kafede saat iki yerine üçte buluşalım. Görüşürüz!",
      "Kafede saat kaçta buluşacaklar?",
      "Saat üçte."
    ]
  ],
  "nl": [
    [
      "De bibliotheek is maandag gesloten. Dinsdag gaat ze om tien uur open. Neem je bibliotheekpas mee als je een boek wilt lenen.",
      "Wanneer gaat de bibliotheek weer open?",
      "Dinsdag om tien uur."
    ],
    [
      "Hoi Sam! Onze trein heeft vertraging, dus we spreken om drie uur in het café af in plaats van om twee uur. Tot straks!",
      "Hoe laat spreken ze af in het café?",
      "Om drie uur."
    ]
  ],
  "pl": [
    [
      "Biblioteka jest zamknięta w poniedziałek. Otwiera się we wtorek o dziesiątej rano. Weź kartę biblioteczną, jeśli chcesz wypożyczyć książkę.",
      "Kiedy biblioteka znów będzie otwarta?",
      "We wtorek o dziesiątej rano."
    ],
    [
      "Cześć, Sam! Nasz pociąg się spóźnia, więc spotkamy się w kawiarni o trzeciej zamiast o drugiej. Do zobaczenia!",
      "O której godzinie spotkają się w kawiarni?",
      "O trzeciej."
    ]
  ],
  "ro": [
    [
      "Biblioteca este închisă luni. Se deschide marți la ora zece dimineața. Adu permisul de bibliotecă dacă vrei să împrumuți o carte.",
      "Când se deschide din nou biblioteca?",
      "Marți la ora zece dimineața."
    ],
    [
      "Salut, Sam! Trenul nostru are întârziere, așa că ne întâlnim la cafenea la ora trei în loc de două. Pe curând!",
      "La ce oră se întâlnesc la cafenea?",
      "La ora trei."
    ]
  ]
};
const version="reading-v1";
export function readingMaster(target:Language):Master {
 return {target,level:"A2",version,variety:STARTER_VARIETY[target],referenceRefs:[],items:READING_KEYS.map((id,i)=>({id,lessonId:id,section:"reading",descriptorIds:[],targetExample:READING_TEXT[target][i][0],context:"Original fictional notice or message; draft language-specific review pending",rightsRef:"original draft; provenance review pending",tasks:[{id:id+":practice",stage:"practice",mode:"text",stimulus:READING_TEXT[target][i][0],criteria:"Guided factual comprehension; no credit"}]}))};
}
export function readingLocalisation(pair:Pair):Localisation{
 return {pair,level:"A2",masterVersion:version,version,items:READING_KEYS.map((id,i)=>({itemId:id,meaning:READING_TEXT[pair.instruction][i][0],explanation:"",contrastiveNote:"",accessibleAlternative:"",taskInstructions:[{taskId:id+":practice",text:READING_TEXT[pair.instruction][i][1],feedback:READING_TEXT[pair.instruction][i][2]}]}))};
}
export function readingLesson(instruction:unknown,target:unknown){
 const pair=parsePair(instruction,target);if(!pair)return null;
 const assembled=compose(readingMaster(pair.target),readingLocalisation(pair));if(!assembled)return null;
 return {pair,version,items:assembled.items.map(({master,local})=>({id:master.id,passage:master.targetExample,translation:local.meaning,question:local.taskInstructions[0].text,modelAnswer:local.taskInstructions[0].feedback}))};
}
