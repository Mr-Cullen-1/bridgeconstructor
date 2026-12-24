# Bridge Master — GameLab JSX kontrakti v1 (2026-12-20, 1–2-sinf versiyasi 2.1.0)

Manba: `handoff/GameLab-JSX-AUTHOR-CONTRACT.md` (tahrir 1.2), §14 «BridgeMaster uchun moslashtirish». Bu hujjat nima qilingani, qarorlar va tekshiruv natijalarini yozadi. Haqiqiy GameLab runtime/backend bilan tekshirilmagan: faqat mock host ishlatilgan.

## Topshiriladigan fayl

`npm run export:gamelab` → `delivery/gamelab/Game.jsx` (bitta UTF-8 fayl, ~1.9 MB, dizayn-paket rasmlari data-URI sifatida ichida). Birinchi qator `// @junior-gamecenter v1`, yagona import — `react`, `export default Game` va literal `export const gameCenterManifest`. Sahna qatlamli 2D (Three.js yo‘q); CSS, **5 bosqich** (`bridge-01…05`), UZ/RU/EN matnlari ichida. `check-gamelab.mjs` manifestni kontrakt §4 bo‘yicha tekshiradi va bosqichlar ro‘yxatiga tenglashtiradi.

Eski `delivery/BridgeMaster.jsx` (LMS contract v1, `onFinished`) **qayta eksport qilinmagan**; u o‘z hujjati va checksumi bilan eskirgan holda qoladi.

## 1–2-sinf versiyasi (2.1.0)

- Auditoriya 6–8 yosh: manifest `ageRange: { min: 6 }`; sinf oralig‘i (1–2) manifestda emas, nashr paytida platformada belgilanadi.
- **Paket 5 bosqich**: `levels/pack.js` → `PACK_SIZE = 5`; eksport va `levelIds` faqat shularni oladi. Qolgan 15 bosqich manba kodida va testlarda saqlangan, lekin topshirilmaydi. Agar 20 bosqichli eski versiya allaqachon nashr qilingan bo‘lsa, `scopes`/rekordlar mos kelishi uchun alohida `gameId` ko‘rib chiqing.
- Yuqoridagi material chizig‘i va «?» tugmasi yulduz olish qoidalarini ochadi. Qoida oynasi qurilishni saqlaydi va urinish boshlamaydi. Natija oynasida yulduzlar, material sarfi va bosqichga mos tabrik ko‘rinadi. 1 yoki 2 yulduz olgan o‘quvchiga keyingi yulduzni olish uchun maslahat beriladi.
- Mashina o‘tmasa 0 yulduz beriladi. O‘tsa, sarf sariq belgigacha (shu jumladan teng) bo‘lsa 3, belgidan oshib, material qolsa 2, material tugasa 1 yulduz beriladi. Tayyor bo‘laklar va qayta urinishlar sarfga kirmaydi.
- Robot yordamchi (2.1.0): holatdan hisoblanadi (`onboarding/guide.js`), skriptsiz. 1-bosqich: A→B→C… har safar bitta nuqta yonadi va qo‘l *bosadi* (sudramaydi); tayyor bo‘lakda namuna chiziq yo‘q; yo‘l tugagach faqat «Yurgizing» tugmasida qo‘l. 2–3-bosqich: yo‘l → ko‘k tugma → «F va A ni ulang!» → «Endi F va B ni ulang!» … → «Ko‘prik tayyor!». 4–5-bosqich: yechim matni yo‘q. × faqat joriy bosqich maslahatini yopadi, robot/«?» qaytaradi; Retry ko‘prikni saqlaydi va muammoli joyni belgilaydi. Murojaat: uz «siz», ru «Вы» (testlanadi). Maslahat urinish yaratmaydi. Audio/TTS yo‘q.
- Matnlar UZ/RU/EN, har biri 1–2-sinf uchun qayta yozilgan (qisqa gaplar).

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

## Tekshirilmagan

Haqiqiy GameLab runtime, backend, barqaror navbat, qurilma testlari (Safari, haqiqiy telefon), iframe sandbox ichida GameLab eksporti (faqat mock host sahifasida ishladi), 1–2-sinf o‘quvchilari bilan usability (matnlar, robot gaplari, tugma o‘lchamlari — haqiqiy bolalarda sinab ko‘rilmagan; o‘qituvchi/metodist ko‘rigi kerak).
