# Bridge Master

Junior IT Academy GameLab uchun React asosidagi ko‘prik qurish o‘yini. Dunyo — «Junior Bridge Constructor» dizayn paketidan olingan qatlamli 2D (2.5D) illustratsiya: osmon, tog‘lar, daryo, qoyalar, daraxtlar, yo‘l, yuk mashinasi va robot; boshqaruv — paketning SVG panellari va tugmalari; nuqtalar accessible SVG hit-targetlar. **1–2-sinf (6–8 yosh)** uchun barcha 20 bosqich bitta `delivery/gamelab/Game.jsx` fayliga kiritiladi. O‘yin bosqichlarni to‘rt sahifada beshtadan ko‘rsatadi. Alohida JSON yuklash talab qilinmaydi. Ekran minimal: orqaga, bosqich nomi, ovoz, pauza; robot bitta qisqa gap aytadi va barmoq bilan ko‘rsatadi; 1-bosqichda faqat «Yurgizing» tugmasi (yo‘l tayyor bo‘lgach) chiqadi. Road/support qurilishi, taxta byudjeti (raqamsiz chiziq + yulduz belgisi), undo/redo/delete va deterministik ko‘prik tekshiruvi mavjud. WebGL va Three.js kerak emas.

Interfeys butun viewportga moslashadi: o‘yin, boshqaruv va asosiy modallar uchun sahifa scrolli kerak emas. Mobil qurilmada ham nuqtalar ketma-ket tap bilan ulanadi.

Dizayn: to‘q indigo shisha panellar, oltin/yashil aksentlar, robot-maskot (pozalar holatga qarab o‘zgaradi). Yuqorida bosqich, material, qurilish rejimi, ovoz va pauza; pastda robot maslahati va asboblar paneli (Yo‘l/Tayanch, Bekor/O‘chirish/Qayta, Sinash). Qolgan material, joriy bosqich, erishilgan yulduzlar va keyingi qadam haqiqiy o‘yin holatidan ko‘rsatiladi. Kirish, tanaffus, natija va bosqich tanlash oynalari bir xil uslubda. [2026-11-16 UI tekshiruvi](docs/qa/workshop-ui-2026-11-16.md).

## Ishga tushirish

Node.js **22.12+** kerak. Ushbu muhitda Node 24.18.0 va npm 12.0.2 tekshirildi.

```powershell
npm.cmd ci
npm.cmd run dev
```

Brauzerda terminal ko‘rsatgan lokal manzilni oching. Standart: `http://127.0.0.1:5173/`.

```powershell
npm.cmd run test -- --run
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
```

E2E konfiguratsiyasi o‘rnatilgan **Google Chrome** va **Microsoft Edge** bilan ishlaydi. Mobile sinovlari Chrome touch/viewport emulyatsiyasi; haqiqiy Android/iPhone sinovi emas. Hisobot: `playwright-report/index.html`; screenshotlar: `output/playwright/`.

## O‘ynash

1. `Qurishni boshlash` tugmasini bosing.
2. `Yo‘l` rejimida bir nuqtani, so‘ng ikkinchisini bosing.
3. Keyingi bosqichlarda `Tayanch` rejimida yuqoridagi nuqtalar orqali mustahkam konstruksiya yarating.
4. Istalgan paytda `Ko‘prikni sinash`ni bosing — bo‘sh, chala yoki tayanchsiz ko‘prik ham sinaladi. Yo‘l uzilgan bo‘lsa mashina mavjud yo‘l oxirida yiqiladi; natijadan keyin qurilishni saqlagan holda tuzatib, qayta urinishingiz mumkin.

Klaviatura: **Tab** fokus, **Enter/Space** tanlash, **Esc** tanlovni bekor qilish, **Delete/Backspace** tanlangan kesmani o‘chirish, **Ctrl/Cmd+Z** undo, **Ctrl/Cmd+Y** (yoki Ctrl+Shift+Z) redo. Touch ham ikki marta ketma-ket nuqta tanlash orqali ishlaydi; drag shart emas.

