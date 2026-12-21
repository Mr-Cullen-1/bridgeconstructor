import PackIcon from "./PackIcon.jsx";
import { svg } from "../assets/design/index.js";

// Keep the first level simple until there is a piece the child can remove.
export default function GameToolbar({ state, dispatch, t, roadReady }) {
  const locked = state.phase !== "building";
  const simple = state.level.difficulty <= 1;
  const showTest = !simple || roadReady;
  const edits = [
    ["undo", "UNDO", !state.history.length, true],
    ["remove", state.selectedEdgeId ? "REMOVE_EDGE" : "CHOOSE_PIECE", !state.playerEdges.length, !simple || state.playerEdges.length > 0],
    ["redo", "REDO", !state.future.length, !simple],
  ].filter(([, , , shown]) => shown);
  return (
    <div className={`dock ${simple ? "is-simple" : ""}`}>
      {!simple && (
        <div className="dock-tools" data-tour="materials">
          {["road", "support"].map((type) => (
            <button
              key={type}
              type="button"
              data-tour={`tool-${type}`}
              className={`tool-btn tool-${type} ${state.activeEdgeType === type ? "active" : ""}`}
              disabled={locked}
              onClick={() => dispatch({ type: "SET_EDGE_TYPE", edgeType: type })}
              aria-pressed={state.activeEdgeType === type}
              aria-label={t[type]}
            >
              <PackIcon name={type} />
              <span>{t[type]}</span>
              {state.activeEdgeType === type && <img className="tool-check" src={svg("check-badge")} alt="" />}
            </button>
          ))}
        </div>
      )}
      <div className="dock-edit" data-tour="edit">
        {edits.map(([key, type, disabled]) => (
          <button
            key={key}
            type="button"
            className={key === "remove" ? `dock-round dock-remove ${state.selectedEdgeId ? "can-remove" : ""}` : "dock-round"}
            data-tour={key}
            title={type === "CHOOSE_PIECE" ? t.guide.choosePiece : t[key]}
            aria-label={type === "CHOOSE_PIECE" ? t.removeLabel : t[key]}
            disabled={locked || disabled}
            onClick={() => dispatch({ type })}
          >
            <PackIcon name={key === "remove" ? "trash" : key} />
            {key === "remove" && <span>{t.removeLabel}</span>}
          </button>
        ))}
      </div>
      {showTest && (
        <button
          type="button"
          className={`primary test-button ${roadReady ? "is-ready" : ""}`}
          data-tour="test"
          disabled={locked}
          onClick={() => dispatch({ type: "START_TEST" })}
        >
          <PackIcon name="play" />
          <span>{t.test}</span>
        </button>
      )}
    </div>
  );
}
