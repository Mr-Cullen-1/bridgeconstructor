import { describe, expect, it } from "vitest";
import { getGuide, lessonFor } from "../onboarding/guide.js";
import { levels } from "../levels/index.js";
import { initialState, gameReducer } from "../engine/gameReducer.js";
import { uz } from "../i18n/uz.js";
import { ru } from "../i18n/ru.js";
import { en } from "../i18n/en.js";

const level = (n) => levels[n - 1];
const run = (lv, ...actions) => {
  let state = gameReducer(initialState(lv, "s"), { type: "START_BUILDING" });
  for (const action of actions) state = gameReducer(state, action);
  return state;
};
const pick = (...ids) => ids.map((nodeId) => ({ type: "SELECT_NODE", nodeId }));
const link = (a, b) => pick(a, b);
const supportTool = { type: "SET_EDGE_TYPE", edgeType: "support" };
const roadTool = { type: "SET_EDGE_TYPE", edgeType: "road" };
const guide = (lv, state, extra = {}) =>
  getGuide({
    level: lv,
    edges: state.edges ?? [...lv.fixedEdges, ...state.playerEdges],
    selectedNodeId: state.selectedNodeId,
    selectedEdgeId: state.selectedEdgeId,
    activeEdgeType: state.activeEdgeType,
    ...extra,
  });
const say = (g) => g.say[0];

describe("level 1 walk-through is read from the real state", () => {
  const lv = level(1);
  it("starts on A, then B, then the next piece, one target at a time", () => {
    let g = guide(lv, run(lv));
    expect([say(g), g.handTarget, g.cueNodeId]).toEqual(["firstDot", "node-a", "a"]);
    expect(g.ghost).toEqual([]); // nothing to draw before the first dot is chosen

    g = guide(lv, run(lv, ...pick("a")));
    expect([say(g), g.handTarget, g.cueNodeId]).toEqual(["pressNext", "node-b", "b"]);
    expect(g.ghost).toEqual([{ from: "a", to: "b", type: "road" }]);

    g = guide(lv, run(lv, ...link("a", "b")));
    expect([say(g), g.handTarget]).toEqual(["pressDot", "node-b"]);
    expect(g.ghost).toEqual([]);

    g = guide(lv, run(lv, ...link("a", "b"), ...pick("b")));
    expect([g.handTarget, g.cueNodeId]).toEqual(["node-c", "c"]);
  });
  it("never leaves the hand on a piece that is already built (no ghost over it)", () => {
    const state = run(lv, ...link("a", "b"), ...link("b", "c"));
    const g = guide(lv, state);
    expect(g.handTarget).toBe("node-c");
    expect(g.ghost).toEqual([]);
    const picked = guide(lv, run(lv, ...link("a", "b"), ...link("b", "c"), ...pick("c")));
    expect(picked.ghost).toEqual([{ from: "c", to: "d", type: "road" }]);
  });
  it("does not scold a wrong dot: it points at the dot that is selected so it can be dropped", () => {
    const g = guide(lv, run(lv, ...pick("d")));
    expect([say(g), g.handTarget]).toEqual(["wrongDot", "node-d"]);
  });
  it("points at the big Go button the moment the road is whole, and says the bridge is ready", () => {
    const state = run(lv, ...link("a", "b"), ...link("b", "c"), ...link("c", "d"), ...link("d", "e"));
    const g = guide(lv, state);
    expect([g.kind, say(g), g.handTarget, g.cueNodeId]).toEqual(["ready", "ready", "test", null]);
  });
  it("recomputes after undo and redo: D–E removed re-opens the D/E step", () => {
    let state = run(lv, ...link("a", "b"), ...link("b", "c"), ...link("c", "d"), ...link("d", "e"));
    state = gameReducer(state, { type: "UNDO" });
    let g = guide(lv, state);
    expect([g.kind, g.handTarget]).toEqual(["road", "node-d"]);
    state = gameReducer(state, { type: "REDO" });
    g = guide(lv, state);
    expect(g.kind).toBe("ready");
  });
  it("Esc (cancel selection) and Delete both give a fresh, correct hint", () => {
    let state = run(lv, ...link("a", "b"), ...pick("b"));
    expect(guide(lv, state).handTarget).toBe("node-c");
    state = gameReducer(state, { type: "CANCEL_SELECTION" });
    expect(guide(lv, state).handTarget).toBe("node-b");
    state = run(lv, ...link("a", "b"), ...link("b", "c"));
    const edge = state.playerEdges.at(-1);
    state = gameReducer(state, { type: "SELECT_EDGE", edgeId: edge.id });
    expect(say(guide(lv, state))).toBe("pieceSelected");
    state = gameReducer(state, { type: "REMOVE_EDGE" });
    expect(guide(lv, state).handTarget).toBe("node-b");
  });
});

