import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { canConnectNodes } from "../engine/buildRules.js";
import { createView, projectNode } from "../scene/view.js";
import { socketOffset, supportOffset } from "../scene/bridgeArt.js";
import { createScene } from "../scene/scene2d.js";
import { svg } from "../assets/design/index.js";

export default function BridgeScene({
  state,
  edges,
  dispatch,
  t,
  progress,
  broken = false,
  collapseSeconds = 0,
  countdown = 0,
  cueNodeId,
  hintId,
  reducedMotion = false,
  hudTop,
  hudBottom,
}) {
  const container = useRef(null),
    canvas = useRef(null),
    world = useRef(null),
    frame = useRef({}),
    topRef = useRef(null),
    bottomRef = useRef(null);
  const [size, setSize] = useState({ width: 800, height: 470 });
  const [insets, setInsets] = useState({ top: 0, bottom: 0 });
  const [hover, setHover] = useState(null);
  const [ready, setReady] = useState(false);
  const camera = useMemo(
    () => createView(size.width, size.height, insets, state.level.vehicle.kind),
    [size, insets, state.level.vehicle.kind],
  );
  const { level } = state;
  // Compact markers that follow the scale of the scene (40 px on desktop, ~32 px on phones). Only the
  // picture shrinks: the invisible touch target keeps a 48 px diameter.
  const nodeSize = Math.round(Math.max(30, Math.min(40, 24 + 16 * camera.k)));
  const tag = Math.round(nodeSize * 0.64);
  const locked = state.phase !== "building";
  const selected = level.nodes.find((n) => n.id === state.selectedNodeId);
  const target = level.nodes.find((n) => n.id === hover);
  const preview = useMemo(
    () =>
      selected && target && selected.id !== target.id
        ? {
            a: selected,
            b: target,
            ...canConnectNodes(level, edges, selected.id, target.id, state.activeEdgeType),
          }
        : null,
    [selected, target, level, edges, state.activeEdgeType],
  );
  // On the first level a road point turns into a green check once it is connected: the child sees progress.
  const connected = new Set(
    level.difficulty <= 1
      ? edges.filter((e) => e.isPlayerBuilt && e.type === "road").flatMap((e) => [e.fromNodeId, e.toNodeId])
      : [],
  );
  const projected = new Map(level.nodes.map(n => [n.id, projectNode(n, camera)]));
  const supportEnd = (id, otherId) => {
    const point = projected.get(id);
    const offset = supportOffset(level.nodes.find(n => n.id === id), level.nodes.find(n => n.id === otherId));
    return { x: point.x + camera.k * offset.x, y: point.y + camera.k * offset.y };
  };
  // Keep the first lesson on the timber joints. In later lessons the sockets
  // sit behind the driving lane, at the actual ends of the stays.
  const joints = new Map(level.nodes.map(n => {
    const p = projected.get(n.id);
    const offset = level.difficulty === 1 ? 76 : socketOffset(n);
    return [n.id, { x: p.x, y: p.y + offset * camera.k }];
  }));
  const previewEnd = (node, other) => state.activeEdgeType === "support"
    ? supportEnd(node.id, other.id) : joints.get(node.id);
  const previewStart = preview && previewEnd(selected, target);
  const previewFinish = preview && previewEnd(target, selected);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  // The HUD covers the top and bottom of the screen; the bridge is framed in the free band between.
  useLayoutEffect(() => {
    const measure = () =>
      setInsets((previous) => {
        const next = {
          top: topRef.current?.offsetHeight ?? 0,
          bottom: bottomRef.current?.offsetHeight ?? 0,
        };
        return previous.top === next.top && previous.bottom === next.bottom ? previous : next;
      });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    [topRef.current, bottomRef.current].forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    world.current = createScene(canvas.current, level);
    setReady(true);
    return () => {
      world.current?.dispose();
      world.current = null;
    };
  }, [level]);
  useEffect(() => {
    frame.current = {
      run: state.run,
      progress,
      broken,
      collapseSeconds,
      phase: state.phase,
      reducedMotion,
      collapseEdgeIds: state.run?.outcome.collapseEdgeIds ?? [],
    };
    world.current?.render(frame.current);
  }, [progress, broken, collapseSeconds, state.phase, reducedMotion, state.run]);
  useEffect(() => {
    world.current?.resize(camera, size.width, size.height);
    world.current?.render(frame.current);
  }, [camera, size, ready, level]);
  useEffect(() => {
    world.current?.setBridge(edges, state.selectedEdgeId, preview);
    world.current?.render(frame.current);
  }, [edges, state.selectedEdgeId, preview, ready, level]);
  useEffect(() => {
    if (!ready || reducedMotion || !["building", "testing"].includes(state.phase)) return;
    let raf,
      last = null;
    function tick(time) {
      if (!document.hidden)
        world.current?.render(frame.current, last === null ? 0 : Math.min(0.05, (time - last) / 1000));
      last = time;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, reducedMotion, state.phase, level]);

  function activateNode(nodeId) {
    if (!locked) dispatch({ type: "SELECT_NODE", nodeId });
  }
  return (
    <div
      className="scene-wrap"
      ref={container}
      style={{ "--inset-top": `${insets.top}px`, "--inset-bottom": `${insets.bottom}px` }}
    >
      <div ref={canvas} className="world-canvas" data-renderer={ready ? "layered" : "pending"} aria-hidden="true" />
      <div className="scene-vignette" aria-hidden="true" />
      <svg
        className={`bridge-scene scene-hitlayer ${locked ? "is-locked" : ""}`}
        viewBox={`0 0 ${size.width} ${size.height}`}
        aria-label={t.collection}
      >
        {edges
          .filter((e) => e.isPlayerBuilt)
          .map((edge) => {
            const { fromNodeId: from, toNodeId: to } = edge;
            const a = edge.type === "road" ? projected.get(from) : supportEnd(from, to);
            const b = edge.type === "road" ? projected.get(to) : supportEnd(to, from);
            const length = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
            const hitRadius = state.choosingPiece ? 22 : 14;
            const half = edge.type === "road" ? Math.max(hitRadius, 29 * camera.k) : hitRadius;
            const offset = edge.type === "road" ? -9 * camera.k : 0;
            const nx = (-(b.y - a.y) * half) / length,
              ny = ((b.x - a.x) * half) / length;
            return (
              <polygon
                key={edge.id}
                role="button"
                tabIndex={locked ? -1 : 0}
                aria-disabled={locked}
                aria-label={t.edge(edge.fromNodeId, edge.toNodeId)}
                transform={`translate(0 ${offset})`}
                points={`${a.x + nx},${a.y + ny} ${b.x + nx},${b.y + ny} ${b.x - nx},${b.y - ny} ${a.x - nx},${a.y - ny}`}
                className={`edge-hit ${state.choosingPiece || state.message === "budget" ? "is-choice" : ""}`}
                aria-pressed={state.selectedEdgeId === edge.id}
                fill="transparent"
                onClick={() => {
                  if (!locked) dispatch({ type: "SELECT_EDGE", edgeId: edge.id });
                }}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    if (!locked) dispatch({ type: "SELECT_EDGE", edgeId: edge.id });
                  }
                }}
              />
            );
          })}
        {preview && (
          <line
            x1={previewStart.x}
            y1={previewStart.y}
            x2={previewFinish.x}
            y2={previewFinish.y}
            stroke={preview.ok ? "#5fe08a" : "#ff6b4a"}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 9"
            pointerEvents="none"
          />
        )}
        {level.nodes.map((node) => {
          const p = joints.get(node.id),
            active = state.selectedNodeId === node.id,
            cue = cueNodeId === node.id,
            checked = connected.has(node.id) && !active;
          const sideLabel = node.type === "joint" && camera.k < 0.6;
          const labelX = p.x + (sideLabel ? nodeSize * .92 : 0);
          const labelY = p.y + (sideLabel ? -tag * .535 : nodeSize * .5 - 1);
          const hovered = preview?.b.id === node.id;
          const skin = active || cue ? "node-selected" : hovered ? (preview.ok ? "node-valid" : "node-invalid") : node.type === "anchor" ? "node-anchor" : "node-idle";
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={locked || state.choosingPiece ? -1 : 0}
              aria-disabled={locked || state.choosingPiece}
              pointerEvents={state.choosingPiece ? "none" : undefined}
              opacity={state.choosingPiece ? 0.35 : 1}
              aria-label={t.node(node.id)}
              data-tour={`node-${node.id}`}
              aria-pressed={active}
              aria-describedby={cue ? hintId : undefined}
              className={`node-marker ${active ? "selected" : ""} ${cue ? "tutorial-node" : ""}`}
              onPointerEnter={() => setHover(node.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(node.id)}
              onBlur={() => setHover(null)}
              onClick={() => activateNode(node.id)}
              onKeyDown={(e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  activateNode(node.id);
                }
              }}
            >
              <circle cx={p.x} cy={p.y} r="24" fill="transparent" />
              {(active || cue) && !locked && <circle className="node-ring" cx={p.x} cy={p.y} r={nodeSize * 0.42} fill="none" stroke={active ? "#43eaff" : "#ffffff"} strokeWidth="2.5" />}
              <image
                className={`node-skin ${cue ? "node-cue" : ""}`}
                href={svg(checked ? "check-badge" : skin)}
                x={p.x - nodeSize / 2}
                y={p.y - nodeSize / 2}
                width={nodeSize}
                height={nodeSize}
                pointerEvents="none"
              />
              <circle className="node-core" cx={p.x} cy={p.y} r="6" fill="transparent" pointerEvents="none" />
              {cue && <path d={`M${p.x - 5} ${p.y - nodeSize * 0.62 - 8}l5 5 5-5`} fill="none" stroke="#ffc736" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />}
              <image href={svg("node-label")} x={labelX - tag / 2} y={labelY} width={tag} height={tag * 1.07} pointerEvents="none" />
              <text className="node-label" x={labelX} y={labelY + (tag * 1.07) / 2} fontSize={Math.round(tag * 0.52)} textAnchor="middle" dominantBaseline="central" pointerEvents="none">
                {node.id.toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="hud-top" ref={topRef}>
        {hudTop}
      </div>
      {/* Preserve the measured inset so the camera stays still through the countdown and drive. */}
      <div className="hud-bottom" ref={bottomRef} aria-hidden={Boolean(state.run)}>
        <div className="play-tray">{hudBottom}</div>
      </div>
      {countdown > 0 && (
        <div className="countdown" aria-live="polite">
          <span key={countdown}>{countdown}</span>
          <small>{t.ready}</small>
        </div>
      )}
    </div>
  );
}
