import { PACK_SIZE } from "./pack.js";
import first from "./bridge-01.json";
import second from "./bridge-02.json";
import third from "./bridge-03.json";
import fourth from "./bridge-04.json";
import fifth from "./bridge-05.json";
import level6 from "./bridge-06.json";
import level7 from "./bridge-07.json";
import level8 from "./bridge-08.json";
import level9 from "./bridge-09.json";
import level10 from "./bridge-10.json";
import level11 from "./bridge-11.json";
import level12 from "./bridge-12.json";
import level13 from "./bridge-13.json";
import level14 from "./bridge-14.json";
import level15 from "./bridge-15.json";
import level16 from "./bridge-16.json";
import level17 from "./bridge-17.json";
import level18 from "./bridge-18.json";
import level19 from "./bridge-19.json";
import level20 from "./bridge-20.json";
export const levels = [first, second, third, fourth, fifth,
  level6, level7, level8, level9, level10, level11, level12, level13, level14, level15, level16, level17, level18, level19, level20
];
// The level pack the game ships (grades 1-2). `levels` keeps every bridge for tests and later packs.
export const kidsLevels = levels.slice(0, PACK_SIZE);
