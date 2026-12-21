import { expect } from "@playwright/test";

export const press = (locator, touch = false) => (touch ? locator.tap() : locator.click());

export async function connect(page, pairs, touch = false) {
  let type = "road";
  for (const [a, b, edgeType = "road"] of pairs) {
    if (type !== edgeType) {
      await press(page.getByRole("button", { name: edgeType === "road" ? "Yo‘l" : "Tayanch", exact: true }), touch);
      type = edgeType;
    }
    for (const id of [a, b]) {
      await press(page.getByRole("button", { name: `Nuqta ${id.toUpperCase()}`, exact: true }), touch);
    }
  }
}

// The welcome screen is only shown on level 1; this opens it and presses the big green button.
export async function start(page, touch = false) {
  await page.goto("/");
  await press(page.getByRole("button", { name: "Boshlash" }), touch);
}

export const testButton = (page) => page.getByRole("button", { name: "Yurgizing", exact: true });

export async function win(page, touch = false) {
  await press(testButton(page), touch);
  await expect(page.getByRole("dialog", { name: "Barakalla!" })).toBeVisible();
}

export async function openLevels(page, touch = false) {
  await press(page.getByRole("button", { name: "Tanaffus", exact: true }), touch);
  await press(page.getByRole("button", { name: "Bosqichlar", exact: true }), touch);
}

// Picks a level from the pause menu. Levels after the first start building straight away.
export async function choose(page, index, title, touch = false) {
  await openLevels(page, touch);
  await press(page.getByRole("button", { name: `${index}-bosqich: ${title}`, exact: true }), touch);
  if (index === 1) await press(page.getByRole("button", { name: "Boshlash" }), touch);
}

export const TITLES = ["Birinchi ko‘prik", "Tayanchli ko‘prik", "Uchburchaklar", "Kam taxta", "Baland qirg‘oq"];
export const fitsPage = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight);
