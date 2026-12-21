import { it, expect } from "vitest";
import { ROAD } from "../scene/bridgeArt.js";
import { levels } from "../levels/index.js";
import { roadCurves } from "../scene/roadCurves.js";
import { truckMotion, HAULER } from "../scene/truckMotion.js";
import { toStage, createView } from "../scene/view.js";

it("joins opposite slopes smoothly, including the transition from each bank", () => {
  const nodes = [{x:0,y:100},{x:100,y:50},{x:200,y:75},{x:300,y:100}];
  const [up, down, end] = roadCurves([[nodes[1], nodes[0]], [nodes[1], nodes[2]], [nodes[2], nodes[3]]]);
  expect(up.at(0)).toBe(100);
  expect(up.at(100)).toBe(50);
  expect(up.at(.01)).toBeCloseTo(100, 5);
  expect(up.at(99.99)).toBeCloseTo(down.at(100.01), 5);
  expect((down.at(200)-down.at(199.99))/.01).toBeCloseTo(.25, 3);
  expect((end.at(200.01)-end.at(200))/.01).toBeCloseTo(.25, 3);
  expect(end.at(299.99)).toBeCloseTo(100, 5);
});

it("uses only built spans when a pupil skips a point", () => {
  const [span] = roadCurves([[{x:10,y:60},{x:230,y:60}]]);
  expect(span.at(120)).toBe(60);
});

it("introduces a slower, heavier vehicle at level 10 and still fits both banks on mobile", () => {
  const light = levels[8], heavy = levels[9];
  expect(light.vehicle.kind).not.toBe("hauler");
  expect(heavy.vehicle.kind).toBe("hauler");
  expect(heavy.vehicle.speed).toBeLessThan(light.vehicle.speed);
  expect(heavy.stabilityThreshold).toBeGreaterThan(light.stabilityThreshold);
  expect(HAULER.hubs).toHaveLength(3);
  for (const level of levels.slice(9)) {
    expect(level.vehicle.kind).toBe("hauler");
    const path = level.roadNodeIds.map(id => level.nodes.find(n => n.id === id));
    const start = toStage(path[0]), finish = toStage(path.at(-1));
    const run = { path, outcome: {status:"completed"} };
    for (const w of [320,393,1366]) {
      const v = createView(w,768,{top:90,bottom:160},level.vehicle.kind);
      const at = t => truckMotion(start,finish,v,run,t,HAULER);
      const a = at(0), b = at(1);
      expect(a.x + (HAULER.width-HAULER.center)*a.scale).toBeLessThan(start.x);
      expect(b.x - HAULER.center*b.scale).toBeGreaterThan(finish.x);
      expect(v.ox + (a.x-HAULER.center*a.scale)*v.k).toBeGreaterThan(0);
      expect(v.ox + (b.x+(HAULER.width-HAULER.center)*b.scale)*v.k).toBeLessThan(w);
    }
  }
});

// A rigid front/rear axle line alone would leave the middle wheel in mid-air
// on the valley, or sink it into the crest. Test all three rendered contacts.
it("keeps the tandem axle on the road through the uneven banks", () => {
  const level = levels[13];
  const path = level.roadNodeIds.map(id => level.nodes.find(n => n.id === id));
  const points = path.map(toStage);
  const spans = roadCurves(points.slice(1).map((p,i) => [points[i],p]));
  const v = createView(1366,768,{top:90,bottom:160},"hauler");
  const run = { path, outcome: {status:"completed"} };
  let maxTravel = 0;
  for (let i = 0; i <= 100; i++) {
    const p = truckMotion(points[0],points.at(-1),v,run,i/100,HAULER);
    HAULER.hubs.forEach((hub,j) => {
      const dx = (hub - HAULER.center)*p.scale;
      const x = p.x + dx*Math.cos(p.angle);
      const y = p.y + dx*Math.sin(p.angle) + p.travel[j]*p.scale + p.radius;
      const surface = spans.find(s => s.b.x >= x) ?? spans.at(-1);
      expect(y).toBeCloseTo(surface.at(x) + ROAD.contact, 3);
    });
    maxTravel = Math.max(maxTravel,Math.abs(p.travel[1]*p.scale));
  }
  expect(maxTravel).toBeGreaterThan(2);
});