describe("level 2: supports, one hint per piece", () => {
  const lv = level(2);
  const road = [...link("a", "b"), ...link("b", "e")];
  it("goes road → blue button → F and A → F and B → F and E → ready", () => {
    expect(say(guide(lv, run(lv)))).toBe("roadFirst");
    expect(say(guide(lv, run(lv, ...road)))).toBe("supportTool");
    expect(guide(lv, run(lv, ...road)).handTarget).toBe("tool-support");
    const g1 = guide(lv, run(lv, ...road, supportTool));
    expect([say(g1), g1.say.slice(1)]).toEqual(["joinPair", ["f", "a"]]);
    const g2 = guide(lv, run(lv, ...road, supportTool, ...link("f", "a")));
    expect([say(g2), g2.say.slice(1)]).toEqual(["joinNext", ["f", "b"]]);
    const g3 = guide(lv, run(lv, ...road, supportTool, ...link("f", "a"), ...link("f", "b")));
    expect([say(g3), g3.say.slice(1)]).toEqual(["joinPair", ["f", "e"]]);
    const done = run(lv, ...road, supportTool, ...link("f", "a"), ...link("f", "b"), ...link("f", "e"));
    expect(say(guide(lv, done))).toBe("ready");
  });
  it("is never stale: a valid bridge built another way is recognised as ready", () => {
    // Every support in a different order, with the road built last.
    const state = run(lv, supportTool, ...link("f", "e"), ...link("f", "b"), ...link("f", "a"), roadTool, ...road);
    expect(say(guide(lv, state))).toBe("ready");
  });
  it("steps back to the Road button if the support tool is chosen before the road is done", () => {
    const g = guide(lv, run(lv, supportTool));
    expect([say(g), g.handTarget]).toEqual(["roadTool", "tool-road"]);
  });
});

describe("levels 4–20 never give the full answer", () => {
  it("only name the kind of piece that is missing", () => {
    for (let n = 4; n <= 20; n++) {
      const lv = level(n);
      expect(lessonFor(lv)).toBeNull();
      const g = guide(lv, run(lv));
      expect(g.handTarget).toBeNull();
      expect(g.ghost).toEqual([]);
      expect(["roadFirst", "roadMore"]).toContain(say(g));
    }
  });
});

describe("after a failed test", () => {
  it("rings the spot that is missing and says what is missing", () => {
    const lv = level(4);
    const failed = { reasonCode: "roadGap", weakEdgeId: null };
    const state = run(lv, ...link("a", "c"));
    const g = guide(lv, state, { afterFailure: failed });
    expect(say(g)).toBe("gapHere");
    expect(g.marks.length).toBe(1);
    expect(g.cueNodeId).toBe(g.marks[0]);
  });
  it("on a lesson level, simply continues the plan (the missing support is the next step)", () => {
    const lv = level(2);
    const state = run(lv, ...link("a", "b"), ...link("b", "e"), supportTool, ...link("f", "a"), ...link("f", "b"));
    const g = guide(lv, state, { afterFailure: { reasonCode: "noSupport", weakEdgeId: null } });
    expect(g.say.slice(1)).toEqual(["f", "e"]);
  });
});

describe("hint wording", () => {
  const dictionaries = { uz, ru, en };
  it("renders every hint kind in every language", () => {
    for (const [name, t] of Object.entries(dictionaries)) {
      for (const key of ["firstDot", "roadFirst", "roadTool", "supportTool", "ready", "roadMore", "gapHere", "supportMore", "supportHere", "weak", "chooseNext", "pieceSelected"]) {
        expect(typeof t.guide[key], `${name}.${key}`).toBe("string");
        expect(t.guide[key].length).toBeGreaterThan(3);
      }
      for (const key of ["pressDot", "pressNext", "wrongDot"]) expect(t.guide[key]("b"), `${name}.${key}`).toMatch(/B/);
      for (const key of ["joinPair", "joinNext"]) expect(t.guide[key]("f", "a")).toMatch(/F.*A/);
    }
  });
});
