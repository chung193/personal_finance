import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tourDescriptions } from "../src/features/about/tourDescriptions.js";

test("every sidebar item and toolbar action has Vietnamese and English instructions", () => {
  const source = readFileSync(new URL("../src/layouts/SidebarNavigation.jsx", import.meta.url), "utf8");
  const links = Array.from(source.matchAll(/labelKey:\s*"(\w+)"/g), (match) => match[1]);
  assert.ok(links.includes("users") && links.includes("dashboard"));
  const actions = ["settings", "quickAddTransaction", "search", "language", "theme", "notifications", "account"];
  for (const key of [...links, ...actions]) {
    const [vi, en] = tourDescriptions[key] ?? [];
    assert.ok(vi?.trim() && en?.trim() && vi !== en, key);
  }
});
