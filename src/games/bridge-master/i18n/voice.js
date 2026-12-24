// What the robot says out loud, for children of grades 1–2 (ages 6–8): warm, very short sentences, one idea
// at a time, praise that names the achievement, and failures that never blame the child. The player is
// always addressed politely («siz» / «вы» / "you"). Everything the robot says about the game itself (the
// hints, the warnings, the stage and the star texts) is read from the normal dictionary, so what the child
// hears is exactly what the child sees. Only the words below exist for the voice alone.
export const voiceTexts = {
  uz: {
    listen: "Tinglash",
    repeat: "Takrorlash",
    intro:
      "Salom! Men robot yordamchiman. Mashina narigi qirg‘oqqa o‘tishi kerak. Avval nuqtalarni ulang. Keyin ko‘prik quring. Keyin mashinani yurgizing. Tayyor bo‘lsangiz, «Boshlash» tugmasini bosing!",
    stage: (n) => `${n}-bosqich!`,
    starsLine: (n) => `Siz ${n} ta yulduz oldingiz!`,
    cheers: ["Barakalla!", "Ofarin!", "Juda yaxshi!", "Zo‘r bo‘ldi!"],
    comfort: ["Hechqisi yo‘q!", "Xafa bo‘lmang!", "Hammasi yaxshi bo‘ladi!"],
    tryAgain: "Yana bir bor urinib ko‘ring. Siz uddalaysiz!",
  },
  ru: {
    listen: "Послушать",
    repeat: "Повторить",
    intro:
      "Здравствуйте! Я робот-помощник. Машине нужно проехать на другой берег. Сначала соедините точки. Потом постройте мост. Потом запустите машину. Когда будете готовы, нажмите кнопку «Начать»!",
    stage: (n) => `Уровень ${n}!`,
    starsLine: (n) => (n === 1 ? "Вы получили одну звезду!" : `Вы получили ${n} звезды!`),
    cheers: ["Молодцы!", "Отлично!", "Замечательно!", "Здорово получилось!"],
    comfort: ["Ничего страшного!", "Не расстраивайтесь!", "Всё получится!"],
    tryAgain: "Попробуйте ещё раз. У вас получится!",
  },
  en: {
    listen: "Listen",
    repeat: "Repeat",
    intro:
      "Hi! I am the robot helper. The truck needs to get to the other bank. First, join the dots. Then, build the bridge. Then, send the truck across. When you are ready, press the Start button!",
    stage: (n) => `Level ${n}!`,
    starsLine: (n) => `You got ${n} ${n === 1 ? "star" : "stars"}!`,
    cheers: ["Well done!", "Great job!", "Wonderful!", "Fantastic!"],
    comfort: ["No problem!", "Don’t worry!", "It happens!"],
    tryAgain: "Try once more. I believe in you!",
  },
};
