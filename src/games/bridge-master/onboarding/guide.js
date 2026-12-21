// The robot's guide. It is a pure function of the real game state: the level, the edges that exist
// right now, what is selected and which tool is active. Nothing here remembers what was "already
// taught", so undo, redo, delete, Esc, retry and level changes can never leave it on a stale step.
//
//   getGuide(...) → { kind, say: [key, ...params], handTarget, cueNodeId, ghost, marks, warnEdge }
//     kind        what the child has to do next (see KINDS below)
//     say         a key of `t.guide` and its parameters; the dictionaries hold every word
//     handTarget  the `data-tour` name the pointing hand touches (a node, a tool button or the test button)
//     cueNodeId   the one node that glows yellow ("press this one")
//     ghost       a single dashed line: the piece about to be built (only once its first end is chosen)
//     marks       nodes to ring in orange after a failed test: "look here"
//     warnEdge    the weak piece, outlined after a failed test
//
// Levels 1-3 teach with a *plan*: the road pairs and, from level 2, the support pairs the lesson walks
// through. The plan only decides what to point at. Whether the bridge is ready comes from the engine
// (`getSimulationOutcome`), so any other valid construction is recognised too. Levels 4–20 have no
// plan: the robot only says what kind of piece is missing and never lists the answer.
import { getEdgeKey, findPath } from "../engine/graph.js";
import { getSimulationOutcome } from "../engine/simulation.js";

export const KINDS = ["edge", "ready", "road-tool", "road", "support-tool", "support", "road-more", "support-more", "weak"];

const pairsOf = (ids) => ids.slice(1).map((id, i) => [ids[i], id]);

// Lesson plans: which pieces to point at, in order. `joint` is the top point the supports hang from.
const PLANS = {
  "bridge-01": (level) => ({ roads: pairsOf(level.roadNodeIds), supports: [] }),
  "bridge-02": () => ({ roads: [["a", "b"], ["b", "e"]], supports: [["f", "a"], ["f", "b"], ["f", "e"]] }),
  "bridge-03": (level) => ({
    roads: pairsOf(level.roadNodeIds),
    supports: level.roadNodeIds.map((id) => ["f", id]),
  }),
};

// The lesson (full walk-through with the hand) for a level, or null.
export function lessonFor(level) {
  const build = PLANS[level?.id];
  if (!build) return null;
  const plan = build(level);
  const ids = new Set(level.nodes.map((n) => n.id));
  const known = [...plan.roads, ...plan.supports].every((pair) => pair.every((id) => ids.has(id)));
  return known ? { id: level.id, ...plan } : null;
}

const has = (edges, [a, b], type) => edges.some((e) => e.id === getEdgeKey(a, b) && (!type || e.type === type));
const none = { handTarget: null, cueNodeId: null, ghost: [], marks: [], warnEdge: null };

// One piece, built from its two ends: which end to press now.
function pressPair(pair, selected, type, key) {
  const [a, b] = pair;
  if (selected === a || selected === b) {
    const other = selected === a ? b : a;
    return { ...none, say: ["pressNext", other], handTarget: `node-${other}`, cueNodeId: other, ghost: [{ from: selected, to: other, type }] };
  }
  if (selected) {
    // Some other point is selected: tapping it again drops the selection, which is the way back.
    return { ...none, say: ["wrongDot", selected], handTarget: `node-${selected}` };
  }
  return { ...none, say: key ?? ["pressDot", a], handTarget: `node-${a}`, cueNodeId: a };
}

