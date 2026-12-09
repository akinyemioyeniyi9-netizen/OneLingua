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
// B1 candidate: original community scenario; multilingual drafts require qualified review.
export const B1_READING_TEXT:Readonly<Record<Language,Row>>={
  "en": [
    "When our community garden first opened, most volunteers came on Saturdays. People who worked at weekends could rarely take part. At a meeting, we decided to try one evening session each week. We will keep the Saturday sessions as well and review attendance after a month. If the evening sessions are useful, we will continue them.",
    "Why did the group decide to introduce evening sessions, and how will it decide whether to keep them?",
    "To include people who work at weekends; it will review attendance after a month."
  ],
  "fr": [
    "À l'ouverture de notre jardin partagé, la plupart des bénévoles venaient le samedi. Les personnes qui travaillaient le week-end pouvaient rarement participer. Lors d'une réunion, nous avons décidé d'essayer une séance en soirée chaque semaine. Nous garderons aussi les séances du samedi et ferons le point sur la fréquentation au bout d'un mois. Si les séances du soir sont utiles, nous les maintiendrons.",
    "Pourquoi le groupe a-t-il décidé d'organiser des séances en soirée et comment décidera-t-il de les maintenir ?",
    "Pour permettre aux personnes qui travaillent le week-end de participer ; il examinera la fréquentation au bout d'un mois."
  ],
  "es": [
    "Cuando abrió nuestro huerto comunitario, la mayoría de los voluntarios venía los sábados. Quienes trabajaban los fines de semana apenas podían participar. En una reunión decidimos probar una sesión por la tarde cada semana. Mantendremos también las sesiones del sábado y revisaremos la asistencia al cabo de un mes. Si las sesiones de tarde resultan útiles, las mantendremos.",
    "¿Por qué decidió el grupo introducir sesiones por la tarde y cómo decidirá si las mantiene?",
    "Para incluir a quienes trabajan los fines de semana; revisará la asistencia al cabo de un mes."
  ],
  "de": [
    "Als unser Gemeinschaftsgarten eröffnet wurde, kamen die meisten Freiwilligen samstags. Menschen, die am Wochenende arbeiteten, konnten selten mitmachen. Bei einem Treffen beschlossen wir, jede Woche einen Termin am Abend auszuprobieren. Die Samstagstermine bleiben bestehen, und nach einem Monat prüfen wir, wie viele Menschen teilgenommen haben. Wenn die Abendtermine sinnvoll sind, behalten wir sie bei.",
    "Warum hat die Gruppe Abendtermine eingeführt, und wie entscheidet sie, ob sie diese beibehält?",
    "Damit auch Menschen mit Wochenendarbeit mitmachen können; nach einem Monat prüft sie die Teilnehmerzahlen."
  ],
  "pt": [
    "Quando a nossa horta comunitária abriu, a maioria dos voluntários vinha aos sábados. Quem trabalhava ao fim de semana raramente podia participar. Numa reunião, decidimos experimentar uma sessão ao fim do dia por semana. Vamos manter as sessões de sábado e avaliar a participação ao fim de um mês. Se as sessões ao fim do dia forem úteis, vamos mantê-las.",
    "Por que razão decidiu o grupo introduzir sessões ao fim do dia e como decidirá se as mantém?",
    "Para incluir quem trabalha ao fim de semana; avaliará a participação ao fim de um mês."
  ],
  "it": [
    "Quando è stato aperto il nostro orto comunitario, la maggior parte dei volontari veniva il sabato. Chi lavorava nel fine settimana raramente poteva partecipare. Durante una riunione abbiamo deciso di provare un incontro serale ogni settimana. Manterremo anche gli incontri del sabato e controlleremo la partecipazione dopo un mese. Se gli incontri serali saranno utili, continueremo a organizzarli.",
    "Perché il gruppo ha deciso di introdurre incontri serali e come deciderà se mantenerli?",
    "Per coinvolgere chi lavora nel fine settimana; controllerà la partecipazione dopo un mese."
  ],
  "zh": [
    "我们的社区菜园刚开放时，大多数志愿者都在星期六来。周末上班的人很少有机会参加。开会时，我们决定试行每周一次的晚间活动。星期六的活动也会保留，一个月后再看看参加人数。如果晚间活动有帮助，我们就继续举办。",
    "小组为什么决定增加晚间活动？他们将如何决定是否继续举办？",
    "为了让周末上班的人也能参加；一个月后会检查参加情况。"
  ],
  "ja": [
    "地域の共同菜園ができたばかりの頃、ボランティアの多くは土曜日に来ていました。週末に働く人はなかなか参加できませんでした。そこで会議を開き、毎週一回、夜の活動を試すことにしました。土曜日の活動も続け、一か月後に参加状況を確認します。夜の活動が役に立つようなら、今後も続けます。",
    "グループはなぜ夜の活動を始めることにしましたか。また、続けるかどうかをどう判断しますか。",
    "週末に働く人も参加できるようにするためです。一か月後に参加状況を確認します。"
  ],
  "ko": [
    "우리 공동체 텃밭이 처음 문을 열었을 때 자원봉사자 대부분은 토요일에 왔습니다. 주말에 일하는 사람들은 좀처럼 참여할 수 없었습니다. 회의에서 매주 한 번 저녁 활동을 시범적으로 운영하기로 했습니다. 토요일 활동도 유지하고 한 달 뒤 참여 현황을 살펴볼 것입니다. 저녁 활동이 도움이 된다면 계속 운영할 계획입니다.",
    "모임은 왜 저녁 활동을 시작하기로 했으며, 계속할지는 어떻게 결정할 것입니까?",
    "주말에 일하는 사람도 참여할 수 있도록 하기 위해서입니다. 한 달 뒤 참여 현황을 살펴볼 것입니다."
  ],
  "ar": [
    "عندما افتتحت حديقتنا المجتمعية، كان معظم المتطوعين يأتون يوم السبت. ونادراً ما كان من يعملون في عطلة نهاية الأسبوع يستطيعون المشاركة. قررنا في اجتماع أن نجرب نشاطاً مسائياً مرة كل أسبوع. سنواصل أنشطة السبت أيضاً ونراجع عدد المشاركين بعد شهر. وإذا كانت الأنشطة المسائية مفيدة، فسنستمر فيها.",
    "لماذا قررت المجموعة تنظيم أنشطة مسائية، وكيف ستقرر ما إذا كانت ستواصلها؟",
    "لإتاحة المشاركة لمن يعملون في عطلة نهاية الأسبوع؛ وستراجع عدد المشاركين بعد شهر."
  ],
  "hi": [
    "जब हमारा सामुदायिक बगीचा पहली बार खुला, तो अधिकतर स्वयंसेवक शनिवार को आते थे। सप्ताहांत में काम करने वाले लोग बहुत कम भाग ले पाते थे। एक बैठक में हमने तय किया कि हर सप्ताह एक शाम का सत्र आज़माएँगे। शनिवार के सत्र भी जारी रहेंगे और एक महीने बाद हम उपस्थिति की समीक्षा करेंगे। यदि शाम के सत्र उपयोगी रहे, तो उन्हें जारी रखेंगे।",
    "समूह ने शाम के सत्र शुरू करने का निर्णय क्यों लिया और वह कैसे तय करेगा कि उन्हें जारी रखना है या नहीं?",
    "ताकि सप्ताहांत में काम करने वाले लोग भी भाग ले सकें; एक महीने बाद उपस्थिति की समीक्षा होगी।"
  ],
  "yo": [
    "Nígbà tí a kọ́kọ́ ṣí ọgbà àdúgbò wa, ọ̀pọ̀ àwọn olùyọ̀ǹda ara ẹni máa ń wá ní ọjọ́ Àbámẹ́ta. Ó ṣòro fún àwọn tó ń ṣiṣẹ́ ní òpin ọ̀sẹ̀ láti kópa. Ní ìpàdé kan, a pinnu láti dán ìpàdé iṣẹ́ alẹ́ wò lẹ́ẹ̀kan lọ́sẹ̀. A ó tún máa ṣiṣẹ́ ní Àbámẹ́ta, a ó sì wo bí àwọn ènìyàn ṣe ń kópa lẹ́yìn oṣù kan. Bí ìpàdé alẹ́ bá wúlò, a ó tẹ̀ síwájú pẹ̀lú rẹ̀.",
    "Kí nìdí tí ẹgbẹ́ náà fi pinnu láti bẹ̀rẹ̀ iṣẹ́ alẹ́, báwo ni yóò sì ṣe pinnu bóyá yóò tẹ̀ síwájú?",
    "Kí àwọn tó ń ṣiṣẹ́ ní òpin ọ̀sẹ̀ lè kópa; lẹ́yìn oṣù kan, ẹgbẹ́ náà yóò wo bí àwọn ènìyàn ṣe ń kópa."
  ],
  "sw": [
    "Bustani yetu ya jamii ilipofunguliwa, wajitoleaji wengi walikuja Jumamosi. Watu waliofanya kazi mwishoni mwa wiki hawakuweza kushiriki mara nyingi. Katika mkutano tuliamua kujaribu kipindi kimoja cha jioni kila wiki. Tutaendelea pia na vipindi vya Jumamosi na kutathmini ushiriki baada ya mwezi mmoja. Ikiwa vipindi vya jioni vitakuwa na manufaa, tutaendelea navyo.",
    "Kwa nini kikundi kiliamua kuanzisha vipindi vya jioni, na kitaamuaje kama viendelee?",
    "Ili watu wanaofanya kazi mwishoni mwa wiki waweze kushiriki; kitatathmini ushiriki baada ya mwezi mmoja."
  ],
  "ha": [
    "Lokacin da aka buɗe lambun al'ummarmu, yawancin masu aikin sa kai suna zuwa ranar Asabar. Masu aiki a ƙarshen mako ba kasafai suke samun damar shiga ba. A wani taro mun yanke shawarar gwada zaman aiki da yamma sau ɗaya a mako. Za mu ci gaba da zaman Asabar, sannan mu duba yawan masu halarta bayan wata guda. Idan zaman yamma yana da amfani, za mu ci gaba da shi.",
    "Me ya sa ƙungiyar ta yanke shawarar fara zaman yamma, kuma ta yaya za ta yanke shawarar ko za a ci gaba?",
    "Domin masu aiki a ƙarshen mako su samu damar shiga; za ta duba yawan masu halarta bayan wata guda."
  ],
  "ig": [
    "Mgbe e meghere ubi obodo anyị, ọtụtụ ndị ọrụ afọ ofufo na-abịa na Satọdee. Ndị na-arụ ọrụ na ngwụcha izu anaghị enwekarị ohere isonye. Na nzukọ, anyị kpebiri ịnwale otu oge ọrụ na mgbede kwa izu. Anyị ga-aga n'ihu na ọrụ Satọdee ma lelee ọnụ ọgụgụ ndị sonyere mgbe otu ọnwa gachara. Ọ bụrụ na oge mgbede bara uru, anyị ga-aga n'ihu na ya.",
    "Gịnị mere otu ahụ ji kpebie ịmalite oge ọrụ mgbede, oleekwa otú ha ga-esi kpebie ma ha ga-aga n'ihu na ya?",
    "Ka ndị na-arụ ọrụ na ngwụcha izu nwee ohere isonye; ha ga-elele ọnụ ọgụgụ ndị sonyere mgbe otu ọnwa gachara."
  ],
  "ru": [
    "Когда открылся наш общественный сад, большинство волонтёров приходили по субботам. Люди, работавшие по выходным, редко могли участвовать. На собрании мы решили попробовать проводить одну вечернюю встречу в неделю. Субботние встречи тоже сохранятся, а через месяц мы оценим посещаемость. Если вечерние встречи окажутся полезными, мы продолжим их проводить.",
    "Почему группа решила организовать вечерние встречи и как она решит, стоит ли их продолжать?",
    "Чтобы люди, работающие по выходным, тоже могли участвовать; через месяц группа оценит посещаемость."
  ],
  "tr": [
    "Mahalle bahçemiz ilk açıldığında gönüllülerin çoğu cumartesi günleri geliyordu. Hafta sonu çalışanlar ise pek katılamıyordu. Bir toplantıda her hafta bir akşam etkinliği denemeye karar verdik. Cumartesi etkinliklerini de sürdürecek ve bir ay sonra katılımı değerlendireceğiz. Akşam etkinlikleri faydalı olursa bunlara devam edeceğiz.",
    "Grup neden akşam etkinlikleri düzenlemeye karar verdi ve bunları sürdürüp sürdürmeyeceğine nasıl karar verecek?",
    "Hafta sonu çalışanların da katılabilmesi için; bir ay sonra katılımı değerlendirecek."
  ],
  "nl": [
    "Toen onze buurttuin net open was, kwamen de meeste vrijwilligers op zaterdag. Mensen die in het weekend werkten, konden zelden meedoen. Tijdens een vergadering besloten we elke week één avondbijeenkomst uit te proberen. De zaterdagbijeenkomsten blijven bestaan en na een maand bekijken we de opkomst. Als de avondbijeenkomsten nuttig blijken, gaan we ermee door.",
    "Waarom besloot de groep avondbijeenkomsten te organiseren en hoe bepaalt zij of die doorgaan?",
    "Zodat mensen die in het weekend werken ook kunnen meedoen; na een maand bekijkt de groep de opkomst."
  ],
  "pl": [
    "Kiedy otwarto nasz ogród społeczny, większość wolontariuszy przychodziła w soboty. Osoby pracujące w weekendy rzadko mogły wziąć udział. Na spotkaniu postanowiliśmy wypróbować jedne zajęcia wieczorne w tygodniu. Zachowamy również zajęcia sobotnie, a po miesiącu sprawdzimy frekwencję. Jeśli zajęcia wieczorne okażą się przydatne, będziemy je kontynuować.",
    "Dlaczego grupa zdecydowała się wprowadzić zajęcia wieczorne i jak zdecyduje, czy je kontynuować?",
    "Aby osoby pracujące w weekendy również mogły uczestniczyć; po miesiącu grupa sprawdzi frekwencję."
  ],
  "ro": [
    "Când s-a deschis grădina noastră comunitară, majoritatea voluntarilor veneau sâmbăta. Persoanele care lucrau în weekend rareori puteau participa. La o întâlnire am hotărât să încercăm o activitate de seară în fiecare săptămână. Vom păstra și activitățile de sâmbătă, iar după o lună vom evalua participarea. Dacă activitățile de seară se dovedesc utile, le vom continua.",
    "De ce a hotărât grupul să introducă activități de seară și cum va decide dacă le continuă?",
    "Pentru ca persoanele care lucrează în weekend să poată participa; grupul va evalua participarea după o lună."
  ]
};
// Original advanced reading scenarios, not independently level-calibrated.
export const ADVANCED_READING_TEXT:Readonly<Record<Language,readonly [Row,Row,Row]>>={
  "en": [
    [
      "The council proposes converting a disused car park into a market. Supporters expect more customers for nearby shops, while residents fear additional noise. A six-month pilot would test demand before permanent construction, but temporary stalls might not attract the same traders as a permanent market.",
      "What limitation of the pilot should the council consider?",
      "Temporary stalls may attract different traders, so the pilot may not predict permanent demand accurately."
    ],
    [
      "The museum describes its new digital collection as an expansion of public access. That claim is persuasive only if access means more than availability: inaccessible interfaces, uncertain image rights and uneven internet connections may reproduce barriers the project ostensibly removes. Evaluation must therefore distinguish reach from meaningful participation.",
      "What distinction underpins the author's criticism?",
      "Making material available is not equivalent to enabling meaningful participation; practical barriers can persist."
    ],
    [
      "The committee's report is remarkably unanimous, provided one overlooks the footnotes in which every contested assumption is quietly qualified. Its apparent consensus may reflect not agreement about the policy, but agreement that postponing the disagreement is institutionally convenient. The recommendation is less a resolution than a carefully worded truce.",
      "How does the author undermine the report's apparent unanimity?",
      "Through irony and the contrast between unanimous presentation and qualified assumptions, suggesting a tactical truce rather than substantive agreement."
    ]
  ],
  "fr": [
    [
      "La municipalité propose de transformer un parking désaffecté en marché. Les commerçants voisins espèrent attirer davantage de clients, tandis que les riverains redoutent le bruit. Une expérimentation de six mois permettrait d'évaluer la demande, mais des stands provisoires pourraient attirer des vendeurs différents de ceux d'un marché permanent.",
      "Quelle limite de l'expérimentation la municipalité doit-elle prendre en compte ?",
      "Les stands provisoires pourraient attirer d'autres vendeurs ; l'essai ne prédit donc pas nécessairement la demande à long terme."
    ],
    [
      "Le musée présente sa collection numérique comme un élargissement de l'accès public. Cette affirmation n'est convaincante que si l'accès dépasse la simple disponibilité : interfaces inadaptées, droits d'image incertains et connexions inégales peuvent recréer les obstacles que le projet prétend supprimer. L'évaluation doit distinguer la diffusion de la participation effective.",
      "Sur quelle distinction repose la critique ?",
      "La mise à disposition ne garantit pas une participation effective ; des obstacles pratiques peuvent subsister."
    ],
    [
      "Le rapport du comité est d'une unanimité remarquable, pour peu que l'on néglige les notes où chaque hypothèse litigieuse est discrètement nuancée. Le consensus apparent traduit peut-être moins un accord sur la politique qu'une volonté commune d'en différer la contestation. La recommandation tient davantage de la trêve savamment formulée que de la résolution.",
      "Comment l'auteur remet-il en cause l'unanimité apparente ?",
      "Par l'ironie et le contraste avec les réserves, il suggère une trêve tactique plutôt qu'un accord de fond."
    ]
  ],
  "es": [
    [
      "El ayuntamiento propone convertir un aparcamiento en desuso en un mercado. Los comercios cercanos esperan más clientes, mientras los vecinos temen el ruido. Una prueba de seis meses permitiría evaluar la demanda, pero los puestos provisionales podrían atraer a vendedores distintos de los de un mercado permanente.",
      "¿Qué limitación de la prueba debería considerar el ayuntamiento?",
      "Los puestos provisionales pueden atraer a otros vendedores, por lo que la prueba quizá no prediga bien la demanda permanente."
    ],
    [
      "El museo presenta su colección digital como una ampliación del acceso público. La afirmación solo resulta convincente si el acceso significa algo más que disponibilidad: las interfaces inaccesibles, los derechos de imagen inciertos y las conexiones desiguales pueden reproducir las barreras que el proyecto pretende eliminar. La evaluación debe distinguir el alcance de la participación efectiva.",
      "¿Qué distinción sustenta la crítica?",
      "Poner materiales a disposición del público no garantiza la participación efectiva; pueden persistir barreras prácticas."
    ],
    [
      "El informe del comité resulta admirablemente unánime, siempre que se pasen por alto las notas en las que cada supuesto controvertido queda discretamente matizado. El consenso aparente quizá no revele acuerdo sobre la política, sino sobre la conveniencia institucional de aplazar el desacuerdo. La recomendación parece más una tregua cuidadosamente redactada que una resolución.",
      "¿Cómo cuestiona el autor la aparente unanimidad?",
      "Mediante la ironía y el contraste con las salvedades, sugiere una tregua táctica en vez de un acuerdo sustantivo."
    ]
  ],
  "de": [
    [
      "Die Stadt schlägt vor, einen ungenutzten Parkplatz in einen Markt umzuwandeln. Benachbarte Geschäfte hoffen auf mehr Kundschaft, während Anwohner zusätzlichen Lärm befürchten. Eine sechsmonatige Testphase soll die Nachfrage ermitteln; provisorische Stände könnten jedoch andere Händler anziehen als ein dauerhafter Markt.",
      "Welche Einschränkung des Versuchs sollte die Stadt beachten?",
      "Provisorische Stände können andere Händler anziehen; die langfristige Nachfrage lässt sich daher möglicherweise nicht zuverlässig vorhersagen."
    ],
    [
      "Das Museum bezeichnet seine digitale Sammlung als Erweiterung des öffentlichen Zugangs. Diese Aussage überzeugt nur, wenn Zugang mehr als Verfügbarkeit bedeutet: Unzugängliche Oberflächen, ungeklärte Bildrechte und ungleiche Internetverbindungen können die Hindernisse reproduzieren, die das Projekt angeblich beseitigt. Die Bewertung muss Reichweite von tatsächlicher Teilhabe unterscheiden.",
      "Welche Unterscheidung liegt der Kritik zugrunde?",
      "Verfügbarkeit garantiert keine tatsächliche Teilhabe; praktische Hindernisse können fortbestehen."
    ],
    [
      "Der Bericht des Ausschusses ist bemerkenswert einmütig, sofern man die Fußnoten übersieht, in denen jede umstrittene Annahme behutsam relativiert wird. Der scheinbare Konsens beruht womöglich weniger auf politischer Übereinstimmung als auf der gemeinsamen Einsicht, dass es institutionell bequem ist, den Streit zu vertagen. Die Empfehlung ist eher ein sorgfältig formulierter Waffenstillstand als eine Lösung.",
      "Wie untergräbt der Autor die scheinbare Einmütigkeit?",
      "Durch Ironie und den Gegensatz zwischen Konsens und Vorbehalten deutet er auf einen taktischen Waffenstillstand statt einer sachlichen Einigung hin."
    ]
  ],
  "pt": [
    [
      "A câmara municipal propõe transformar um parque de estacionamento desativado num mercado. As lojas próximas esperam mais clientes, enquanto os moradores receiam o ruído. Um projeto-piloto de seis meses permitiria avaliar a procura, mas as bancas temporárias poderiam atrair vendedores diferentes dos de um mercado permanente.",
      "Que limitação do projeto-piloto deve a câmara considerar?",
      "As bancas temporárias podem atrair outros vendedores; o ensaio poderá não prever bem a procura permanente."
    ],
    [
      "O museu apresenta a sua coleção digital como um alargamento do acesso público. A afirmação só é convincente se acesso significar mais do que disponibilidade: interfaces inacessíveis, direitos de imagem incertos e ligações desiguais à Internet podem reproduzir as barreiras que o projeto pretende eliminar. A avaliação deve distinguir alcance de participação efetiva.",
      "Em que distinção assenta a crítica?",
      "A disponibilidade dos materiais não garante a participação efetiva; podem subsistir obstáculos práticos."
    ],
    [
      "O relatório da comissão é notavelmente unânime, desde que se ignorem as notas em que cada pressuposto controverso é discretamente relativizado. O aparente consenso talvez reflita não um acordo sobre a política, mas um acordo quanto à conveniência institucional de adiar a divergência. A recomendação é menos uma resolução do que uma trégua cuidadosamente redigida.",
      "Como põe o autor em causa a aparente unanimidade?",
      "A ironia e o contraste com as ressalvas sugerem uma trégua tática, não um acordo de fundo."
    ]
  ],
  "it": [
    [
      "Il comune propone di trasformare un parcheggio dismesso in un mercato. I negozi vicini sperano in più clienti, mentre i residenti temono il rumore. Una sperimentazione di sei mesi consentirebbe di valutare la domanda, ma le bancarelle provvisorie potrebbero attirare venditori diversi da quelli di un mercato permanente.",
      "Quale limite della sperimentazione dovrebbe considerare il comune?",
      "Le bancarelle provvisorie potrebbero attirare venditori diversi, quindi la prova potrebbe non prevedere la domanda permanente."
    ],
    [
      "Il museo presenta la propria collezione digitale come un ampliamento dell'accesso pubblico. L'affermazione convince soltanto se per accesso si intende più della disponibilità: interfacce inaccessibili, diritti d'immagine incerti e connessioni diseguali possono riprodurre le barriere che il progetto sostiene di eliminare. La valutazione deve distinguere la diffusione dalla partecipazione effettiva.",
      "Su quale distinzione si fonda la critica?",
      "La disponibilità dei materiali non garantisce la partecipazione effettiva; possono persistere ostacoli pratici."
    ],
    [
      "La relazione del comitato è sorprendentemente unanime, purché si ignorino le note in cui ogni presupposto controverso viene discretamente ridimensionato. L'apparente consenso potrebbe riflettere non un accordo sulla politica, bensì la convenienza istituzionale di rinviare il disaccordo. La raccomandazione è meno una soluzione che una tregua accuratamente formulata.",
      "Come mette in discussione l'autore l'apparente unanimità?",
      "Con l'ironia e il contrasto con le riserve suggerisce una tregua tattica anziché un accordo sostanziale."
    ]
  ],
  "zh": [
    [
      "市政府提议把一处废弃停车场改建成市场。附近商店期待客流增加，居民却担心噪声。为期六个月的试运行可以测试需求，但临时摊位吸引的商贩可能不同于永久市场的商贩。",
      "市政府应考虑试运行的什么局限？",
      "临时摊位可能吸引不同的商贩，因此试运行未必能准确预测长期需求。"
    ],
    [
      "博物馆称其数字馆藏扩大了公众获取资源的机会。只有当获取不只是资源可用时，这一说法才有说服力：不便使用的界面、不明确的图像版权和不均等的网络连接，可能重现项目声称要消除的障碍。因此评估必须区分传播范围与实质参与。",
      "作者的批评基于什么区别？",
      "资源可用不等于能够实质参与，现实障碍可能依然存在。"
    ],
    [
      "委员会的报告可谓异乎寻常地一致，前提是读者忽略那些悄悄给每项争议性假设加上限定的脚注。表面的共识或许并非对政策达成一致，而是大家都认为暂缓争议对机构更方便。这项建议与其说是解决方案，不如说是一份精心措辞的休战协议。",
      "作者怎样削弱报告表面上的一致性？",
      "通过反讽和共识与保留意见的对照，暗示这只是策略性休战，而非实质共识。"
    ]
  ],
  "ja": [
    [
      "市は使われなくなった駐車場を市場に変える案を出しています。周辺の商店は客の増加を期待していますが、住民は騒音を心配しています。半年間の試験運営で需要を調べる予定です。ただし、仮設の屋台と常設の市場では、出店する業者が異なる可能性があります。",
      "市は試験運営のどのような限界を考慮すべきですか。",
      "仮設の屋台には異なる業者が集まる可能性があり、長期的な需要を正確に予測できるとは限りません。"
    ],
    [
      "博物館はデジタル資料の公開によって市民のアクセスが広がると説明している。しかし、アクセスが単なる公開以上の意味を持つ場合にのみ、その説明は説得力を持つ。使いにくい画面、未確定の画像利用権、通信環境の格差は、解消するはずの障壁を再現しかねない。評価では到達範囲と実質的な参加を区別する必要がある。",
      "筆者の批判はどのような区別に基づいていますか。",
      "資料を公開することと実質的な参加を可能にすることは同じではなく、現実の障壁が残り得るという区別です。"
    ],
    [
      "委員会の報告書は、争点となった前提の一つ一つにひそかに留保を付けた脚注さえ見なければ、実に見事な全会一致である。見かけの合意は、政策そのものへの賛同というより、対立を先送りすることが組織にとって好都合だという一致なのかもしれない。この提言は解決策というより、周到に言葉を選んだ休戦協定である。",
      "筆者は報告書の見かけの全会一致をどう揺さぶっていますか。",
      "皮肉と留保との対照を用い、実質的な合意ではなく戦術的な休戦である可能性を示しています。"
    ]
  ],
  "ko": [
    [
      "시에서는 사용하지 않는 주차장을 시장으로 바꾸자고 제안했습니다. 주변 상점들은 손님이 늘기를 기대하지만 주민들은 소음을 걱정합니다. 여섯 달 동안 시범 운영을 통해 수요를 파악할 예정이지만 임시 매대에는 상설 시장과 다른 상인들이 모일 수도 있습니다.",
      "시가 고려해야 할 시범 운영의 한계는 무엇입니까?",
      "임시 매대에 다른 상인들이 모일 수 있어 장기적인 수요를 정확히 예측하지 못할 수도 있습니다."
    ],
    [
      "박물관은 디지털 소장품이 대중의 접근성을 넓힌다고 설명한다. 그러나 접근이 단순한 공개 이상의 의미를 지닐 때만 그 주장은 설득력을 갖는다. 접근하기 어려운 화면, 불분명한 이미지 이용 권리, 인터넷 환경의 격차는 없애려던 장벽을 재현할 수 있다. 따라서 평가는 도달 범위와 실질적인 참여를 구별해야 한다.",
      "글쓴이의 비판은 어떤 구별에 근거합니까?",
      "자료를 공개하는 것과 실질적인 참여를 가능하게 하는 것은 다르며 현실적인 장벽이 남을 수 있다는 구별입니다."
    ],
    [
      "위원회의 보고서는 논쟁적인 전제마다 은근히 단서를 붙인 각주만 무시한다면 놀라울 만큼 만장일치다. 겉으로 드러난 합의는 정책에 대한 동의라기보다 이견을 미루는 것이 조직에 편리하다는 데 대한 동의일지도 모른다. 권고안은 해결책보다는 정교하게 표현된 휴전에 가깝다.",
      "글쓴이는 어떻게 겉으로 드러난 만장일치를 의심하게 합니까?",
      "반어와 단서의 대조를 통해 실질적인 합의가 아니라 전략적인 휴전일 수 있음을 암시합니다."
    ]
  ],
  "ar": [
    [
      "يقترح المجلس البلدي تحويل موقف سيارات مهجور إلى سوق. تأمل المتاجر القريبة في زيادة عدد الزبائن، بينما يخشى السكان الضوضاء. وستُختبر الجدوى خلال تجربة مدتها ستة أشهر، لكن الأكشاك المؤقتة قد تجذب تجاراً مختلفين عن تجار السوق الدائم.",
      "ما القيد الذي ينبغي للمجلس مراعاته في التجربة؟",
      "قد تجذب الأكشاك المؤقتة تجاراً مختلفين، ولذلك قد لا تتنبأ التجربة بالطلب الدائم بدقة."
    ],
    [
      "يصف المتحف مجموعته الرقمية بأنها توسع نطاق وصول الجمهور. ولا يكون هذا الادعاء مقنعاً إلا إذا كان الوصول أكثر من مجرد إتاحة المواد؛ فالواجهات غير الميسرة وحقوق الصور غير الواضحة وتفاوت الاتصال بالإنترنت قد تعيد إنتاج العوائق التي يزعم المشروع إزالتها. لذا يجب التمييز في التقييم بين مدى الانتشار والمشاركة الفعلية.",
      "ما التمييز الذي يقوم عليه نقد الكاتب؟",
      "إتاحة المواد لا تضمن المشاركة الفعلية، إذ قد تبقى العوائق العملية."
    ],
    [
      "يتسم تقرير اللجنة بإجماع لافت، شريطة التغاضي عن الهوامش التي تضيف تحفظات هادئة إلى كل افتراض مثير للجدل. ولعل الإجماع الظاهر لا يعكس اتفاقاً على السياسة بقدر ما يعكس اتفاقاً على ملاءمة تأجيل الخلاف للمؤسسة. فالتوصية أقرب إلى هدنة مصوغة بعناية منها إلى حل.",
      "كيف يقوض الكاتب الإجماع الظاهر؟",
      "يوظف السخرية والتباين بين الإجماع والتحفظات للإيحاء بهدنة تكتيكية لا باتفاق جوهري."
    ]
  ],
  "hi": [
    [
      "नगर परिषद एक बंद पड़े पार्किंग स्थल को बाज़ार में बदलना चाहती है। आसपास के दुकानदार अधिक ग्राहकों की उम्मीद करते हैं, जबकि निवासी शोर को लेकर चिंतित हैं। छह महीने का परीक्षण माँग का आकलन करेगा, लेकिन अस्थायी दुकानों में स्थायी बाज़ार से अलग व्यापारी आ सकते हैं।",
      "परिषद को परीक्षण की किस सीमा पर विचार करना चाहिए?",
      "अस्थायी दुकानों में अलग व्यापारी आ सकते हैं, इसलिए परीक्षण स्थायी माँग का सटीक अनुमान नहीं दे सकता।"
    ],
    [
      "संग्रहालय अपने डिजिटल संग्रह को सार्वजनिक पहुँच का विस्तार बताता है। यह दावा तभी विश्वसनीय है जब पहुँच का अर्थ केवल उपलब्धता से अधिक हो। दुर्गम इंटरफ़ेस, अस्पष्ट चित्र अधिकार और असमान इंटरनेट कनेक्शन उन बाधाओं को फिर पैदा कर सकते हैं जिन्हें परियोजना हटाने का दावा करती है। मूल्यांकन में पहुँच के विस्तार और सार्थक भागीदारी का अंतर स्पष्ट होना चाहिए।",
      "लेखक की आलोचना किस अंतर पर आधारित है?",
      "सामग्री उपलब्ध कराने से सार्थक भागीदारी सुनिश्चित नहीं होती; व्यावहारिक बाधाएँ बनी रह सकती हैं।"
    ],
    [
      "समिति की रिपोर्ट में अद्भुत सर्वसम्मति है, बशर्ते उन पादटिप्पणियों को अनदेखा कर दिया जाए जिनमें हर विवादित धारणा पर चुपचाप शर्तें लगाई गई हैं। यह दिखने वाली सहमति शायद नीति पर नहीं, बल्कि असहमति को टालने की संस्थागत सुविधा पर है। सिफारिश समाधान से अधिक सावधानी से लिखी गई युद्धविराम संधि लगती है।",
      "लेखक दिखने वाली सर्वसम्मति पर कैसे प्रश्न उठाता है?",
      "व्यंग्य और सहमति के साथ जुड़ी शर्तों के विरोधाभास से वह वास्तविक सहमति के बजाय रणनीतिक समझौते का संकेत देता है।"
    ]
  ],
  "yo": [
    [
      "Ìgbìmọ̀ ìlú fẹ́ sọ ibi ìgbọ́kọ̀sí tí a kò lò mọ́ di ọjà. Àwọn olójà tó wà nítòsí retí pé oníbàárà yóò pọ̀ sí i, ṣùgbọ́n àwọn olùgbé ń bẹ̀rù ariwo. Ìdánwò oṣù mẹ́fà lè fi bí ìbéèrè ṣe pọ̀ hàn, ṣùgbọ́n àwọn ààyè ọjà fún ìgbà díẹ̀ lè fa àwọn oníṣòwò tí ó yàtọ̀ sí ti ọjà títí láé.",
      "Ààlà wo nínú ìdánwò yìí ni ìgbìmọ̀ yẹ kí ó gbé yẹ̀ wò?",
      "Àwọn ààyè fún ìgbà díẹ̀ lè fa àwọn oníṣòwò míì, nítorí náà ìdánwò lè má sọ bí ìbéèrè ọjọ́ iwájú yóò ṣe rí dáadáa."
    ],
    [
      "Ilé ìfihàn ohun ìtàn sọ pé àkójọpọ̀ rẹ̀ lórí ẹ̀rọ mú kí gbogbo ènìyàn lè dé ọ̀dọ̀ rẹ̀ sí i. Ṣùgbọ́n wíwà ohun kan lórí ayélujára kò tó. Ojú-òpó tí ó ṣòro láti lò, àìdánilójú nípa ẹ̀tọ́ lílo àwòrán àti àìdọ́gba nínú ìsopọ̀ ayélujára lè mú àwọn ìdènà àtijọ́ padà. Ìṣàyẹ̀wò gbọ́dọ̀ yà bí ìsọfúnni ṣe tàn ká sọ́tọ̀ kúrò ní kíkópa gidi.",
      "Ìyàtọ̀ wo ni àríwísí òǹkọ̀wé dá lé?",
      "Wíwà ohun kan fún lílo kò dá kíkópa gidi lójú; àwọn ìdènà lè ṣì wà."
    ],
    [
      "Ìròyìn ìgbìmọ̀ fi ìṣọ̀kan tó yani lẹ́nu hàn, bí a kò bá ka àwọn àlàyé kékeré ní ìsàlẹ̀ ojú ewé tí ó fi ààlà sí gbogbo èrò tí ariyanjiyan wà lórí rẹ̀. Ó ṣeé ṣe kí wọ́n fohùn ṣọ̀kan lórí bí a ṣe lè sún àríyànjiyàn síwájú, kì í ṣe lórí ètò náà gan-an. Àbá wọn dà bí àdéhùn ìsinmi nínú ìjà tí a kọ pẹ̀lú ìṣọ́ra ju ojútùú gidi lọ.",
      "Báwo ni òǹkọ̀wé ṣe ń tako ìṣọ̀kan tó hàn gbangba?",
      "Ó lo ọ̀rọ̀ ẹlẹ́yà àti ìyàtọ̀ láàárín ìṣọ̀kan àti àwọn ààlà rẹ̀ láti fi hàn pé àdéhùn fún ìgbà díẹ̀ ni, kì í ṣe ìṣọ̀kan gidi."
    ]
  ],
  "sw": [
    [
      "Halmashauri inapendekeza kubadili eneo la maegesho lisilotumika kuwa soko. Maduka ya karibu yanatarajia wateja zaidi, huku wakazi wakihofia kelele. Jaribio la miezi sita litapima mahitaji, lakini vibanda vya muda huenda vikavutia wafanyabiashara tofauti na wale wa soko la kudumu.",
      "Halmashauri inapaswa kuzingatia kikomo gani cha jaribio?",
      "Vibanda vya muda vinaweza kuvutia wafanyabiashara tofauti, hivyo jaribio huenda lisitabiri mahitaji ya kudumu kwa usahihi."
    ],
    [
      "Jumba la makumbusho linaeleza mkusanyo wake wa kidijitali kama njia ya kupanua ufikiaji wa umma. Dai hilo lina nguvu ikiwa ufikiaji unamaanisha zaidi ya kuwepo kwa nyenzo: mifumo isiyofikika, haki za picha zisizo wazi na tofauti za miunganisho ya intaneti zinaweza kurudisha vikwazo ambavyo mradi unadai kuondoa. Tathmini lazima itofautishe kuwafikia watu na ushiriki wa maana.",
      "Ukosoaji wa mwandishi unategemea tofauti gani?",
      "Kuweka nyenzo wazi hakuhakikishi ushiriki wa maana; vikwazo vya kivitendo vinaweza kubaki."
    ],
    [
      "Ripoti ya kamati inaonyesha umoja wa kushangaza, mradi tu msomaji apuuze maelezo ya chini yanayoweka masharti kwa kila dhana inayobishaniwa. Makubaliano yanayoonekana huenda si juu ya sera yenyewe, bali juu ya urahisi wa kuahirisha tofauti kwa manufaa ya taasisi. Pendekezo hilo ni kama mapatano ya muda yaliyoandikwa kwa uangalifu kuliko suluhisho.",
      "Mwandishi anapinga vipi umoja unaoonekana?",
      "Anatumia kejeli na utofauti kati ya umoja na masharti kuashiria mapatano ya kimkakati, si makubaliano ya msingi."
    ]
  ],
  "ha": [
    [
      "Majalisar birni ta ba da shawarar mayar da wurin ajiye motoci da ba a amfani da shi kasuwa. Shagunan kusa suna fatan samun ƙarin kwastomomi, yayin da mazauna yankin ke tsoron hayaniya. Gwajin watanni shida zai auna buƙata, amma rumfunan wucin gadi na iya jawo 'yan kasuwa daban da na kasuwar dindindin.",
      "Wace iyaka ta gwajin ya kamata majalisar ta yi la'akari da ita?",
      "Rumfunan wucin gadi na iya jawo wasu 'yan kasuwa, don haka gwajin ba lallai ya nuna buƙatar kasuwar dindindin daidai ba."
    ],
    [
      "Gidan tarihi ya bayyana tarinsa na dijital a matsayin faɗaɗa damar jama'a. Wannan ikirari yana da ƙarfi ne kawai idan samun dama ya wuce kasancewar kayan a yanar gizo: wahalar amfani da manhaja, rashin tabbas game da haƙƙin hotuna da bambancin haɗin intanet na iya dawo da matsalolin da aikin ke ikirarin kawarwa. Dole a bambanta yawan mutanen da aka kai garesu da shiga a zahiri.",
      "Wane bambanci ne tushen sukar marubucin?",
      "Samuwar kayan ba ta tabbatar da shiga a zahiri ba; matsalolin amfani na iya ci gaba da kasancewa."
    ],
    [
      "Rahoton kwamitin yana nuna haɗin kai mai ban mamaki, matuƙar an yi watsi da bayanan ƙasa waɗanda ke sanya sharadi ga kowace zato da ake takaddama a kanta. Yarjejeniyar da ake gani wataƙila ba amincewa da manufar ba ce, sai dai amincewa cewa jinkirta saɓanin ya fi sauƙi ga hukuma. Shawarar ta fi kama da sulhun wucin gadi da aka tsara a hankali fiye da mafita.",
      "Ta yaya marubucin ya raunana ra'ayin cewa kowa ya amince?",
      "Ta hanyar salon izgili da bambanci tsakanin amincewa da sharuɗɗa, yana nuna sulhun dabara maimakon yarjejeniya ta gaske."
    ]
  ],
  "ig": [
    [
      "Kansụl obodo chọrọ ịgbanwe ebe a na-adọba ụgbọala nke a na-adịghị eji eme ihe ka ọ bụrụ ahịa. Ndị nwe ụlọ ahịa dị nso na-atụ anya ndị ahịa karịa, ebe ndị bi nso na-atụ egwu mkpọtụ. Nnwale ọnwa isii ga-enyocha mkpa ahịa, mana ụlọ ahịa nwa oge nwere ike ịdọta ndị ahịa azụmahịa dị iche na ndị ga-abịa n'ahịa na-adịgide adịgide.",
      "Kedu oke nnwale ahụ kansụl kwesịrị ịtụle?",
      "Ụlọ ahịa nwa oge nwere ike ịdọta ndị na-azụ ahịa dị iche, ya mere nnwale ahụ nwere ike ghara ịkọ mkpa ahịa na-adịgide adịgide nke ọma."
    ],
    [
      "Ụlọ ngosi ihe mgbe ochie na-akọwa nchịkọta dijitalụ ya dịka ịgbasawanye ohere ọha na eze. Nkwupụta a ga-enwe ike naanị ma ohere pụtara ihe karịrị ịdị adị nke ihe: usoro siri ike iji, ikike foto edoghị anya na ọdịiche n'ịntanetị nwere ike iweghachi ihe mgbochi ọrụ ahụ kwuru na ọ ga-ewepụ. Nnyocha kwesịrị ịmata ọdịiche dị n'iru ọtụtụ mmadụ na isonye n'ezie.",
      "Kedu ọdịiche nkatọ onye dere ya dabere na ya?",
      "Ime ka ihe dịrị ndị mmadụ anaghị ekwe nkwa isonye n'ezie; ihe mgbochi nwere ike ịdịgide."
    ],
    [
      "Akụkọ kọmitii ahụ gosiri nkwekọrịta dị ịtụnanya, ma ọ bụrụ naanị na a leghara ihe odide nta dị n'okpuru peeji anya, ebe e tinyere ọnọdụ n'echiche ọ bụla a na-arụ ụka banyere ya. Nkwekọrịta ahụ nwere ike ịbụ na ọ bụghị maka iwu ahụ, kama maka ịdị mfe nke iyigharị esemokwu maka ụlọ ọrụ. Aro ahụ yiri nkwekọrịta ịkwụsị ọgụ nwa oge e ji nlezianya dee karịa ezigbo ngwọta.",
      "Olee otú onye dere ya si mee ka nkwekọrịta ahụ yie ihe a na-enyo enyo?",
      "Ọ na-eji okwu njakịrị na ọdịiche dị n'etiti nkwekọrịta na ọnọdụ e tinyere ya gosi na ọ bụ nkwekọrịta nwa oge, ọ bụghị ezigbo nkwekọrịta."
    ]
  ],
  "ru": [
    [
      "Городской совет предлагает превратить заброшенную парковку в рынок. Ближайшие магазины надеются привлечь больше покупателей, а жители опасаются шума. Шестимесячный эксперимент позволит оценить спрос, но временные прилавки могут привлечь не тех торговцев, которые работали бы на постоянном рынке.",
      "Какое ограничение эксперимента следует учесть совету?",
      "Временные прилавки могут привлечь других торговцев, поэтому эксперимент не обязательно точно предскажет постоянный спрос."
    ],
    [
      "Музей представляет свою цифровую коллекцию как расширение доступа для публики. Это утверждение убедительно лишь тогда, когда доступ означает не просто наличие материалов: неудобные интерфейсы, неясные права на изображения и неравный доступ к интернету могут воспроизводить препятствия, которые проект якобы устраняет. При оценке необходимо различать охват и полноценное участие.",
      "На каком различии основана критика автора?",
      "Доступность материалов не гарантирует полноценного участия; практические препятствия могут сохраняться."
    ],
    [
      "Доклад комитета поразительно единодушен, если не обращать внимания на сноски, где каждое спорное допущение незаметно оговаривается. Видимое согласие, возможно, отражает не единство по существу политики, а общую уверенность в институциональном удобстве отсрочки разногласий. Рекомендация скорее тщательно сформулированное перемирие, чем решение.",
      "Как автор подрывает впечатление единодушия?",
      "С помощью иронии и противопоставления согласия оговоркам он намекает на тактическое перемирие, а не содержательное согласие."
    ]
  ],
  "tr": [
    [
      "Belediye, kullanılmayan bir otoparkı pazara dönüştürmeyi öneriyor. Yakındaki dükkânlar daha çok müşteri beklerken bölge sakinleri gürültüden kaygılanıyor. Altı aylık bir deneme talebi ölçebilir, ancak geçici tezgâhlar kalıcı pazardakilerden farklı satıcıları çekebilir.",
      "Belediye denemenin hangi sınırlılığını dikkate almalıdır?",
      "Geçici tezgâhlar farklı satıcıları çekebilir; bu nedenle deneme kalıcı talebi doğru tahmin etmeyebilir."
    ],
    [
      "Müze, dijital koleksiyonunu kamusal erişimi genişleten bir adım olarak tanımlıyor. Bu iddia ancak erişim, malzemenin mevcut olmasından fazlasını ifade ediyorsa ikna edicidir. Erişilemeyen arayüzler, belirsiz görsel hakları ve eşitsiz internet bağlantıları, projenin kaldırmayı amaçladığı engelleri yeniden üretebilir. Değerlendirme, erişilen kişi sayısıyla anlamlı katılımı ayırt etmelidir.",
      "Yazarın eleştirisi hangi ayrıma dayanıyor?",
      "Malzemeyi erişime açmak anlamlı katılımı garanti etmez; pratik engeller sürebilir."
    ],
    [
      "Komitenin raporu, tartışmalı her varsayıma sessizce çekince koyan dipnotlar göz ardı edilirse, olağanüstü bir oybirliği sergiliyor. Görünürdeki uzlaşı, politika üzerinde anlaşmaktan çok, anlaşmazlığı ertelemenin kurum açısından elverişli olduğu konusunda anlaşmayı yansıtıyor olabilir. Öneri bir çözümden ziyade özenle kaleme alınmış bir ateşkestir.",
      "Yazar görünürdeki oybirliğini nasıl sorguluyor?",
      "İroni ve çekincelerle kurduğu karşıtlık, esaslı uzlaşma yerine taktik bir ateşkese işaret ediyor."
    ]
  ],
  "nl": [
    [
      "De gemeente stelt voor een ongebruikte parkeerplaats in een markt te veranderen. Winkels in de buurt hopen op meer klanten, terwijl bewoners geluidsoverlast vrezen. Een proef van zes maanden moet de vraag meten, maar tijdelijke kramen kunnen andere handelaren aantrekken dan een permanente markt.",
      "Met welke beperking van de proef moet de gemeente rekening houden?",
      "Tijdelijke kramen kunnen andere handelaren aantrekken, waardoor de proef de blijvende vraag mogelijk niet goed voorspelt."
    ],
    [
      "Het museum presenteert zijn digitale collectie als een uitbreiding van de publieke toegang. Die bewering overtuigt alleen als toegang meer betekent dan beschikbaarheid: ontoegankelijke interfaces, onduidelijke beeldrechten en ongelijke internetverbindingen kunnen de barrières reproduceren die het project beweert weg te nemen. De evaluatie moet bereik van betekenisvolle deelname onderscheiden.",
      "Op welk onderscheid berust de kritiek?",
      "Beschikbaarheid garandeert geen betekenisvolle deelname; praktische barrières kunnen blijven bestaan."
    ],
    [
      "Het commissierapport is opmerkelijk eensgezind, mits men de voetnoten negeert waarin iedere omstreden aanname stilletjes wordt genuanceerd. De schijnbare consensus weerspiegelt misschien geen overeenstemming over het beleid, maar overeenstemming over het institutionele gemak van uitstel van het meningsverschil. De aanbeveling is eerder een zorgvuldig geformuleerde wapenstilstand dan een oplossing.",
      "Hoe ondergraaft de auteur de schijnbare eensgezindheid?",
      "Met ironie en het contrast met de voorbehouden suggereert de auteur een tactische wapenstilstand, geen inhoudelijke overeenstemming."
    ]
  ],
  "pl": [
    [
      "Rada miasta proponuje przekształcić nieużywany parking w targowisko. Pobliskie sklepy liczą na więcej klientów, a mieszkańcy obawiają się hałasu. Sześciomiesięczny pilotaż pozwoli ocenić popyt, lecz tymczasowe stoiska mogą przyciągnąć innych sprzedawców niż stałe targowisko.",
      "Jakie ograniczenie pilotażu powinna uwzględnić rada?",
      "Tymczasowe stoiska mogą przyciągnąć innych sprzedawców, więc próba może nie przewidzieć dokładnie stałego popytu."
    ],
    [
      "Muzeum przedstawia swoją kolekcję cyfrową jako rozszerzenie publicznego dostępu. To twierdzenie jest przekonujące tylko wtedy, gdy dostęp oznacza więcej niż dostępność materiałów: niedostępne interfejsy, niejasne prawa do obrazów i nierówny dostęp do internetu mogą odtwarzać bariery, które projekt rzekomo usuwa. Ocena musi odróżniać zasięg od rzeczywistego uczestnictwa.",
      "Na jakim rozróżnieniu opiera się krytyka autora?",
      "Udostępnienie materiałów nie gwarantuje rzeczywistego uczestnictwa; praktyczne bariery mogą pozostać."
    ],
    [
      "Raport komisji jest zadziwiająco jednomyślny, o ile pominie się przypisy, w których każde sporne założenie zostaje dyskretnie opatrzone zastrzeżeniem. Pozorny konsensus może odzwierciedlać nie zgodę co do polityki, lecz zgodę na instytucjonalną wygodę odłożenia sporu. Rekomendacja przypomina starannie sformułowane zawieszenie broni bardziej niż rozwiązanie.",
      "Jak autor podważa pozorną jednomyślność?",
      "Za pomocą ironii i kontrastu z zastrzeżeniami sugeruje taktyczne zawieszenie sporu, a nie merytoryczną zgodę."
    ]
  ],
  "ro": [
    [
      "Consiliul local propune transformarea unei parcări nefolosite într-o piață. Magazinele din apropiere speră la mai mulți clienți, iar locuitorii se tem de zgomot. Un proiect-pilot de șase luni ar măsura cererea, însă tarabele temporare ar putea atrage comercianți diferiți de cei ai unei piețe permanente.",
      "Ce limită a proiectului-pilot ar trebui să ia în considerare consiliul?",
      "Tarabele temporare pot atrage alți comercianți, astfel încât testul s-ar putea să nu prevadă corect cererea permanentă."
    ],
    [
      "Muzeul își prezintă colecția digitală drept o extindere a accesului public. Afirmația este convingătoare doar dacă accesul înseamnă mai mult decât disponibilitatea: interfețele inaccesibile, drepturile neclare asupra imaginilor și conexiunile inegale la internet pot reproduce barierele pe care proiectul pretinde că le înlătură. Evaluarea trebuie să distingă amploarea difuzării de participarea efectivă.",
      "Pe ce distincție se bazează critica autorului?",
      "Disponibilitatea materialelor nu garantează participarea efectivă; barierele practice pot persista."
    ],
    [
      "Raportul comisiei este remarcabil de unanim, cu condiția să ignorăm notele de subsol în care fiecare ipoteză controversată este discret nuanțată. Consensul aparent poate reflecta nu acordul asupra politicii, ci acordul că amânarea dezacordului este convenabilă instituțional. Recomandarea este mai curând un armistițiu formulat cu grijă decât o soluție.",
      "Cum subminează autorul unanimitatea aparentă?",
      "Prin ironie și contrastul cu rezervele exprimate, sugerează un armistițiu tactic, nu un acord de fond."
    ]
  ]
};
export const READING_LEVELS=["A2","B1","B2","C1","C2"] as const;
export type ReadingLevel=typeof READING_LEVELS[number];
export function isReadingLevel(value:unknown):value is ReadingLevel{return READING_LEVELS.some(level=>level===value);}
function rows(language:Language,level:ReadingLevel):readonly Row[]{return level==="A2"?READING_TEXT[language]:level==="B1"?[B1_READING_TEXT[language]]:[ADVANCED_READING_TEXT[language][level==="B2"?0:level==="C1"?1:2]];}
function keys(level:ReadingLevel):readonly string[]{return level==="A2"?READING_KEYS:[level==="B1"?"community-garden":level==="B2"?"market-pilot":level==="C1"?"museum-access":"committee-report"];}
function versionFor(level:ReadingLevel){return level==="A2"?"reading-v1":"reading-"+level.toLowerCase()+"-v1";}
export function readingMaster(target:Language,level:ReadingLevel="A2"):Master {
 const version=versionFor(level);
 return {target,level,version,variety:STARTER_VARIETY[target],referenceRefs:[],items:keys(level).map((id,i)=>({id,lessonId:id,section:"reading",descriptorIds:[],targetExample:rows(target,level)[i][0],context:"Original fictional notice or message; draft language-specific review pending",rightsRef:"original draft; provenance review pending",tasks:[{id:id+":practice",stage:"practice",mode:"text",stimulus:rows(target,level)[i][0],criteria:({A2:"Guided factual comprehension",B1:"Identify motivation and planned evaluation",B2:"Evaluate a limitation of evidence",C1:"Identify an implicit conceptual distinction",C2:"Interpret irony and implied stance"}[level])+"; no credit"}]}))};
}
export function readingLocalisation(pair:Pair,level:ReadingLevel="A2"):Localisation{
 const version=versionFor(level);
 return {pair,level,masterVersion:version,version,items:keys(level).map((id,i)=>({itemId:id,meaning:rows(pair.instruction,level)[i][0],explanation:"",contrastiveNote:"",accessibleAlternative:"",taskInstructions:[{taskId:id+":practice",text:rows(pair.instruction,level)[i][1],feedback:rows(pair.instruction,level)[i][2]}]}))};
}
export function readingLesson(instruction:unknown,target:unknown,level:ReadingLevel="A2"){
 const pair=parsePair(instruction,target);if(!pair)return null;
 const assembled=compose(readingMaster(pair.target,level),readingLocalisation(pair,level));if(!assembled)return null;
 return {pair,version:versionFor(level),items:assembled.items.map(({master,local})=>({id:master.id,passage:master.targetExample,translation:local.meaning,question:local.taskInstructions[0].text,modelAnswer:local.taskInstructions[0].feedback}))};
}
