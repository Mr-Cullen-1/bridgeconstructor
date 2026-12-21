import { expect, it } from "vitest";
import { createView, toStage } from "../scene/view.js";
import { TRUCK, truckMotion } from "../scene/truckMotion.js";
import { ROAD } from "../scene/bridgeArt.js";
import { levels } from "../levels/index.js";

const path = (index) => levels[index].roadNodeIds.map(id => levels[index].nodes.find(n => n.id === id));
const run = { path: path(0), outcome: { status: "completed" } };
const start = toStage(run.path[0]), finish = toStage(run.path.at(-1));

it.each([[320,568],[393,852],[1366,768],[844,390]])("parks on the banks and rolls without sliding at %ix%i", (w,h) => {
  const view = createView(w,h,{top:90,bottom:160});
  const at = progress => truckMotion(start,finish,view,run,progress);
  const a = at(0), b = at(1);
  expect(a.x + (TRUCK.width - 239) * a.scale).toBeLessThan(start.x);
  expect(b.x - 239 * b.scale).toBeGreaterThan(finish.x);
  expect(view.ox + (a.x - 239 * a.scale) * view.k).toBeGreaterThan(0);
  expect(view.ox + (b.x + 321 * b.scale) * view.k).toBeLessThan(w);
  expect(b.spin * b.radius).toBeCloseTo(b.x - a.x);
  expect(at(.1).x - a.x).toBeLessThan(at(.5).x - at(.4).x);
  expect(b.x - at(.9).x).toBeLessThan(at(.5).x - at(.4).x);
});

it("keeps both tyres on the incline and across both slope transitions", () => {
  const slope = { ...run, path: path(4) };
  const end = toStage(slope.path.at(-1));
  const view = createView(1366,768);
  for (let i = 0; i <= 100; i++) {
    const pose = truckMotion(start,end,view,slope,i/100);
    for (const side of [-1,1]) {
      const dx = side * 130 * pose.scale;
      const x = pose.x + dx * Math.cos(pose.angle);
      const y = pose.y + dx * Math.sin(pose.angle) + pose.radius;
      // Flat banks ease into the constant gradient over the first and last span.
      const u = Math.min(4,Math.max(0,4*(x-start.x)/(end.x-start.x)));
      const ease = t => t*t*(2-t);
      const f = (u<1 ? ease(u) : u>3 ? 4-ease(4-u) : u)/4;
      expect(y).toBeCloseTo(start.y + f * (end.y - start.y) + ROAD.contact, 2);
    }
  }
});

it("stops the front axle exactly at the missing span", () => {
  const gap = { path: run.path.slice(0,2), failureAtMs: 1000, durationMs: 1000, outcome: {status:"failed",reasonCode:"roadGap"} };
  const pose = truckMotion(start,finish,createView(393,852),gap,1);
  expect(pose.x + 130 * pose.scale).toBeCloseTo(toStage(gap.path[1]).x);
});
