import PackIcon from "./PackIcon.jsx";
import { svg } from "../assets/design/index.js";

// The build dock. On the first level it is as small as it can be: an undo button, and the big green
// "go" button once the road is complete. Later levels add the Road/Support switch, delete and redo.
export default function GameToolbar({ state, dispatch, t, roadReady }) {
  const locked = state.phase !== "building";
  const simple = state.level.difficulty <= 1;
  const showTest = !simple || roadReady;
  const edits = [
    ["undo", "UNDO", !state.history.length, true],
    ["remove", "REMOVE_EDGE", !state.selectedEdgeId, !simple],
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
            className="dock-round"
            title={t[key]}
            aria-label={t[key]}
            disabled={locked || disabled}
            onClick={() => dispatch({ type })}
          >
            <PackIcon name={key === "remove" ? "trash" : key} />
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
