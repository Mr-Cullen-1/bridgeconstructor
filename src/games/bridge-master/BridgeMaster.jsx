import { steelStock } from "./scene/bridgeArt.js";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getEdgeKey } from "./engine/graph.js";
import { levels as defaultLevels } from "./levels/index.js";
import { validateLevel } from "./engine/levelValidation.js";
import { useBridgeGame } from "./hooks/useBridgeGame.js";
import { useGameInput } from "./hooks/useGameInput.js";
import { useSimulation } from "./hooks/useSimulation.js";
import { usePreferences } from "./hooks/usePreferences.js";
import { useVoiceCues } from "./hooks/useVoiceCues.js";
import { useLmsEvents } from "./hooks/useLmsEvents.js";
import { useAttemptReporting, MODE_ID } from "./hooks/useAttemptReporting.js";
import { getGuide, lessonFor } from "./onboarding/guide.js";
import GuideOverlay from "./components/GuideOverlay.jsx";
import { getDictionary, normalizeLang } from "./i18n/index.js";
import BridgeScene from "./components/BridgeScene.jsx";
import GameToolbar from "./components/GameToolbar.jsx";
import Modal from "./components/Modal.jsx";
import StarRules, { MaterialBar } from "./components/StarRules.jsx";
import PackIcon from "./components/PackIcon.jsx";
import RobotBubble from "./components/RobotBubble.jsx";
import { img, skinVars } from "./assets/design/index.js";
import ResultModal from "./components/ResultModal.jsx";
import LevelSelect from "./components/LevelSelect.jsx";
import IntroModal from "./components/IntroModal.jsx";
import { SaveChip, SaveLine, SavePanel } from "./components/SaveStatus.jsx";
import "./styles/bridge-master.css";

