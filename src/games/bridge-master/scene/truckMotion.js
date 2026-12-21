import { getVehiclePose } from "../engine/simulation.js";
import { ROAD } from "./bridgeArt.js";
import { toStage } from "./view.js";

// Hub coordinates on the original 560 × 364 Junior truck.
export const TRUCK = { width: 560, hubs: [109, 369], axleY: 306, radius: 58 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Integrate a trapezoidal speed curve. A collapsing span cuts the cruise short.
function distanceFraction(t, stopping) {
  const ramp = 0.18;
  const end = stopping ? ramp : 0;
  const area = 1 - (ramp + end) / 2;
  if (t < ramp) return t * t / (2 * ramp * area);
  if (t > 1 - end) return 1 - (1 - t) ** 2 / (2 * end * area);
  return (t - ramp / 2) / area;
}

function heightAt(path, x) {
  if (x <= path[0].x) return path[0].y;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    if (x <= b.x) return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
  }
  return path.at(-1).y;
}

export function truckMotion(start, finish, view, run, progress = 0) {
  const bank = Math.min(start.x + view.ox / view.k, (view.width - view.ox) / view.k - finish.x);
  const width = Math.min(176, bank * 0.9);
  const scale = width / TRUCK.width;
  const halfBase = (TRUCK.hubs[1] - TRUCK.hubs[0]) * scale / 2;
  const radius = TRUCK.radius * scale;
  const gap = Math.min(40, (bank - width) / 2);
  const from = start.x - (TRUCK.width - 239) * scale - gap;
  const failed = run?.outcome.status === "failed";
  const limit = failed ? run.failureAtMs / run.durationMs : 1;
  const path = run?.path.length ? run.path.map(toStage) : [start, finish];
  const gapFailure = failed && run.outcome.reasonCode === "roadGap";
  const to = failed
    ? gapFailure ? path.at(-1).x - halfBase : toStage(getVehiclePose(run, limit)).x
    : finish.x + 239 * scale + gap;
  const t = distanceFraction(clamp(progress / limit, 0, 1), !failed);
  const x = from + (to - from) * t;
  // Reproject the axle spacing onto the slope at entry and exit.
  let dx = halfBase, rear, front, angle;
  for (let i = 0; i < 3; i++) {
    rear = heightAt(path, x - dx);
    front = heightAt(path, x + dx);
    angle = Math.atan2(front - rear, 2 * dx);
    dx = halfBase * Math.cos(angle);
  }
  let distance = x - from;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const span = b.x - a.x;
    distance += clamp((x - a.x) / span, 0, 1) * (Math.hypot(span, b.y - a.y) - span);
  }
  const seam = Math.min(...path.flatMap(p => [Math.abs(x + dx - p.x), Math.abs(x - dx - p.x)]));
  return {
    x, y: (rear + front) / 2 + ROAD.contact - radius,
    scale, angle, radius, spin: distance / radius,
    suspension: t > 0 && t < 1 ? Math.max(0, 1 - seam / 12) ** 2 : 0,
  };
}