**Robot yordamchi (ko‘rsatma).** Qadamlar skripti yo‘q: `onboarding/guide.js` dagi sof `getGuide()` funksiyasi har safar *haqiqiy holat*dan (bosqich, mavjud bo‘laklar, tanlangan nuqta, faol asbob, dvijok bahosi) robot matnini, qo‘l ishora qiladigan joyni, namuna chiziqni va (muvaffaqiyatsiz sinovdan keyin) muammoli joyni hisoblaydi. Shuning uchun Ctrl+Z / Ctrl+Y, o‘chirish, Esc, Qayta urinish, pauza va bosqich almashtirish hech qachon eskirgan maslahat qoldirmaydi, va fixture’dagi yagona yechimga bog‘liq emas — dvijok qoidalariga mos har qanday to‘g‘ri qurilma tan olinadi. 1–3-bosqichlar «reja» bilan o‘rgatiladi (1-bosqich: A→B→C… nuqtama-nuqta bosish, qo‘l *bosadi*, sudramaydi; 2–3: yo‘l → «Tayanch» tugmasi → har bir tayanch «F va A ni ulang!»), 4–20-bosqichlarda faqat qaysi turdagi bo‘lak yetishmasligi aytiladi, to‘liq yechim hech qachon ko‘rsatilmaydi. Qo‘l, rang halqa va chiziq `GuideOverlay.jsx` da chiziladi: bosishni to‘smaydi, o‘yinni qoraytirmaydi, topilmagan element chizilmaydi. × tugmasi faqat joriy bosqich maslahatini yopadi; robotni (yoki «?» belgisini) bosish uni qaytaradi va qurilgan ko‘prik joyida qoladi. Hech narsa brauzer xotirasiga yozilmaydi; host `config.onboarding: false` bilan o‘chirishi mumkin, `config.onboardingSeen` (bosqich id’lari yoki `"*"`) va `config.onOnboardingDone(lessonId)` saqlanadi (bosqich muvaffaqiyatli o‘tilganda chaqiriladi). Testlar: `__tests__/guide.test.js`, `__tests__/onboarding.component.test.jsx`, `tests/e2e/onboarding.spec.js`.
**Murojaat.** Matnlarning hammasi hurmat shaklida: o‘zbekcha «siz», ruscha «Вы» (`i18n.test.js` buni avtomatik tekshiradi).
**Layout konteynerga qarab.** `.bridge-app` — `container: bm / size`; barcha moslashuvchan qoidalar `@container` (oynaga emas, host bergan haqiqiy o‘lchamga) bilan yozilgan. Mobil yuqori panel: 1-qator orqaga + bosqich nomi + ovoz + pauza, 2-qator saqlash belgisi va taxta shkalasi — bir-birini hech qachon yopmaydi.

Pause va yashirin browser tab vaqtni/animatsiyani to‘xtatadi. Sound dastlab o‘chiq; yoqilganda yengil sintezlangan UI ovozi mavjud. Reduced-motion sozlamasi animatsiyani qisqartiradi.

## Arxitektura

- `src/games/bridge-master/engine/` — React/DOMsiz graph, build rules, narx, stability, simulation, scoring va reducer.
- `levels/bridge-01.json` … `bridge-20.json` — koordinatalar, budget, cheklovlar va thresholdlar.
- `components/` — canvas lifecycle, kameraga mos accessible SVG input, boshqaruv va modallar.
- `scene/` — qatlamli 2D sahna (`scene2d.js`), stage↔ekran geometriyasi (`view.js`) va ovoz sintezi.
- `assets/design/` — dizayn paketidan generatsiya qilingan WebP/SVG assetlar (`index.js` ularni nomi bilan beradi).
- `hooks/` — input, o‘yin holati, RAF lifecycle, preferences va LMS eventlari.
- `i18n/uz.js` — interfeys matnlari; level nomlari level konfiguratsiyasida.
- `adapters/` — xavfsiz callback adapteri va lokal mock event log.
- `__tests__/fixtures/solutions.js` — test-only yechimlar; o‘yin bundle’iga kirmaydi.

Narx: `ceil(length * costPerUnit)` har segment uchun alohida. Narx world koordinatalardan hisoblanadi, ekran o‘lchami uni o‘zgartirmaydi. Fixed segmentlar o‘yinchi budgetidan olinmaydi.

Stability: `clamp(wC*C + wT*T - wU*U - wV*V, 0, 1)`; natija 6 kasrga yaxlitlanadi. C — anchor connectivity, T — tanlangan road pathni uchburchak bilan qoplash, U — tayanchsiz/uzun oraliq riski, V — bitta support yo‘qolishiga sezuvchanlik. Tutorial minimal support policy bilan ishlaydi. Keyingi levellarda ichki road node’lar support-only yo‘l orqali anchorga ulangan bo‘lishi kerak.

Bu **o‘yin modeli**, haqiqiy ko‘prikning muhandislik xavfsizligini hisoblaydigan simulyator emas. Natija oldindan hisoblanadi; vizual animatsiya natijani o‘zgartirmaydi.

