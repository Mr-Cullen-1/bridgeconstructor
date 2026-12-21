import { expect, it } from "vitest";
import tutorial from "../levels/bridge-01.json";
import levelThree from "../levels/bridge-03.json";
import { solutions } from "./fixtures/solutions.js";
import { createEdge } from "../engine/buildRules.js";
import { calculateStability } from "../engine/stability.js";
import { createTestRun, getSimulationOutcome, getVehiclePose } from "../engine/simulation.js";
import { calculateStars, calculateScore } from "../engine/scoring.js";

it("rejects a duplicate fixed edge substituted for a required fixed segment", () => {
  const built = make(tutorial, [
    ["a", "b"],
    ["b", "c"],
    ["c", "d"],
    ["d", "e"],
  ]);
  const fixed = built.slice(0, 2).map((e) => ({ ...e, isPlayerBuilt: false }));
  const level = { ...tutorial, fixedEdges: fixed };
  const supplied = [fixed[0], { ...fixed[0] }, ...built.slice(2)];
  expect(getSimulationOutcome(level, supplied)).toMatchObject({
    valid: false,
    reasonCode: "invalidGraph",
  });
  expect(createTestRun(level, supplied).outcome.valid).toBe(false);
});

it("accepts semantically identical fixed edges with reversed endpoints and property order", () => {
  const built = make(tutorial, [
    ["a", "b"],
    ["b", "c"],
    ["c", "d"],
    ["d", "e"],
  ]);
  const fixed = built.slice(0, 2).map((e) => ({ ...e, isPlayerBuilt: false }));
  const level = { ...tutorial, fixedEdges: fixed };
  const reversed = fixed.map((e) => ({
    type: e.type,
    cost: e.cost,
    length: e.length,
    isPlayerBuilt: false,
    toNodeId: e.fromNodeId,
    fromNodeId: e.toNodeId,
    id: e.id,
  }));
  const run = createTestRun(level, [...reversed, ...built.slice(2)]);
  expect(run.outcome).toMatchObject({ valid: true, status: "completed" });
  expect(run.path.map((n) => n.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(run.durationMs).toBe(4000);
});

it.each([[null], [undefined], [1], [{}]])(
  "rejects malformed serialized edges without throwing: %j",
  (candidate) => {
    expect(getSimulationOutcome(tutorial, [candidate])).toMatchObject({
      valid: false,
      reasonCode: "invalidGraph",
    });
  },
);

export const braced = {
  ...tutorial,
  id: "fixture",
  budget: 200,
  parBudget: 135,
  stabilityThreshold: 0.8,
  nodes: [
    { id: "a", x: 120, y: 300, type: "anchor" },
    { id: "b", x: 400, y: 300, type: "road" },
    { id: "e", x: 680, y: 300, type: "anchor" },
    { id: "f", x: 400, y: 150, type: "joint" },
  ],
  roadNodeIds: ["a", "b", "e"],
  supportPolicy: "braced",
  buildRules: { ...tutorial.buildRules, maxEdgeLength: 330 },
  stabilityConfig: { wC: 0.6, wT: 0.4, wU: 0.2, wV: 0.1, maxUnbracedSpan: 300 },
};
const make = (l, pairs) =>
  pairs.map(([a, b, t = "road"]) =>
    createEdge(
      l,
      l.nodes.find((n) => n.id === a),
      l.nodes.find((n) => n.id === b),
      t,
    ),
  );
const roads = [
  ["a", "b"],
  ["b", "e"],
];
const weak = make(braced, [
  ...roads,
  ["a", "f", "support"],
  ["b", "f", "support"],
]);
const strong = make(braced, [
  ...roads,
  ["a", "f", "support"],
  ["b", "f", "support"],
  ["e", "f", "support"],
]);
it("crosses the supported first span and collapses the unbraced second span", () => {
  const run = createTestRun(braced, weak);
  expect(run.outcome.weakEdgeId).toBe('["b","e"]');
  expect(run.failureAtMs).toBe(3000);
  expect(getVehiclePose(run, run.failureAtMs / run.durationMs).x).toBe(540);
  expect(run.outcome.collapseEdgeIds).toEqual(['["b","e"]']);
});
it.each([
  ["b", '["a","b"]', 190],
  ["c", '["b","c"]', 330],
  ["e", '["d","e"]', 610],
])("failure follows the missing %s support, including near the finish", (node, edgeId, x) => {
  const edges = make(levelThree, solutions[2]).filter(
    (e) => !(e.type === "support" && [e.fromNodeId, e.toNodeId].includes(node)),
  );
  const run = createTestRun(levelThree, edges);
  expect(run.outcome.status).toBe("failed");
  expect(run.outcome.weakEdgeId).toBe(edgeId);
  expect(getVehiclePose(run, run.failureAtMs / run.durationMs).x).toBeCloseTo(x);
  const reversed = [...edges].reverse().map((e) => ({
    ...e, fromNodeId: e.toNodeId, toNodeId: e.fromNodeId,
  }));
  expect(createTestRun(levelThree, reversed)).toEqual(run);
});
it("collapses the whole unsupported road but leaves a strong bridge intact", () => {
  const roadOnly = make(levelThree, solutions[2].filter(([, , type]) => type !== "support"));
  expect(createTestRun(levelThree, roadOnly).outcome.collapseEdgeIds).toEqual(roadOnly.map((e) => e.id));
  expect(createTestRun(braced, strong).outcome.collapseEdgeIds).toEqual([]);
});
it("simulates discontinuous road and missing bracing as failed attempts", () => {
  expect(getSimulationOutcome(braced, [])).toMatchObject({
    valid: true,
    status: "failed",
    reasonCode: "roadGap",
  });
  expect(getSimulationOutcome(braced, make(braced, roads))).toMatchObject({
    valid: true,
    status: "failed",
    reasonCode: "noSupport",
  });
});
it("drives to the end of a reachable partial road and falls at the gap", () => {
  const partial = make(tutorial, [
    ["a", "b"],
    ["b", "c"],
    ["d", "e"],
  ]);
  const run = createTestRun(tutorial, partial);
  expect(run.outcome).toMatchObject({
    valid: true,
    status: "failed",
    reasonCode: "roadGap",
    weakEdgeId: null,
  });
  expect(run.path.map((n) => n.id)).toEqual(["a", "b", "c"]);
  expect(run.durationMs).toBe(2000);
  expect(run.failureAtMs).toBe(2000);
  const reversed = [...partial]
    .reverse()
    .map((e) => ({ ...e, fromNodeId: e.toNodeId, toNodeId: e.fromNodeId }));
  expect(createTestRun(tutorial, reversed)).toEqual(run);
});
it("gives an empty bridge a finite approach to the starting cliff", () => {
  const run = createTestRun(tutorial, []);
  expect(run.outcome.valid).toBe(true);
  expect(run.path.map((n) => n.x)).toEqual([72, 120]);
  expect(run.durationMs).toBeGreaterThan(0);
  expect(run.failureAtMs).toBe(run.durationMs);
});
it("gives weak and strong valid bridges different deterministic outcomes", () => {
  expect(getSimulationOutcome(braced, weak)).toMatchObject({
    valid: true,
    status: "failed",
  });
  expect(getSimulationOutcome(braced, strong)).toMatchObject({
    valid: true,
    status: "completed",
    stabilityScore: 0.9,
  });
});
it("accepts exact threshold and rejects just below it", () => {
  expect(
    getSimulationOutcome({ ...braced, stabilityThreshold: 0.9 }, strong).status,
  ).toBe("completed");
  expect(
    getSimulationOutcome({ ...braced, stabilityThreshold: 0.9001 }, strong)
      .status,
  ).toBe("failed");
});
it("preserves outcome, weak point and vehicle path under shuffled reversed edges", () => {
  const before = JSON.stringify(strong);
  const reordered = [...strong]
    .reverse()
    .map((e) => ({ ...e, fromNodeId: e.toNodeId, toNodeId: e.fromNodeId }));
  expect(createTestRun(braced, reordered)).toEqual(
    createTestRun(braced, strong),
  );
  expect(JSON.stringify(strong)).toBe(before);
});
it("awards tutorial completion without requiring support", () => {
  const edges = make(tutorial, [
    ["a", "b"],
    ["b", "c"],
    ["c", "d"],
    ["d", "e"],
  ]);
  expect(getSimulationOutcome(tutorial, edges)).toMatchObject({
    valid: true,
    status: "completed",
    stabilityScore: 1,
  });
  expect(createTestRun(tutorial, edges).durationMs).toBe(4000);
});
it("disconnected decorative triangles do not increase stability", () => {
  const l = {
    ...braced,
    nodes: [
      ...braced.nodes,
      { id: "x", x: 1, y: 1, type: "joint" },
      { id: "y", x: 2, y: 2, type: "joint" },
      { id: "z", x: 3, y: 1, type: "joint" },
    ],
  };
  const decoration = make(l, [
    ["x", "y", "support"],
    ["y", "z", "support"],
    ["z", "x", "support"],
  ]);
  expect(calculateStability(l, [...strong, ...decoration]).score).toBe(0.9);
});
it.each([
  ["failed", 0, 1, 0],
  ["completed", 80, 1, 1],
  ["completed", 79, 1, 2],
  ["completed", 57, 0.8, 2],
  ["completed", 56, 0.8, 3],
  ["completed", 56, 0.9, 3],
])("assigns stars for %s %i %f", (status, materialUsed, stabilityScore, want) =>
  expect(
    calculateStars(tutorial, { status, materialUsed, stabilityScore }),
  ).toBe(want),
);
it("keeps score finite and fails safely for invalid numeric input", () => {
  expect(
    calculateScore(tutorial, {
      status: "failed",
      materialUsed: 0,
      stabilityScore: 1,
    }),
  ).toBe(0);
  expect(
    calculateScore(tutorial, {
      status: "completed",
      materialUsed: 56,
      stabilityScore: 1,
    }),
  ).toBe(825);
  expect(
    calculateScore(tutorial, {
      status: "completed",
      materialUsed: NaN,
      stabilityScore: 1,
    }),
  ).toBe(0);
});