export function getGuide({ level, edges, selectedNodeId = null, selectedEdgeId = null, activeEdgeType = "road", afterFailure = null }) {
  const outcome = getSimulationOutcome(level, edges);
  const ready = outcome.valid && outcome.status === "completed";
  const player = edges.filter((e) => e.isPlayerBuilt);
  const plan = lessonFor(level);
  const roadDone = Boolean(
    findPath(edges.filter((e) => e.type === "road"), level.startNodeId, level.finishNodeId, level.nodes),
  );

  if (selectedEdgeId) return { ...none, kind: "edge", say: ["pieceSelected"], handTarget: "remove" };
  if (ready && !plan) return { ...none, kind: "ready", say: ["tryBridge"] };
  if (ready) return { ...none, kind: "ready", say: ["ready"], handTarget: "test" };

  // ---- 1. the road ----
  if (!roadDone) {
    if (activeEdgeType === "support") {
      return { ...none, kind: "road-tool", say: ["roadTool"], handTarget: "tool-road" };
    }
    if (plan) {
      const pair = plan.roads.find((p) => !has(edges, p, "road"));
      if (pair) {
        const first = !player.length && pair === plan.roads[0];
        const say = first ? [level.id === "bridge-01" ? "firstDot" : "roadFirst"] : undefined;
        return { ...pressPair(pair, selectedNodeId, "road", say), kind: "road" };
      }
    }
    // No plan (levels 4–20, or a custom level): say what is needed, never which pieces.
    if (selectedNodeId) return { ...none, kind: "road-more", say: ["chooseNext"], cueNodeId: null };
    if (afterFailure) {
      const reached = level.roadNodeIds.filter((id) =>
        findPath(edges.filter((e) => e.type === "road"), level.startNodeId, id, level.nodes),
      );
      const last = reached.at(-1) ?? level.startNodeId;
      return { ...none, kind: "road-more", say: ["gapHere"], cueNodeId: last, marks: [last] };
    }
    return { ...none, kind: "road-more", say: [player.length ? "roadMore" : "roadFirst"] };
  }

  // ---- 2. the road is joined, but the bridge is not strong enough yet ----
  const weakPair = afterFailure && outcome.weakEdgeId ? JSON.parse(outcome.weakEdgeId) : null;
  const warnEdge = weakPair ?? null;
  if (plan?.supports.length) {
    const pair = plan.supports.find((p) => !has(edges, p, "support"));
    const builtSupports = plan.supports.filter((p) => has(edges, p, "support")).length;
    if (pair) {
      if (activeEdgeType !== "support") {
        return { ...none, kind: "support-tool", say: ["supportTool"], handTarget: "tool-support", warnEdge };
      }
      const [joint, other] = pair;
      if (selectedNodeId === joint || selectedNodeId === other) {
        const to = selectedNodeId === joint ? other : joint;
        return {
          ...none, kind: "support", say: ["pressNext", to], handTarget: `node-${to}`, cueNodeId: to,
          ghost: [{ from: selectedNodeId, to, type: "support" }], warnEdge,
        };
      }
      if (selectedNodeId) return { ...none, kind: "support", say: ["wrongDot", selectedNodeId], handTarget: `node-${selectedNodeId}`, warnEdge };
      return { ...none, kind: "support", say: [builtSupports > 0 && builtSupports < plan.supports.length - 1 ? "joinNext" : "joinPair", joint, other], handTarget: `node-${joint}`, cueNodeId: joint, warnEdge };
    }
  }

  // Generic: what kind of piece is missing.
  const supportEdges = edges.filter((e) => e.type === "support");
  const anchors = level.nodes.filter((n) => n.type === "anchor").map((n) => n.id);
  const path = findPath(edges.filter((e) => e.type === "road"), level.startNodeId, level.finishNodeId, level.nodes) ?? [];
  const loose = path.filter(
    (id) => !anchors.some((anchor) => findPath(level.supportPolicy === "braced" ? supportEdges : edges, id, anchor, level.nodes)),
  );
  if (activeEdgeType !== "support") return { ...none, kind: "support-tool", say: ["supportTool"], handTarget: "tool-support", warnEdge };
  if (outcome.reasonCode === "noSupport" || !supportEdges.length) {
    if (selectedNodeId) return { ...none, kind: "support-more", say: ["chooseNext"] };
    if (afterFailure && loose.length) return { ...none, kind: "support-more", say: ["supportHere"], cueNodeId: loose[0], marks: loose };
    return { ...none, kind: "support-more", say: ["supportMore"] };
  }
  if (selectedNodeId) return { ...none, kind: "weak", say: ["chooseNext"], warnEdge };
  return { ...none, kind: "weak", say: ["weak"], warnEdge, marks: weakPair ?? [] };
}
