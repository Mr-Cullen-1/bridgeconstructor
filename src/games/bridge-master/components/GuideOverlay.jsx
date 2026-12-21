import { useEffect, useState } from "react";
import Hand from "./Hand.jsx";

const round = Math.round;

// Bound every corner of the rotated glove, including its cuff, shadow and tap.
function placeHand(point, side, base, button, target) {
  const size = Math.max(1, Math.min(1.6, base.width / 330, base.height / 340));
  // On phones the material buttons sit above the other controls. Point in from the free side.
  if (button && target.startsWith("tool-") && base.width <= 520 && base.height > 560) {
    const left = target === "tool-road";
    const x = left ? button.left - base.left + 6 : button.right - base.left - 6;
    return { x, y: point.y + button.height / 2, side, angle: left ? 90 : -90,
      scale: Math.min(size, (Math.min(x, base.width - x) - 5) / 56) };
  }
  if (button && target !== "test") {
    const above = base.height <= 560;
    const y = above ? point.y - 3 : point.y + button.height + 6;
    const space = above ? y : base.height - y;
    return { x: point.x, y, side, angle: above ? 180 : 0,
      scale: Math.min(size, 1.2, (space - 8) / 56, base.height <= 340 ? 0.78 : 1.2) };
  }
  const angles = side === "node"
    ? [-141, 141, 180, -63, 63]
    : [-46, -67, -22, 0, -104, -146, 180];
  for (let scale = size; scale >= 0.65; scale -= 0.1) {
    for (const angle of angles) {
      const a = angle * Math.PI / 180;
      const tip = button ? {
        x: round(Math.min(button.right - base.left - 11, base.width - 26 * scale - 11)),
        y: round((Math.cos(a) < 0 ? button.top + 5 : button.bottom - 6) - base.top),
      } : point;
      const fits = [-22, 24].every(dx => [-2, 56].every(dy => {
        const x = tip.x + scale * (dx * Math.cos(a) - dy * Math.sin(a));
        const y = tip.y + scale * (dx * Math.sin(a) + dy * Math.cos(a));
        return x >= 9 && x <= base.width - 9 && y >= 9 && y <= base.height - 9;
      }));
      if (fits) return { ...tip, side, angle, scale };
    }
  }
  return { ...point, side, angle: 180, scale: 0.65 };
}

// What the robot is pointing at, drawn on top of the real game: one pointing hand, one dashed line for
// the piece about to be built, orange rings and an outline where a test failed. Everything is
// decoration: it never takes a click and never dims the game, so the child can always keep playing.
// The positions are measured from the real elements on every frame (the camera moves, the layout
// reflows); a target that is not on the screen is simply not drawn.
function useLayout(rootRef, focus) {
  const [layout, setLayout] = useState({ hand: null, ghost: [], marks: [], warn: null, view: { w: 0, h: 0 } });
  const key = JSON.stringify([focus.handTarget, focus.ghost, focus.marks, focus.warnEdge]);
  useEffect(() => {
    let frame;
    const measure = () => {
      const root = rootRef.current;
      if (root) {
        const base = root.getBoundingClientRect();
        const core = (id) => {
          const r = root.querySelector(`[data-tour="node-${id}"] .node-core`)?.getBoundingClientRect();
          return r && r.width ? { x: round(r.left + r.width / 2 - base.left), y: round(r.top + r.height / 2 - base.top) } : null;
        };
        let hand = null;
        if (focus.handTarget) {
          const el = root.querySelector(`[data-tour="${focus.handTarget}"]`);
          if (focus.handTarget.startsWith("node-")) {
            const p = core(focus.handTarget.slice(5));
            if (p) hand = placeHand(p, "node", base);
          } else {
            const r = el?.getBoundingClientRect();
            if (r && r.width) {
              hand = placeHand({ x: r.left + r.width / 2 - base.left, y: r.top - base.top }, "button", base, r, focus.handTarget);
            }
          }
        }
        const ghost = focus.ghost.flatMap((g) => {
          const a = core(g.from),
            b = core(g.to);
          return a && b ? [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y, type: g.type }] : [];
        });
        const marks = focus.marks.map(core).filter(Boolean);
        let warn = null;
        if (focus.warnEdge) {
          const a = core(focus.warnEdge[0]),
            b = core(focus.warnEdge[1]);
          if (a && b) warn = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
        }
        const view = { w: round(base.width), h: round(base.height) };
        const next = JSON.stringify({ hand, ghost, marks, warn, view });
        setLayout((prev) => (prev.json === next ? prev : { hand, ghost, marks, warn, view, json: next }));
      }
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
    // `key` carries the whole focus; the object itself is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef, key]);
  return layout;
}

export default function GuideOverlay({ rootRef, focus }) {
  const { hand, ghost, marks, warn, view } = useLayout(rootRef, focus);
  return (
    <div className="guide" aria-hidden="true" data-hand={focus.handTarget ?? ""}>
      {(ghost.length > 0 || warn) && (
        <svg className="guide-art" width={view.w} height={view.h} focusable="false">
          {warn && (
            <g className="guide-warn">
              <line x1={warn.x1} y1={warn.y1} x2={warn.x2} y2={warn.y2} />
            </g>
          )}
          {ghost.map((l, i) => (
            <g key={i} className={`guide-ghost is-${l.type}`}>
              <line className="guide-ghost-shadow" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
              <line className="guide-ghost-line" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
            </g>
          ))}
        </svg>
      )}
      {marks.map((m, i) => (
        <span key={i} className="guide-mark" style={{ left: m.x, top: m.y }} />
      ))}
      {hand && (
        <div key={`${focus.handTarget}`} className={`guide-hand is-${hand.side}`} style={{ left: hand.x, top: hand.y }}>
          <span className="guide-hand-tip" />
          <span className="guide-hand-turn" style={{ transform: `rotate(${hand.angle}deg) scale(${hand.scale})` }}>
            <Hand />
          </span>
        </div>
      )}
    </div>
  );
}
