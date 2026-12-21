import { getVehiclePose } from "../engine/simulation.js";
import { getEdgeKey } from "../engine/graph.js";
import { ROAD } from "./bridgeArt.js";
import { toStage } from "./view.js";
import { roadCurves, roadHeight } from "./roadCurves.js";

export const TRUCK = { width: 560, center: 239, hubs: [109, 369], axleY: 306, radius: 58, size: 176 };
export const HAULER = { width: 800, center: 359, hubs: [109, 234, 609], axleY: 306, radius: 58, size: 254 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function distanceFraction(t, stopping) {
  const ramp = 0.18;
  const end = stopping ? ramp : 0;
  const area = 1 - (ramp + end) / 2;
  if (t < ramp) return t * t / (2 * ramp * area);
  if (t > 1 - end) return 1 - (1 - t) ** 2 / (2 * end * area);
  return (t - ramp / 2) / area;
}

export function truckMotion(start, finish, view, run, progress = 0, vehicle = TRUCK, road) {
  const bank = Math.min(start.x + view.ox / view.k, (view.width - view.ox) / view.k - finish.x);
  const width = Math.min(vehicle.size, bank * (vehicle === HAULER ? .96 : .9));
  const scale = width / vehicle.width;
  const halfBase = (vehicle.hubs.at(-1) - vehicle.hubs[0]) * scale / 2;
  const radius = vehicle.radius * scale;
  const gap = Math.min(40, (bank - width) / 2);
  const from = start.x - (vehicle.width - vehicle.center) * scale - gap;
  const failed = run?.outcome.status === "failed";
  const limit = failed ? run.failureAtMs / run.durationMs : 1;
  const path = run?.path.length ? run.path.map(toStage) : [start, finish];
  const gapFailure = failed && run.outcome.reasonCode === "roadGap";
  const to = failed
    ? gapFailure ? path.at(-1).x - halfBase : toStage(getVehiclePose(run, limit)).x
    : finish.x + vehicle.center * scale + gap;
  const t = distanceFraction(clamp(progress / limit, 0, 1), !failed);
  const x = from + (to - from) * t;
  const pairs = path.slice(1).map((b,i) => [path[i],b]);
  const spans = road && run?.path.length > 1
    ? pairs.map(([a,b],i) => road.get(getEdgeKey(run.path[i].id,run.path[i+1].id)) ?? roadCurves([[a,b]])[0])
    : roadCurves(pairs);
  const heightAt = px => roadHeight(spans,px);
  let dx = halfBase, rear, front, angle;
  for (let i = 0; i < 6; i++) {
    rear = heightAt(x - dx);
    front = heightAt(x + dx);
    angle = Math.atan2(front - rear, 2 * dx);
    dx = halfBase * Math.cos(angle);
  }
  const mid = (rear+front)/2;
  // The tandem wheel has its own suspension and follows the road under it.
  const travel = vehicle.hubs.map(hub => {
    const offset = (hub - vehicle.center) * scale;
    return (heightAt(x + offset*Math.cos(angle)) - mid - offset*Math.sin(angle))/scale;
  });
  let distance = x - from;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const span = b.x - a.x;
    distance += clamp((x - a.x) / span, 0, 1) * (Math.hypot(span, b.y - a.y) - span);
  }
  return {
    x, y: mid + ROAD.contact - radius, travel,
    scale, angle, radius, spin: distance / radius,
    suspension: Math.sin(t*Math.PI*8)*Math.sin(t*Math.PI)*.55,
  };
}
