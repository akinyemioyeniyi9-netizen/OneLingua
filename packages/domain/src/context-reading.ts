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
export type ReadingLevel="A2"|"B1";
function rows(language:Language,level:ReadingLevel):readonly Row[]{return level==="A2"?READING_TEXT[language]:[B1_READING_TEXT[language]];}
function keys(level:ReadingLevel):readonly string[]{return level==="A2"?READING_KEYS:["community-garden"];}
function versionFor(level:ReadingLevel){return level==="A2"?"reading-v1":"reading-b1-v1";}
export function readingMaster(target:Language,level:ReadingLevel="A2"):Master {
 const version=versionFor(level);
 return {target,level,version,variety:STARTER_VARIETY[target],referenceRefs:[],items:keys(level).map((id,i)=>({id,lessonId:id,section:"reading",descriptorIds:[],targetExample:rows(target,level)[i][0],context:"Original fictional notice or message; draft language-specific review pending",rightsRef:"original draft; provenance review pending",tasks:[{id:id+":practice",stage:"practice",mode:"text",stimulus:rows(target,level)[i][0],criteria:level==="A2"?"Guided factual comprehension; no credit":"Identify motivation and planned evaluation; no credit"}]}))};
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
