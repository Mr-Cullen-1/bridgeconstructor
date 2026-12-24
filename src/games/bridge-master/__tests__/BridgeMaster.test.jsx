// @vitest-environment jsdom
import { expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ResultModal from "../components/ResultModal.jsx";
import { uz } from "../i18n/uz.js";
import { levels } from "../levels/index.js";
import BridgeMaster from "../BridgeMaster.jsx";

const start = () => fireEvent.click(screen.getByRole("button", { name: "Boshlash" }));
const node = (id) => fireEvent.click(screen.getByRole("button", { name: `Nuqta ${id}` }));
const undo = () => screen.getByRole("button", { name: "Ortga qaytarish" });
const go = () => screen.queryByRole("button", { name: "Yurgizing" });
const goToLevel = (n, title) => {
  fireEvent.click(screen.getByRole("button", { name: "Tanaffus" }));
  fireEvent.click(screen.getByRole("button", { name: "Bosqichlar" }));
  fireEvent.click(screen.getByRole("button", { name: `${n}-bosqich: ${title}` }));
};

it("lets a new player build, undo and test a bridge using accessible controls", () => {
  render(<BridgeMaster />);
  start();
  expect(screen.getByRole("button", { name: "Nuqta A" })).toHaveAttribute("aria-describedby", expect.any(String));
  expect(undo()).toBeDisabled();
  node("A");
  node("B");
  expect(undo()).toBeEnabled();
  fireEvent.click(undo());
  expect(undo()).toBeDisabled();
  // The big Go button only appears once the whole road is joined.
  expect(go()).toBeNull();
  for (const [a, b] of [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"]]) {
    node(a);
    node(b);
  }
  expect(go()).not.toBeNull();
  fireEvent.click(go());
  expect(go()).toBeNull();
  expect(screen.queryByRole("button", { name: "Ortga qaytarish" })).toBeNull();
});

it("shows understandable invalid build feedback", () => {
  render(<BridgeMaster />);
  start();
  node("A");
  node("E");
  expect(screen.getAllByRole("status", { hidden: true }).some((el) => /yaqinroq nuqtani tanlang/i.test(el.textContent))).toBe(true);
});

it("redo brings back an undone segment through the dock and Ctrl+Y", () => {
  render(<BridgeMaster config={{ onboarding: false }} />);
  start();
  goToLevel(2, "Tayanchli ko‘prik");
  const redo = () => screen.getByRole("button", { name: "Qaytarish" });
  expect(redo()).toBeDisabled();
  node("A");
  node("B");
  fireEvent.click(undo());
  expect(undo()).toBeDisabled();
  expect(redo()).toBeEnabled();
  fireEvent.click(redo());
  expect(redo()).toBeDisabled();
  expect(undo()).toBeEnabled();
  fireEvent.click(undo());
  fireEvent.keyDown(screen.getByRole("main"), { key: "y", ctrlKey: true });
  expect(undo()).toBeEnabled();
});

it("opens the star rules without changing the build, and closes with Escape", () => {
  render(<BridgeMaster />);
  start();
  node("A");
  node("B");
  const openRules = screen.getByRole("button", {name:/Yulduzlarni qanday olasiz/});
  fireEvent.click(openRules);
  const rules = screen.getByRole("dialog", {name:"Yulduzlarni qanday olasiz?"});
  expect(rules.querySelectorAll(".star-rule")).toHaveLength(3);
  expect(rules).toHaveTextContent("Mashina narigi qirg‘oqqa yetishi kerak.");
  fireEvent.keyDown(rules, {key:"Escape"});
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(undo()).toBeEnabled();
  expect(screen.getByRole("button", { name: "Bo‘lak A–B" })).toBeVisible();
});

it.each([1, 2, 3])("celebrates the bridge instead of repeating a scoring rule for %i stars", stars => {
  const level = levels[9];
  const materialUsed = [level.budget, level.budget - 1, level.parBudget][stars - 1];
  const result = { status: "completed", stars, materialUsed };
  const { container } = render(<ResultModal result={result} level={level} t={uz} />);
  expect(screen.queryByText(uz.starGuide.rules[stars - 1])).toBeNull();
  expect(screen.getByText(uz.levelSuccess[level.id])).toBeVisible();
  expect(container.querySelector(".result-hint")?.textContent).toBe(uz.starGuide.hints[stars - 1]);
});
