# Bridge Master — GameLab JSX kontrakti v1 (2026-12-24, 1–2-sinf versiyasi 2.3.0; ovozli variant 1.0.0)

Manba: `handoff/GameLab-JSX-AUTHOR-CONTRACT.md` (tahrir 1.2), §14 «BridgeMaster uchun moslashtirish». Bu hujjat nima qilingani, qarorlar va tekshiruv natijalarini yozadi. Haqiqiy GameLab runtime/backend bilan tekshirilmagan: faqat mock host ishlatilgan.

## Topshiriladigan fayl

`npm run export:gamelab` → `delivery/gamelab/Game.jsx` (bitta UTF-8 fayl, ~1.9 MB, dizayn-paket rasmlari data-URI sifatida ichida). Birinchi qator `// @junior-gamecenter v1`, yagona import — `react`, `export default Game` va literal `export const gameCenterManifest`. Sahna qatlamli 2D (Three.js yo‘q); CSS, **20 bosqich** (`bridge-01…20`), UZ/RU/EN matnlari ichida. `check-gamelab.mjs` manifestni kontrakt §4 bo‘yicha tekshiradi va bosqichlar ro‘yxatiga tenglashtiradi.

Eski `delivery/BridgeMaster.jsx` (LMS contract v1, `onFinished`) **qayta eksport qilinmagan**; u o‘z hujjati va checksumi bilan eskirgan holda qoladi.

## 1–2-sinf versiyasi (2.1.0)

- Auditoriya 6–8 yosh: manifest `ageRange: { min: 6 }`; sinf oralig‘i (1–2) manifestda emas, nashr paytida platformada belgilanadi.
- **Paket 20 bosqich** (`bridge-01…20`): eksport va `levelIds` `levels/*.json` dan olinadi; `check-gamelab.mjs` manifestni shu ro‘yxatga tenglashtiradi. (Avvalgi 5 bosqichli «paket» — `levels/pack.js` — olib tashlangan.)
- Yuqoridagi material chizig‘i va «?» tugmasi yulduz olish qoidalarini ochadi. Qoida oynasi qurilishni saqlaydi va urinish boshlamaydi. Natija oynasida yulduzlar, material sarfi va bosqichga mos tabrik ko‘rinadi. 1 yoki 2 yulduz olgan o‘quvchiga keyingi yulduzni olish uchun maslahat beriladi.
- Mashina o‘tmasa 0 yulduz beriladi. O‘tsa, sarf sariq belgigacha (shu jumladan teng) bo‘lsa 3, belgidan oshib, material qolsa 2, material tugasa 1 yulduz beriladi. Tayyor bo‘laklar va qayta urinishlar sarfga kirmaydi.
- Robot yordamchi (2.1.0): holatdan hisoblanadi (`onboarding/guide.js`), skriptsiz. 1-bosqich: A→B→C… har safar bitta nuqta yonadi va qo‘l *bosadi* (sudramaydi); tayyor bo‘lakda namuna chiziq yo‘q; yo‘l tugagach faqat «Yurgizing» tugmasida qo‘l. 2–3-bosqich: yo‘l → ko‘k tugma → «F va A ni ulang!» → «Endi F va B ni ulang!» … → «Ko‘prik tayyor!». 4–5-bosqich: yechim matni yo‘q. × faqat joriy bosqich maslahatini yopadi, robot/«?» qaytaradi; Retry ko‘prikni saqlaydi va muammoli joyni belgilaydi. Murojaat: uz «siz», ru «Вы» (testlanadi). Maslahat urinish yaratmaydi. Oddiy `Game.jsx` da ovoz-o‘qish (TTS) yo‘q; ovozli variant — alohida fayl, pastdagi bo‘limga qarang.
- Matnlar UZ/RU/EN, har biri 1–2-sinf uchun qayta yozilgan (qisqa gaplar).

## Ovozli variant (`delivery/gamelab/Game.voice.jsx`, 2026-12-24)

Alohida yuklanadigan, xuddi shu o‘yin: robot yordamchi ko‘rsatma, qoida va tushuntirishlarni, bosqichdan o‘tish va o‘ta olmaslikni **ovoz chiqarib** aytadi. `npm run export:gamelab:voice` (yoki ikkalasi: `export:gamelab:all`) → fayl; `check:gamelab:voice` tekshiradi.