Sahna DOM va CSS orqali chiziladi (`src/games/bridge-master/scene/scene2d.js`): qatlamlar (fon plitasi, suv, qirg‘oq plitalari, daraxtlar, yo‘l, ko‘prik, mashina, zarrachalar) 1600×900 «stage»da turadi va ko‘prik HUD orasidagi bo‘sh joyga sig‘ishi uchun masshtablanadi (`scene/view.js`). Reduced motionda bulut/suv animatsiyasi o‘chadi; mashinaning sinov natijasi saqlanadi.

**Dizayn paketi va assetlar.** Asl paket (40 MB) `design-source/` papkasida turadi va git’ga kirmaydi. `node scripts/make-design-assets.mjs` uni kesib, kichraytirib `src/games/bridge-master/assets/design/` ga (WebP + SVG, ~1.2 MB) yozadi; o‘yin ularni data URI sifatida o‘z ichiga oladi, shuning uchun LMS sandbox (`img-src data:`) va bitta-fayl eksport ishlaydi. Shrift: Nunito (GameLab hostida bor; standalone ilovada `public/nunito.woff2`).

## LMS chegarasi

```jsx
import BridgeMaster from './games/bridge-master';

<BridgeMaster
  classLevel={2}
  lang="uz"
  onFinished={result => console.log(result)}
  onExit={metadata => console.log(metadata)}
  config={{ onEvent: event => console.log(event), edgeEvents: false }}
/>
```

Callbacks optional. `onFinished` faqat muvaffaqiyatli level yakunida, bir session uchun bir marta; Retry shu sessionni saqlaydi, Replay/Next yangi session ochadi. Bir xil mount davomida config/level pack almashtirish uchun komponentni yangi `key` bilan qayta oching.

Server, auth, real LMS API, reward va progress persistence ulanmagan. Progress va yulduzlar faqat joriy sahifa xotirasida; refresh qayta boshlaydi. `classLevel` metadata; sinflar uchun alohida tasdiqlangan pack hali yo‘q. Tafsilot: [LMS contract](docs/contracts/bridge-master-lms.md).

## Skill va muhit

`playwright` skilli rasmiy `openai/skills` repozitoriysidan foydalanuvchining `.codex/skills/playwright/` papkasiga o‘rnatildi. `executing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion` va React quality skilllari oldindan mavjud edi.

Dependencylar `package-lock.json` bilan qayd etilgan. ESLint 9.39.5 vaqtincha ishlatilmoqda: o‘rnatish paytidagi ESLint 10 dependency auditi minimatch ogohlantirishini ko‘rsatdi; ESLint 9 daraxtida audit toza. ESLint 9 deprecated; xavfsiz, qo‘llab-quvvatlanadigan yangi versiyaga alohida yangilash kerak.