const defaultConfig = {};
// Server progress (GameLab contract §8) → stars per level. A completed level counts for at least one star.
export function starsFromProgress(progress, scoreVersion = 1) {
  const stars = {};
  for (const id of progress?.completedLevelIds ?? []) stars[id] = 1;
  for (const scope of progress?.scopes ?? []) {
    if (scope.modeId !== MODE_ID || scope.scoreVersion !== scoreVersion || !scope.levelId) continue;
    const best = scope.bestResult?.metrics?.stars;
    if (Number.isInteger(best) && best > 0) stars[scope.levelId] = Math.min(3, best);
  }
  return stars;
}
export default function BridgeMaster({
  classLevel = 2,
  lang = "uz",
  config = defaultConfig,
  progress,
  saveState,
  onFinished,
  onExit,
  onAttemptStart,
  onAttemptEnd,
  onRetrySave,
  voice,
}) {
  const levels = config.levels ?? defaultLevels;
  if (
    !Array.isArray(levels) ||
    !levels.length ||
    levels.some((l) => !validateLevel(l).valid)
  )
    return (
      <div role="alert" className="modal">
        {getDictionary(lang, config.translations).configError}
      </div>
    );
  return (
    <Game
      classLevel={
        Number.isInteger(classLevel) && classLevel >= 1 && classLevel <= 11
          ? classLevel
          : 2
      }
      lang={normalizeLang(lang)}
      config={config}
      levels={levels}
      progress={progress}
      saveState={saveState}
      onFinished={onFinished}
      onExit={onExit}
      onAttemptStart={onAttemptStart}
      onAttemptEnd={onAttemptEnd}
      onRetrySave={onRetrySave}
      voice={voice}
    />
  );
}
function Game({
  classLevel,
  lang,
  config,
  levels,
  progress,
  saveState,
  onFinished,
  onExit,
  onAttemptStart,
  onAttemptEnd,
  onRetrySave,
  voice,
}) {
  const hintId = useId();
  const t = useMemo(
    () => getDictionary(lang, config.translations),
    [lang, config.translations],
  );
  const [showLevels, setShowLevels] = useState(false),
    [showStarRules, setShowStarRules] = useState(false),
    [showSave, setShowSave] = useState(false),
    [exited, setExited] = useState(false),
    [localScores, setScores] = useState({}),
    // The level whose hint the child closed with × (only that level; the next one opens its hint again).
    [helpClosed, setHelpClosed] = useState(null);
  // `voice` is given only by the voiced build: the robot then talks, and the sound button is its master switch.
  const { sound, toggleSound, reducedMotion, play } = usePreferences({ initialSound: Boolean(voice) });
  const {
    state,
    dispatch: rawDispatch,
    derived,
  } = useBridgeGame({ level: levels[0], classLevel });
  const dispatch = (action) => {
    if (action.type === "CHOOSE_PIECE") setHelpClosed(null);
    play(action.type === "UNDO" || action.type === "REMOVE_EDGE" || action.type === "RESET_BRIDGE" ? "undo" : action.type === "SELECT_NODE" || action.type === "SELECT_EDGE" ? "select" : "click");
    rawDispatch(action);
  };
  const adapter = useLmsEvents(state, {
    onFinished,
    onExit,
    onEvent: config.onEvent,
    edgeEvents: config.edgeEvents,
  });
  const reporting = useAttemptReporting(state, { onAttemptStart, onAttemptEnd });
  const simulation = useSimulation({
    run: state.run,
    phase: state.phase,
    reducedMotion,
    onComplete: () =>
      rawDispatch({
        type: "FINISH_TEST",
        runId: state.runId,
        completedAt: new Date().toISOString(),
      }),
  });
  // Sound effects follow what actually happened in the game, not just which button was pressed.
  const heard = useRef({ edges: 0, message: null, phase: state.phase, countdown: 0, broken: false });
  useEffect(() => {
    const before = heard.current;
    if (state.playerEdges.length > before.edges) play("place");
    if (state.message && state.message !== before.message) play("error");
    if (state.phase === "success" && before.phase !== "success") play("success");
    if (simulation.countdown > 0 && simulation.countdown !== before.countdown) play("tick");
    if (before.countdown > 0 && simulation.countdown === 0 && state.phase === "testing") {
      play("go");
      setTimeout(() => play("honk"), 120);
    }
    if (simulation.broken && !before.broken) {
      play("crash");
      setTimeout(() => play("splash"), 700);
    }
    heard.current = {
      edges: state.playerEdges.length,
      message: state.message,
      phase: state.phase,
      countdown: simulation.countdown,
      broken: simulation.broken,
    };
  }, [state.playerEdges.length, state.message, state.phase, simulation.countdown, simulation.broken, play]);
  const levelIndex = levels.findIndex((l) => l.id === state.level.id);
  useEffect(() => {
    if (state.phase === "success")
      setScores((previous) => ({
        ...previous,
        [state.level.id]: Math.max(
          previous[state.level.id] ?? 0,
          state.result.stars,
        ),
      }));
  }, [state.phase, state.level.id, state.result]);
  // Saved server progress and this mount's fresh results are merged without clearing the running game.
  const scores = useMemo(() => {
    const merged = starsFromProgress(progress);
    for (const [id, stars] of Object.entries(localScores))
      merged[id] = Math.max(merged[id] ?? 0, stars);
    return merged;
  }, [progress, localScores]);
  const loadLevel = (level) => {
    reporting.abortActive("level_change");
    rawDispatch({
      type: "LOAD_LEVEL",
      level,
      sessionId: crypto.randomUUID(),
      classLevel,
    });
    setShowLevels(false);
    setExited(false);
    setHelpClosed(null);
  };
  const selectLevels = () => {
    rawDispatch({ type: "PAUSE" });
    setShowLevels(true);
  };
  const closeStarRules = () => {
    setShowStarRules(false);
    rawDispatch({ type: "RESUME" });
  };
  const openSave = () => {
    rawDispatch({ type: "PAUSE" });
    setShowSave(true);
  };
  const closeSave = () => {
    setShowSave(false);
    rawDispatch({ type: "RESUME" });
  };
  const exitGame = () => {
    rawDispatch({ type: "PAUSE" });
    // Contract §6: a running attempt is closed once as `aborted` before the host is asked to exit.
    reporting.abortActive("player_exit");
    const metadata = {
      levelId: state.level.id,
      sessionId: state.sessionId,
      classLevel,
      attemptNumber: state.attempts,
    };
    adapter.emit("game_exited", metadata);
    adapter.exit(metadata);
    setExited(true);
  };
  const overlayOpen =
    showLevels ||
    showSave ||
    exited ||
    ["intro", "paused", "success", "failed"].includes(state.phase);
  // `inert` is set as a DOM attribute: React 18 ignores the boolean prop and React 19 reads "" as false.
  const shell = useRef(null);
  const appRoot = useRef(null);
  useEffect(() => {
    shell.current?.toggleAttribute("inert", overlayOpen);
  }, [overlayOpen]);
  const input = useGameInput({ state, dispatch });
  const missingRoadIndex = state.level.roadNodeIds.findIndex(
    (id, i, ids) =>
      i < ids.length - 1 &&
      !derived.edges.some(
        (edge) =>
          edge.type === "road" && edge.id === getEdgeKey(id, ids[i + 1]),
      ),
  );
  const roadReady = missingRoadIndex === -1;
  // Only the first level opens with the big welcome screen. Every later level starts building at once:
  // the robot's sentence tells the child what is new, and there is no extra screen to read.
  const welcome = state.phase === "intro" && state.level.difficulty <= 1;
  const autoStart = state.phase === "intro" && !welcome;
  useEffect(() => {
    if (autoStart && !showLevels && !showSave && !exited) rawDispatch({ type: "START_BUILDING" });
  }, [autoStart, showLevels, showSave, exited, state.level, rawDispatch]);
  const steel = ["truss", "cable"].includes(state.level.bridgeStyle);
  const levelHint = t.levelHints?.[state.level.id];

  // The robot reads the real game state (see onboarding/guide.js): what is built, what is selected, which
  // tool is active, what the last failed test lacked. Undo, redo, delete, Esc and Retry all just change
  // that state, so the sentence and the pointing hand always follow.
  const lesson = useMemo(() => lessonFor(state.level), [state.level]);
  const guide = useMemo(
    () =>
      getGuide({
        level: state.level,
        edges: derived.edges,
        selectedNodeId: state.selectedNodeId,
        selectedEdgeId: state.selectedEdgeId,
        activeEdgeType: state.activeEdgeType,
        afterFailure: state.lastFailure,
      }),
    [state.level, derived.edges, state.selectedNodeId, state.selectedEdgeId, state.activeEdgeType, state.lastFailure],
  );
  const hostSeen = config.onboardingSeen ?? [];
  const lessonOn = Boolean(
    config.onboarding !== false &&
      lesson &&
      !scores[state.level.id] &&
      !hostSeen.includes("*") &&
      !hostSeen.includes(lesson.id),
  );
  const helpOpen = helpClosed !== state.level.id;
  const building = state.phase === "building" && !overlayOpen;
  // Point out tools on every level without giving away the later levels' solutions.
  const toolHint = ["road-tool", "support-tool", "edge"].includes(guide.kind);
  const showCue = building && !state.choosingPiece && !state.message &&
    (lessonOn || (config.onboarding !== false && (toolHint || Boolean(state.lastFailure))));
  const pointing = showCue && helpOpen;
  // A new "lesson finished" notice for the host once the guided level is won.
  const reported = useRef(new Set());
  useEffect(() => {
    if (state.phase !== "success" || !lesson || reported.current.has(lesson.id)) return;
    reported.current.add(lesson.id);
    config.onOnboardingDone?.(lesson.id);
  }, [state.phase, lesson, config]);
  // The robot's sentence as a segment: the text and a language-free key for its recording (`guide.pressNext.b`).
  const guideText = () => {
    const [key, ...args] = guide.say;
    const value = t.guide[key];
    return { key: ["guide", key, ...args].join("."), text: typeof value === "function" ? value(...args) : value };
  };
  const pose = state.message
    ? "explain"
    : state.phase === "testing"
      ? "idle"
      : guide.kind === "ready" && lesson
        ? "success"
        : state.lastFailure
          ? "retry"
          : ["support-tool", "support", "support-more", "weak"].includes(guide.kind)
            ? "think"
            : "point";
  const skins = useMemo(() => skinVars(), []);
  const hint = () => {
    if (steel && state.message === "budget") return { key: "message.steelBudget", text: t.messages.steelBudget };
    if (state.message) return { key: `message.${state.message}`, text: t.messages[state.message] };
    if (state.choosingPiece) return { key: "guide.choosePiece", text: t.guide.choosePiece };
    if (state.phase === "testing") return { key: "testing", text: t.testing };
    if (guide.say[0] === "roadFirst" && levelHint && !lesson) return { key: `levelHint.${state.level.id}`, text: levelHint };
    return guideText();
  };
  const finished = ["success", "failed"].includes(state.phase) && !showLevels && !showSave && !exited;
  const bubble = hint();
  const bubbleText = bubble.text;
  const cues = useVoiceCues(voice, {
    enabled: sound,
    t,
    levelId: state.level.id,
    levelNumber: levelIndex + 1,
    attempt: state.attempts,
    runKey: `${state.sessionId}:${state.runId}`,
    welcome: !showLevels && !showSave && !exited && welcome,
    building,
    bubble,
    bubbleVisible: helpOpen || Boolean(state.message),
    testing: state.phase === "testing",
    result: finished
      ? {
          success: state.result.status === "completed",
          stars: state.result.stars,
          reasonCode: state.run?.outcome.reasonCode ?? "weak",
          allCompleted: levels.every((level) => level.id === state.level.id || scores[level.id] > 0),
        }
      : null,
    starRules: showStarRules,
    levelsOpen: showLevels && !exited,
    pauseOpen: !showStarRules && !showLevels && !showSave && !exited && state.phase === "paused",
    exited,
  });
  return (
    <main
      ref={appRoot}
      className={`bridge-app ${reporting.enabled ? "is-gamelab" : ""}`}
      style={skins}
      lang={lang}
      tabIndex={-1}
      onKeyDown={showStarRules ? event => {
        if (event.key === "Escape") closeStarRules();
      } : input.onKeyDown}
    >
      <div className="game-shell" ref={shell}>
        <BridgeScene
          state={state}
          edges={derived.edges}
          dispatch={dispatch}
          t={t}
          progress={simulation.progress}
          broken={simulation.broken}
          collapseSeconds={simulation.collapseSeconds}
          countdown={simulation.countdown}
          cueNodeId={showCue ? guide.cueNodeId : null}
          hintId={hintId}
          reducedMotion={reducedMotion}
          hudTop={
            <>
              <div className="hud-left" data-tour="level">
                <button type="button" className="hud-btn hud-round hud-back" aria-label={t.leave} onClick={exitGame}>
                  <PackIcon name="back" />
                </button>
                <h1 className="kid-pill">{t.levelShort(levelIndex + 1)}</h1>
              </div>
              <div className="hud-center">
                <button
                  type="button"
                  className="kid-material"
                  data-tour="budget"
                  aria-label={(steel ? t.steelLabel : t.materialLabel) + ". " + t.starGuide.title}
                  aria-haspopup="dialog"
                  disabled={!!state.run}
                  onClick={() => {
                    dispatch({ type: "PAUSE" });
                    setShowStarRules(true);
                  }}
                >
                  <img className="kid-logs" src={steel ? steelStock : img("logs")} alt="" />
                  <MaterialBar used={derived.budgetUsed} level={state.level} />
                  <span className="star-help" aria-hidden="true">?</span>
                </button>
              </div>
              <div className="hud-right">
                {reporting.enabled && (
                  <SaveChip
                    attempts={reporting.attempts}
                    saveState={saveState}
                    t={t}
                    onRetrySave={onRetrySave}
                    onOpen={openSave}
                  />
                )}
                <span className="hud-buttons" data-tour="controls">
                  <button
                    type="button"
                    className="hud-btn hud-round"
                    aria-label={sound ? t.soundOff : t.soundOn}
                    onClick={toggleSound}
                  >
                    <PackIcon name={sound ? "sound-on" : "sound-off"} />
                  </button>
                  <button
                    type="button"
                    className="hud-btn hud-round"
                    aria-label={t.pause}
                    disabled={!["building", "testing"].includes(state.phase)}
                    onClick={() => dispatch({ type: "PAUSE" })}
                  >
                    <PackIcon name="pause" />
                  </button>
                </span>
              </div>
            </>
          }
          hudBottom={
            <>
              <RobotBubble
                id={hintId}
                pose={pose}
                warning={Boolean(state.message)}
                open={helpOpen || Boolean(state.message)}
                onClose={() => {
                  if (state.choosingPiece) rawDispatch({ type: "CANCEL_SELECTION" });
                  else setHelpClosed(state.level.id);
                }}
                onOpen={() => setHelpClosed(null)}
                closeLabel={t.guide.helpClose}
                openLabel={t.guide.helpOpen}
                onSpeak={cues?.repeatBubble}
                speakLabel={cues?.label}
                role="status"
              >
                {bubbleText}
              </RobotBubble>
              <GameToolbar state={state} dispatch={dispatch} t={t} roadReady={roadReady} />
            </>
          }
        />
      </div>
      {!showLevels && !showSave && !exited && welcome && (
        <IntroModal
          t={t}
          onStart={() => dispatch({ type: "START_BUILDING" })}
          onListen={cues?.listenIntro}
          listenLabel={cues?.listenLabel}
        />
      )}
      {pointing && (
        <GuideOverlay
          rootRef={appRoot}
          focus={{
            handTarget: guide.handTarget,
            ghost: guide.ghost,
            marks: state.lastFailure ? guide.marks : [],
            warnEdge: state.lastFailure ? guide.warnEdge : null,
          }}
        />
      )}
      {showStarRules && (
        <StarRules
          t={t}
          level={state.level}
          used={derived.budgetUsed}
          onClose={closeStarRules}
          onSpeak={cues?.repeatStarRules}
          speakLabel={cues?.label}
        />
      )}
      {!showStarRules && !showLevels && !showSave && !exited && state.phase === "paused" && (
        <Modal title={t.paused} className="pause-modal">
          <span className="modal-symbol"><PackIcon name="pause" size={40} /></span>
          <p>{t.pausedBody}</p>
          <div className="modal-actions">
            <button
              className="primary"
              onClick={() => dispatch({ type: "RESUME" })}
            >
              {t.resume}
              <PackIcon name="play" />
            </button>
            <button className="secondary" onClick={selectLevels}>
              {t.levels}
            </button>
            <button className="secondary" onClick={exitGame}>
              {t.exit}
            </button>
          </div>
        </Modal>
      )}
      {!showLevels &&
        !showSave &&
        !exited &&
        ["success", "failed"].includes(state.phase) && (
          <ResultModal
            level={state.level}
            result={state.result}
            reasonCode={state.run?.outcome.reasonCode ?? "weak"}
            saveLine={
              reporting.enabled && (
                <SaveLine
                  attempt={reporting.attempts.at(-1)}
                  saveState={saveState}
                  t={t}
                  onRetrySave={onRetrySave}
                />
              )
            }
            t={t}
            onSpeak={cues?.repeatResult}
            speakLabel={cues?.label}
            onRetry={() => {
              setHelpClosed(null); // the hint comes back and points at what was missing
              dispatch({ type: "RETRY" });
            }}
            onReplay={() => loadLevel(state.level)}
            onNext={() => loadLevel(levels[levelIndex + 1])}
            onSelect={selectLevels}
            isLast={levelIndex === levels.length - 1}
            allCompleted={levels.every((level) => level.id === state.level.id || scores[level.id] > 0)}
          />
        )}
      {showLevels && !exited && (
        <LevelSelect
          levels={levels}
          t={t}
          scores={scores}
          currentLevelId={state.level.id}
          onSelect={loadLevel}
          onClose={() => {
            setShowLevels(false);
            if (state.phase === "paused") rawDispatch({ type: "RESUME" });
          }}
        />
      )}
      {showSave && !exited && (
        <SavePanel
          attempts={reporting.attempts}
          saveState={saveState}
          levels={levels}
          t={t}
          onRetrySave={onRetrySave}
          onClose={closeSave}
        />
      )}
      {exited && (
        <Modal title={t.exited}>
          <p>{t.exitBody}</p>
          <button className="primary" onClick={() => loadLevel(state.level)}>
            {t.back}
          </button>
        </Modal>
      )}
    </main>
  );
}
