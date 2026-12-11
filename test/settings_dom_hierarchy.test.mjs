import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";

console.log("Running CUYAX Settings DOM hierarchy & closing-tag regression tests...");

const rootDir = process.cwd();
const indexHtml = fs.readFileSync(path.join(rootDir, "public/index.html"), "utf8");
const $ = load(indexHtml);

const expectedSubPageIds = [
  "settingsGeneral",
  "settingsPrivacy",
  "settingsAppearance",
  "settingsLiveBg",
  "settingsStorage",
  "settingsDownloads",
  "settingsNetwork",
  "settingsDiagnostics",
  "settingsAdvanced",
  "settingsAbout",
  "settingsDeveloper",
];

// 1. Cheerio DOM hierarchy verification: all 11 sub-pages must be direct children of #settingsPage
const settingsPage = $("#settingsPage");
assert.equal(settingsPage.length, 1, "#settingsPage must exist once");
assert.equal(settingsPage.parent().prop("tagName"), "MAIN", "#settingsPage must be a direct child of <main>");
assert.equal($("#settingsMainMenu").parent().attr("id"), "settingsPage", "#settingsMainMenu must be a direct child of #settingsPage");

const subPages = $(".settings-sub-page");
assert.equal(subPages.length, expectedSubPageIds.length, `Expected ${expectedSubPageIds.length} .settings-sub-page elements`);

const actualIds = subPages.map((_, el) => $(el).attr("id")).get();
assert.deepEqual(actualIds, expectedSubPageIds, "Settings sub-page IDs and order must match expected list");

subPages.each((_, el) => {
  const $el = $(el);
  const id = $el.attr("id");
  assert.equal(
    $el.parent().attr("id"),
    "settingsPage",
    `#${id} must be a direct child of #settingsPage (not nested inside another submenu)`,
  );
  assert.equal(
    $el.parents(".settings-sub-page").length,
    0,
    `#${id} must not have any .settings-sub-page ancestor`,
  );
  assert.ok(
    $el.hasClass("hidden"),
    `#${id} must start hidden by default`,
  );
  assert.equal(
    $el.find(".back-btn-settings").length,
    1,
    `#${id} must contain exactly one .back-btn-settings button`,
  );
});

assert.equal(
  $("#settingsLiveBg .back-btn-settings").attr("data-back-target"),
  "settingsAppearance",
  "#settingsLiveBg back button must target #settingsAppearance",
);

// 2. Every [data-target] trigger inside #settingsPage must resolve to a direct-child sub-page
const triggerTargets = $("#settingsPage [data-target]")
  .map((_, el) => $(el).attr("data-target"))
  .get();
assert.ok(triggerTargets.length >= expectedSubPageIds.length, "Settings menu triggers must exist");
for (const targetId of triggerTargets) {
  const target = $(`#${targetId}`);
  assert.equal(target.length, 1, `Trigger target #${targetId} must exist`);
  assert.equal(target.parent().attr("id"), "settingsPage", `Trigger target #${targetId} must be a direct child of #settingsPage`);
}

// 3. Top-level pages, nav items, jump targets, and dropdowns
const pageIds = $(".page-content").map((_, el) => $(el).attr("id")).get();
assert.deepEqual(pageIds, ["homePage", "historyPage", "galleryPage", "toolsPage", "settingsPage"]);
$(".page-content").each((_, el) => {
  assert.equal($(el).parent().prop("tagName"), "MAIN", `#${$(el).attr("id")} must be a direct child of <main>`);
});

for (const navPage of $(".nav-item[data-page]").map((_, el) => $(el).attr("data-page")).get()) {
  assert.equal($(`#${navPage}Page`).length, 1, `Nav page #${navPage}Page must exist`);
}
for (const jumpPage of $("[data-jump-page]").map((_, el) => $(el).attr("data-jump-page")).get()) {
  assert.equal($(`#${jumpPage}Page`).length, 1, `Jump page #${jumpPage}Page must exist`);
}

$(".custom-select").each((_, el) => {
  const $sel = $(el);
  const id = $sel.attr("id");
  assert.ok(id, "Every .custom-select must have an id");
  assert.equal($sel.find(".dropdown-menu").length, 1, `#${id} must contain a .dropdown-menu`);
  assert.ok($sel.find(".dropdown-item").length > 0, `#${id} must contain dropdown items`);
});

// 4. Strict div/main tag-stack balance check (prevents unclosed #settingsNetwork or shifted </main>)
const lineOf = (pos) => indexHtml.slice(0, pos).split("\n").length;
const strippedComments = indexHtml.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
const stack = [];
const tokenRe = /<(\/?)(div|main)\b[^>]*>/gi;
const closedParentById = new Map();

let match;
while ((match = tokenRe.exec(strippedComments)) !== null) {
  const isClose = match[1] === "/";
  const tag = match[2].toLowerCase();
  const raw = match[0];
  const line = lineOf(match.index);
  if (!isClose) {
    const idMatch = raw.match(/\bid="([^"]+)"/);
    stack.push({ tag, id: idMatch ? idMatch[1] : "", line });
  } else {
    const top = stack.pop();
    assert.ok(top && top.tag === tag, `HTML tag mismatch at line ${line}: </${tag}>`);
    if (top.id) {
      const parent = stack[stack.length - 1];
      closedParentById.set(top.id, parent ? `${parent.tag}#${parent.id}` : "ROOT");
    }
  }
}

assert.equal(stack.length, 0, `Unclosed div/main tags in public/index.html: ${JSON.stringify(stack)}`);
assert.equal(closedParentById.get("settingsPage"), "main#", "#settingsPage must close as direct child of <main>");
for (const subId of expectedSubPageIds) {
  assert.equal(
    closedParentById.get(subId),
    "div#settingsPage",
    `#${subId} must open and close as a direct child of div#settingsPage`,
  );
}

console.log("CUYAX Settings DOM hierarchy & closing-tag regression tests passed!");