[Vite rasmiy qo‘llanmasi](https://vite.dev/guide/) va [Vitest rasmiy qo‘llanmasi](https://vitest.dev/guide/) bilan muhit talablari tekshirildi.

- [Master spec](BRIDGE_MASTER_SPEC.md)
- [Bajarish rejasi](docs/superpowers/plans/2026-11-12-bridge-master-mvp.md)
- [Ish qaydlari](docs/implementation-progress.md)
- [QA natijalari](docs/qa/bridge-master.md)
- [Haqiqiy telefon va o‘quvchi sinovi yo‘riqnomasi](docs/qa/playtest-guide.md)

## GameLab JSX (kontrakt v1)

```powershell
npm.cmd run export:gamelab   # delivery/gamelab/Game.jsx + manifest tekshiruvi
npm.cmd run export:gamelab:voice   # delivery/gamelab/Game.voice.jsx (robot ovozi bilan, alohida o‘yin) + tekshiruv
npm.cmd run export:gamelab:all    # ikkalasi
npm.cmd run voice:clips:dry       # ElevenLabs yozuvlari: bo'laklar, belgilar, narx (hech narsa yuborilmaydi)
npm.cmd run voice:clips           # yozuvlarni yaratadi va Game.voice.jsx uchun joylaydi (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_UZ/RU kerak)
npm.cmd run test:gamelab     # eksport + mock host brauzer testlari (dev server kerak emas, avtomatik ishga tushadi)
```

Kirish: `src/gamelab/Game.jsx` (props: `context, lang, progress, saveState, onAttemptStart, onAttemptEnd, onRetrySave, onExit, onEvent`). Mock host: `gamelab-host.html` (`?lang=ru&save=error|offline&artifact=1&voice=1`). Tafsilot va qarorlar: [GameLab v1](docs/contracts/gamelab-v1.md). Matnlar UZ/RU/EN (`src/games/bridge-master/i18n/`). Kirish oynasi 1–2-sinf uchun: sarlavha, 3 ta rasmli qadam («Nuqtalarni ulang → Ko‘prik quring → Mashinani yurgizing») va bitta katta «Boshlash» tugmasi (referencelar/ dizayniga mos). Matnlar juda qisqa. Oddiy `Game.jsx` jim; ovozli variant — alohida `Game.voice.jsx` (brauzer nutq sintezatori, tashqi resurs yo‘q; tafsilot: [GameLab v1](docs/contracts/gamelab-v1.md#ovozli-variant-deliverygamelabgamevoicejsx-2026-12-24)).

## Platforma darsi (ZIP v2, ovozni platforma yasaydi)

[delivery/BridgeMasterLesson.zip](delivery/BridgeMasterLesson.zip): `lesson.json`, `lesson.analytics.json`, `src/Lesson.jsx` (hamkor o‘yin Block Puzzle dagi shu format bo‘yicha).

```
npm.cmd run export:lesson   # paketni yig‘adi
npm.cmd run test:lesson     # paket tarkibi + haqiqiy Lesson.jsx ni soxta @lesson/runtime bilan Chrome'da ishga tushiradi
npm.cmd run voice:cost      # ovoz narxi (faqat hisoblaydi, hech narsa yubormaydi)
```

- Ovozni platforma ElevenLabs bilan o‘zi yasaydi: fayl `LESSON_AUDIO` ni eksport qiladi (296 nutq = 148 bo‘lak × uz/ru, `required: false`), o‘yin `useAudio([{ speechId }])` bilan nutqni id bilan so‘raydi. Fayl faqat `react` va `@lesson/runtime` ni import qiladi; kalit, so‘rov, brauzer ovozi yo‘q.
- Ovoz id'lari darsdagilar bilan bir xil: uz `RaNVfTYq3HYeFPLng6XN`, ru `pt59eUh1t64I0oYRF5j2`. Matn `[O'zbekcha talaffuz] [measured, clear] …` ko‘rinishida; maqtov va xushxabar `[warm, proud, approving]`.
- Robotning har bir gapi bir necha bo‘lakdan iborat (maqtov so‘zi + shu bosqich gapi + yulduz soni), platforma ularni ketma-ket o‘ynaydi. Bo‘lak ro‘yxati: `src/games/bridge-master/voice/segments.js`; id'lar `b001…` (`src/lesson/speech.js`).
- Tillar faqat uz va ru (`lesson.json`); til platformadan `lang` bilan keladi.
- Tugash: birinchi chidagan ko‘prikda `onFinished({ contractVersion: 1, passed: true, results, analytics, meta })` bir marta; bosqich, yulduz, ball va material `analytics.custom.game` ichida. Savol yo‘qligi uchun foiz yo‘q.
- Tekshirilmagan: haqiqiy platforma ichida ishlashi (`@lesson/runtime` bu yerda soxta nusxa) va haqiqiy ElevenLabs ovozi.

## Bitta JSX orqali LMSga topshirish (eski LMS v1 — **eskirgan**)

> Bu bo‘lim GameLab’dan oldingi LMS v1 uchun. 1–2-sinf qayta dizaynidan keyin `delivery/BridgeMaster.jsx`, `test:lms` va `docs/qa/` qayta eksport/yangilanmagan; GameLab uchun faqat yuqoridagi `export:gamelab` ishlatiladi.

Tayyor fayllar: [BridgeMaster.jsx](delivery/BridgeMaster.jsx) va [LMS dev jamoasi uchun hujjat](delivery/LMS-INTEGRATION.md).
O‘yin, CSS, 20 ta level va Three.js bir JSX ichida; host faqat React runtime va callback transportini beradi. Kontent versiyasi `1.1.0`, callback kontrakti `v1`. Bosqichlar beshtadan to‘rtta sahifada tanlanadi; oyna joriy bosqich sahifasida ochiladi.

```powershell
npm.cmd run export:lms
npm.cmd run test:lms
```

`export:lms` mavjud source’dan bitta artifact chiqaradi va Reactdan boshqa import/chunk qolmaganini tekshiradi.
`test:lms` aynan shu artifactni sandbox iframe ichida ishga tushirib, barcha 20 level, callbacks, qulash/repair va mobil viewportni tekshiradi. [20 bosqichli paket tekshiruvi](docs/qa/twenty-levels-2026-11-16.md).
Mahalliy LMS ko‘rinishini qo‘lda ochish: eksportdan keyin `npm.cmd run preview:lms`, so‘ng `http://127.0.0.1:4174`.
Bu lokal QA runner; live LMS upload, backend, auth, durable outbox yoki publish xizmatini amalga oshirmaydi.
