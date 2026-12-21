// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import BridgeMaster from "../BridgeMaster.jsx";

// The robot's bubble is a status region; the hand is drawn by the overlay (needs layout, so not asserted here).
const bubble = () => document.querySelector(".robot-bubble");
const says = (text) => expect(bubble()).toHaveTextContent(text);
const start = () => fireEvent.click(screen.getByRole("button", { name: "Boshlash" }));
const node = (id) => fireEvent.click(screen.getByRole("button", { name: `Nuqta ${id}` }));
const link = (a, b) => {
  node(a);
  node(b);
};
const tool = (name) => fireEvent.click(screen.getByRole("button", { name, exact: true }));
const close = () => fireEvent.click(screen.getByRole("button", { name: "Maslahatni yopish" }));
const reopen = () => fireEvent.click(screen.getByRole("button", { name: "Maslahatni ko‘rsatish" }));
const undo = () => fireEvent.click(screen.getByRole("button", { name: "Ortga qaytarish" }));
const goToLevel = (n, title) => {
  fireEvent.click(screen.getByRole("button", { name: "Tanaffus" }));
  fireEvent.click(screen.getByRole("button", { name: "Bosqichlar" }));
  fireEvent.click(screen.getByRole("button", { name: `${n}-bosqich: ${title}` }));
};
const slow = { timeout: 4000 };

it("shows the first hint when building starts, with no extra dialog in between", () => {
  render(<BridgeMaster />);
  start();
  says("Sariq nuqtani bosing!");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("follows level one tap by tap and ends on the Go button, without any 'Got it' button", () => {
  render(<BridgeMaster />);
  start();
  says("Sariq nuqtani bosing!");
  node("A");
  says("Endi B ni bosing!");
  node("B");
  says("B ni bosing!");
  node("B");
  says("Endi C ni bosing!");
  node("C");
  for (const [a, b] of [["C", "D"], ["D", "E"]]) link(a, b);
  says("Ko‘prik tayyor!");
  expect(screen.queryByRole("button", { name: "Tushunarli" })).toBeNull();
  expect(screen.getByRole("button", { name: "Yurgizing" })).toBeInTheDocument();
});

it("rapid taps never desync the hint from the board", () => {
  render(<BridgeMaster />);
  start();
  for (const id of ["A", "B", "B", "C", "C", "D", "D", "E"]) node(id);
  says("Ko‘prik tayyor!");
});

it("recomputes after undo: removing the last piece brings its step back, and nothing blocks the board", () => {
  render(<BridgeMaster />);
  start();
  for (const [a, b] of [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"]]) link(a, b);
  says("Ko‘prik tayyor!");
  undo();
  says("D ni bosing!");
  node("D"); // the board still answers while help is on
  node("E");
  fireEvent.keyDown(window, { key: "y", ctrlKey: true });
  says("Ko‘prik tayyor!");
});

it("level two: one hint per support, ending with the test", () => {
  render(<BridgeMaster />);
  start();
  goToLevel(2, "Tayanchli ko‘prik");
  says("Avval yo‘lni ulang!");
  link("A", "B");
  link("B", "E");
  says("«Tayanch» tugmasini bosing!");
  tool("Tayanch");
  says("F va A ni ulang!");
  node("F");
  says("Endi A ni bosing!");
  node("A");
  says("Endi F va B ni ulang!");
  link("F", "B");
  says("F va E ni ulang!");
  link("F", "E");
  says("Ko‘prik tayyor!");
});

it("× closes the hint of the current level only; the next level shows its own hint again", () => {
  render(<BridgeMaster />);
  start();
  says("Sariq nuqtani bosing!");
  close();
  expect(bubble()).not.toHaveTextContent("Sariq nuqtani bosing!");
  goToLevel(2, "Tayanchli ko‘prik");
  says("Avval yo‘lni ulang!");
});

it("the robot reopens the hint and it continues from the bridge as it is now", () => {
  render(<BridgeMaster />);
  start();
  close();
  link("A", "B");
  link("B", "C");
  reopen();
  says("C ni bosing!");
  expect(screen.queryByRole("button", { name: "Maslahatni ko‘rsatish" })).toBeNull();
});

it("never reports an attempt to the host just because help was shown", () => {
  const onAttemptStart = vi.fn();
  render(<BridgeMaster onAttemptStart={onAttemptStart} />);
  start();
  link("A", "B");
  close();
  reopen();
  expect(onAttemptStart).not.toHaveBeenCalled();
});

it("after a failed test, Retry keeps the bridge and the robot names the missing piece", async () => {
  // Reduced motion skips the 3 s countdown so the run ends within the test.
  const original = window.matchMedia;
  window.matchMedia = (query) => ({ matches: /reduce/.test(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  try {
    await retryFlow();
  } finally {
    window.matchMedia = original;
  }
});

async function retryFlow() {
  render(<BridgeMaster config={{ onboarding: false }} />);
  start();
  goToLevel(2, "Tayanchli ko‘prik");
  link("A", "B");
  link("B", "E");
  fireEvent.click(screen.getByRole("button", { name: "Yurgizing" }));
  const again = await screen.findByRole("button", { name: "Yana urinish" }, slow);
  expect(screen.getByRole("dialog")).toHaveTextContent("Bu yerga tayanch qo‘shing.");
  fireEvent.click(again);
  expect(screen.getByRole("button", { name: "Nuqta B" })).toBeInTheDocument();
  await waitFor(() => expect(bubble()).toHaveTextContent("«Tayanch» tugmasini bosing!"), slow);
  expect(document.querySelectorAll(".edge-hit").length).toBeGreaterThanOrEqual(2);
}

it("speaks the player's language", () => {
  render(<BridgeMaster lang="en" />);
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  says("Tap the yellow dot!");
});

it("addresses Russian players with «Вы»", () => {
  render(<BridgeMaster lang="ru" />);
  fireEvent.click(screen.getByRole("button", { name: /Начать/ }));
  says("Нажмите на жёлтую точку!");
});