| Mavzu | Qaror |
| --- | --- |
| Alohida o‘yin | Manifest: `gameId: "bridge-master-voice"`, `version: "1.0.0"`, sarlavhada «(ovozli)» / «(с озвучкой)» / «(with voice)». Sabab: kontraktda `gameId` o‘zgarmas va rekordlar o‘yin bo‘yicha; ovozsiz o‘yin natijalari aralashmasin. Bitta o‘yin bo‘lib qolishi kerak bo‘lsa — `src/gamelab/manifest.js` da `VOICE_GAME_ID` ni `bridge-master` ga o‘zgartirish va versiyani oshirish kifoya. Qoidalar, bosqichlar, metrikalar, `scoreVersion` bir xil |
| Ovoz manbai | Brauzerning o‘z nutq sintezatori (`speechSynthesis`): audio fayl ham, tarmoq so‘rovi ham yo‘q (`check-gamelab` `fetch`/`XMLHttpRequest`/`WebSocket` yo‘qligini tekshiradi). Fayl hajmi ≈ +7 KB. Oddiy `Game.jsx` da `speechSynthesis` bo‘lmasligi ham tekshiriladi |
| Qachon gapiradi | (1) Salomlashuv oynasi: o‘yin g‘oyasi (nuqtalarni ulang → ko‘prik quring → mashinani yurgizing → «Boshlash»); (2) har yangi bosqichda raqami + robotning birinchi gapi, so‘ng har yangi ko‘rsatma/ogohlantirish (bubble matni bilan aynan bir xil; 250 ms kutadi, tez bosishda g‘ovur qilmaydi); (3) mashina yo‘lga chiqqanda; (4) **o‘tganda**: maqtov + shu bosqich nimani o‘rgatgani + «Siz N ta yulduz oldingiz!» + 1–2 yulduzda keyingi yulduz maslahati + hamma bosqich tugasa tabrik; (5) **o‘ta olmaganda**: yupatuvchi so‘z + nima yetishmagani + «Yana bir bor urinib ko‘ring. Siz uddalaysiz!» (ayblamaydi); (6) yulduz qoidalari, tanaffus, bosqichlar ro‘yxati, xayrlashuv |
| Yoshga moslik | 6–8 yosh: sekinroq (`rate 0.88`) va biroz yuqoriroq ovoz (`pitch 1.08`); gaplar ≤ 16 so‘z (test); «siz»/«вы» (test); maqtov so‘zlari navbatma-navbat almashadi; har bosqichning o‘z tabrigi (20 ta, 3 tilda). O‘qiy olmaydigan bola uchun ekrandagi matn bilan ovoz aynan bir xil |
| Boshqaruv | Sarlavhadagi ovoz tugmasi — bosh o‘chirgich (ovoz + tovush effektlari); ovozli variantda **yoqilgan** holda boshlanadi (oddiy o‘yinda o‘chiq). Yashil karnay tugmasi: salomlashuvda «Tinglash», robot bubble’ida, natija va yulduz qoidalari oynasida «Takrorlash» — o‘chirilgan bo‘lsa ham har doim gapiradi. Tab fonga o‘tsa, unmount bo‘lsa yoki til almashsa gap to‘xtaydi |
| Birinchi bosish | Kontrakt §10: tovush foydalanuvchi harakatidan keyin boshlanadi. Shuning uchun o‘yin birinchi bosish/tugma bosilishigacha **hech narsa aytmaydi** (barcha brauzerda bir xil); birinchi tashrifda salomlashuvni «Tinglash» tugmasi o‘qiydi, «Boshlash» bosilgach robot o‘zi gapiradi. Karnay tugmasi bosilishi har doim hisoblanadi |
| Ovoz topilmasa | Til uchun ovoz yo‘q bo‘lsa — o‘yin jim ishlaydi (kontrakt §1), matn ekranda. **O‘zbek tili:** `uz-UZ` ovozi bo‘lsa shuni, bo‘lmasa lotin imlosini turkcha ovoz taxminiy o‘qiydi (`uzbekForTurkish`), turkcha ham yo‘q bo‘lsa jim. Ruscha ovoz bilan o‘zbekcha **o‘qilmaydi**. Bu qurilmaga bog‘liq. **Tekshirilgan:** shu Windows 11 kompyuterida Chrome va Edge faqat ikki ruscha ovozni (Irina, Pavel) ko‘rsatdi — bu yerda o‘zbekcha ham, inglizcha ham **jim** qoladi, ruscha ishlaydi. Telefonlar, maktab kompyuterlari va LMS’ning haqiqiy brauzerida ovozlar ro‘yxati tekshirilmagan |
| Yozib olingan ovoz (ElevenLabs) | Jumla **bo‘laklardan** yig‘iladi (`{ key, text }`: maqtov so‘zi + shu bosqich gapi + yulduz soni …), kalit tilga bog‘liq emas (`cheer.2`, `levelSuccess.bridge-05`, `guide.pressNext.b`). Nutq mexanizmi bo‘laklarni **ketma-ket** ijro etadi: yozuvi bor bo‘lak — audio (`clips.generated.js`), yo‘g‘i — brauzer ovozi. Yozuv yo‘q yoki ovoz yo‘q bo‘lsa o‘yin buzilmaydi. Ro‘yxat: `voice/segments.js` — **uz 148, ru 148 bo‘lak**, jami 7 544 belgi (testda mahkamlangan). `npm run voice:clips:dry` — narx hisobi (hech narsa yuborilmaydi); `npm run voice:clips` — yaratadi va joylaydi (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_UZ`, `ELEVENLABS_VOICE_RU`; model `eleven_v4_turbo`, format `mp3_22050_32`). Kesh `voice-clips/` (to‘langan — saqlang); faqat matni o‘zgargan bo‘lak qayta yaratiladi, eskirgan yozuvni test ushlaydi. Skript haqiqiy ElevenLabs’siz, mahalliy sinov serveri bilan oxirigacha tekshirilgan (haqiqiy API va haqiqiy ovoz sifati — yo‘q) |
| Kod | `voice/speaker.js` (ijro, faqat ovozli faylga kiradi), `voice/segments.js` + `voice/clips.generated.js` + `scripts/make-voice-clips.mjs` (yozuvlar), `i18n/voice.js` (faqat ovoz uchun so‘zlar), `onboarding/voiceLines.js` (jumlalarni yig‘ish), `hooks/useVoiceCues.js` (qachon gapirish), `components/VoiceButton.jsx`, `src/gamelab/GameBase.jsx` (umumiy), `Game.jsx` / `GameVoice.jsx` (ikki kirish). Mock host: `gamelab-host.html?voice=1[&artifact=1]` |

## Qarorlar

| Mavzu | Qaror |
| --- | --- |
| Urinish chegarasi | Har «Ko‘prikni sinash» = 1 urinish. Retry har safar yangi `attemptId` (UUID). Sinov boshlanganda `onAttemptStart({attemptId, modeId:"default", levelId, startedAt})` |
| Yakun | `success` yoki `failure` (sababi `road_gap` / `no_support` / `unstable`). `metrics`: `stars`, `score`, `materialUsed`, `stabilityScore`. `durationSeconds` — faqat shu sinovning faol vaqti (pauza kirmaydi) |
| Chiqish / bosqich almashtirish | Sinov davom etayotgan bo‘lsa bir marta `aborted` (`player_exit` / `level_change`, faqat ma’lum `materialUsed`), keyin `onExit()`. Natija tayyor bo‘lgach chiqish uni `aborted` ga almashtirmaydi |
| Rekord | Faqat `success`: `stars` ↓, `score` ↓, `durationSeconds` ↑. `scoreVersion: 1` |
| Saqlash holati | Sarlavhada chip (idle/saving/queued/saved/error), natija oynasida qator, saqlanmaganlar ro‘yxati va «Qayta yuborish» (`onRetrySave(attemptId)`). `start` xatosi o‘yin davomida ko‘rinadi; `queued` hech qachon «Saqlandi» deb ko‘rsatilmaydi |
| Progress | `completedLevelIds` va joriy `scoreVersion` dagi `bestResult.metrics.stars` bosqich tanlashda yulduz sifatida ko‘rinadi; props yangilanishi o‘yinni qayta boshlamaydi |
| Ko‘rsatma | Holatdan hisoblanadigan robot maslahati (1–3-bosqich reja bilan, 4–5-bosqich faqat bo‘lak turi). `localStorage` yo‘q; `config.onboardingSeen`/`onOnboardingDone` host orqali (GameLab ulamasida `completedLevelIds`/`scopes` da bor bosqichda maslahat ochilmaydi). `content` prop (ixtiyoriy Game.json) qabul qilinadi, ishlatilmaydi. Kontraktga yangi prop qo‘shilmagan |
| Tillar | UZ/RU/EN (`i18n/`), `lang` almashganda holat saqlanadi; noma’lum til → `uz` |
| Izolyatsiya | CSS to‘liq `.bridge-app` ichida; `container-type: size` va barcha moslashuv qoidalari `@container` (host bergan haqiqiy o‘lcham, oyna emas); `html/body/#root` qoidalari faqat `page-reset.css` da (GameLab eksportiga kirmaydi); modal konteyner ichida (`position:absolute`); `inert` DOM atributi orqali (React 18 va 19 uchun bir xil) |
| Eventlar | `onEvent({name, data:{levelId, attemptNumber}})`, ixtiyoriy |

Rewardlar, coin, checkpoint yo‘q (kontraktga muvofiq).

## Tekshiruv (2026-12-20, lokal)

- Birlik/komponent (vitest): **151/151** (`guide.test.js`, `onboarding.component.test.jsx`, hurmat shakli testi, mavjud testlar). ESLint: toza. `build`, `export:gamelab` + `check:gamelab`: o‘tdi (5 bosqich, versiya 2.1.0, 1 987 775 bayt, sha256 4c4288d0…).
- Playwright (`npm run test:e2e`): **69/69** — Chrome desktop, Chrome mobil touch 360×800, Edge, GameLab mock host. Viewportlar: 320×568, 360×640, 360×800, 390×844, 412×915, 568×320, 740×360, 800×360, 844×390, 768×1024, 1024×600, 1024×768, 1366×768, 1920×1080, 1024×551.
- **GameLab mock host (`gamelab-host.html`, `tests/gamelab/`): 19/19**, shu jumladan eksport qilingan `Game.jsx` va 320/360 px konteyner (oyna 1366×768 ichida kichik frame, `?w=&h=`). Xuddi shu 19 test **React 18.3.1** bilan ham **19/19** (`.tools/react18`; React 19 — loyihaning asosiy muhiti).

## Tekshiruv (2026-12-24, lokal; ovozli variant bilan)

- vitest: **221/221** (`npx vitest run --pool=vmThreads` — shu Windows/Node 24 muhitida standart pool «Vitest failed to find the current suite» xatosi beradi, kod emas). ESLint: toza. `export:gamelab:all` + `check`: o‘tdi — `Game.jsx` 2.3.0 (2 044 307 bayt), `Game.voice.jsx` 1.0.0 (2 051 500 bayt).
- Playwright to‘liq to‘plam: **80/80** (nutq bloki qo‘shilishidan oldingi to‘liq yugurish). Keyin `gamelab` loyihasi qayta: **27/27**, shu jumladan ovozli variant (manba va eksport qilingan fayl) va «oddiy o‘yin nutqqa tegmaydi» testi. Nutq sintezatori testlarda yozuvchi bilan almashtirilgan: nima aytilishi tekshirilgan, haqiqiy ovoz eshitilmagan.

## Tekshirilmagan (ovozli variant)

Haqiqiy ovozning sifati va bola uchun tushunarliligi (o‘zbekcha ayniqsa), telefonlarda va LMS iframe’ida nutq sintezatori mavjudligi.

## Tekshirilmagan

Haqiqiy GameLab runtime, backend, barqaror navbat, qurilma testlari (Safari, haqiqiy telefon), iframe sandbox ichida GameLab eksporti (faqat mock host sahifasida ishladi), 1–2-sinf o‘quvchilari bilan usability (matnlar, robot gaplari, tugma o‘lchamlari — haqiqiy bolalarda sinab ko‘rilmagan; o‘qituvchi/metodist ko‘rigi kerak).
