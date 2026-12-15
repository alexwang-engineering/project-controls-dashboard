// Records the captioned walkthrough in docs/media/demo-v2.mp4 from the public
// demo build. Usage:
//   VITE_PUBLIC_DEMO=true pnpm build && pnpm exec vite preview --port 4610 --strictPort &
//   node scripts/record-demo.mjs            # writes test-results/demo-video/*.webm
//   ffmpeg -i test-results/demo-video/*.webm -c:v libx264 -preset slow -crf 24 \
//     -pix_fmt yuv420p -r 25 -movflags +faststart -an docs/media/demo-v2.mp4
// The cursor dot and the captions are drawn by this script, not by the app.
import { chromium } from "@playwright/test";

const BASE = process.env.DEMO_URL ?? "http://127.0.0.1:4610";
const OUT = "test-results/demo-video";
const W = 1280,
  H = 800;
const b = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);
const ctx = await b.newContext({
  viewport: { width: W, height: H },
  recordVideo: { dir: OUT, size: { width: W, height: H } },
});
await ctx.addInitScript(() => {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.id = "__cur";
    c.style.cssText =
      "position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(20,20,20,.55);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none;left:-40px;top:-40px;transition:transform .15s";
    document.body.appendChild(c);
    addEventListener(
      "mousemove",
      (e) => {
        c.style.left = e.clientX + "px";
        c.style.top = e.clientY + "px";
      },
      true,
    );
    addEventListener(
      "mousedown",
      () => {
        c.style.transform = "scale(.7)";
      },
      true,
    );
    addEventListener(
      "mouseup",
      () => {
        c.style.transform = "";
      },
      true,
    );
    const cap = document.createElement("div");
    cap.id = "__cap";
    cap.style.cssText =
      "position:fixed;z-index:99998;left:50%;bottom:22px;transform:translateX(-50%);max-width:880px;padding:10px 18px;border-radius:10px;background:rgba(17,17,17,.86);color:#fff;font:500 17px/1.35 system-ui,sans-serif;letter-spacing:-.01em;text-align:center;opacity:0;transition:opacity .35s;pointer-events:none";
    document.body.appendChild(cap);
  });
});
const p = await ctx.newPage();
const cap = async (t) =>
  p.evaluate((t) => {
    const c = document.getElementById("__cap");
    if (!c) return;
    c.style.opacity = t ? "1" : "0";
    if (t) c.textContent = t;
  }, t);
const wait = (ms) => p.waitForTimeout(ms);
let mx = W / 2,
  my = H / 2;
async function moveTo(loc) {
  const bb = await loc.boundingBox();
  if (!bb) return;
  const tx = bb.x + bb.width / 2,
    ty = bb.y + bb.height / 2;
  await p.mouse.move(tx, ty, { steps: 25 });
  mx = tx;
  my = ty;
}
async function click(loc) {
  await loc.scrollIntoViewIfNeeded();
  await wait(250);
  await moveTo(loc);
  await wait(250);
  await loc.click();
}
async function scrollTo(y, ms = 1500) {
  await p.evaluate(
    async ([y, ms]) => {
      const y0 = scrollY,
        t0 = performance.now();
      await new Promise((r) => {
        const f = (t) => {
          const k = Math.min(1, (t - t0) / ms);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          scrollTo(0, y0 + (y - y0) * e);
          k < 1 ? requestAnimationFrame(f) : r();
        };
        requestAnimationFrame(f);
      });
    },
    [y, ms],
  );
}
async function scrollToEl(loc, offset = 90, ms = 1500) {
  const y = await loc.evaluate(
    (e, o) => e.getBoundingClientRect().top + scrollY - o,
    offset,
  );
  await scrollTo(y, ms);
}
const nav = (name) => p.getByRole("navigation").getByRole("link", { name });

await p.goto(BASE + "/");
await wait(1200);
await cap(
  "The public demo opens empty, like the installed app. One click loads a made-up project through the real import checks.",
);
await wait(3200);
await click(
  p.getByRole("button", { name: /Load the sample project/i }).first(),
);
await wait(2200);
await cap(
  "Weekly position: how confident we are of delivery, why, and what needs a decision this week.",
);
await wait(3800);
await scrollToEl(
  p.getByRole("heading", { name: /Needs a decision/ }),
  90,
  1800,
);
await wait(2400);
await cap(
  "The evidence behind the rating: SPI and CPI against the sponsor’s tolerance, the cost forecast and the key dates.",
);
await scrollToEl(
  p.getByRole("heading", { name: "Evidence", exact: true }),
  90,
  1800,
);
await wait(3800);
await scrollTo(0, 1200);
await cap("");
await click(nav(/Schedule|Performance/));
await wait(1500);
await cap(
  "Earned value per work package, to this period: what was planned, earned and spent.",
);
await wait(3500);
await scrollToEl(p.getByRole("heading", { name: /EAC sensitivity/ }), 90, 1800);
await cap(
  "Three estimates at completion, each with its formula; the selected one is a recorded management decision.",
);
await wait(4200);
await cap("");
await click(nav(/Key dates|Milestones/));
await wait(1200);
await cap(
  "Key dates against the baseline: forecasts that slip past it are flagged, with recovery and logic evidence.",
);
await wait(3200);
const exc = p
  .getByRole("button", { name: "Exceptions", exact: true })
  .or(p.getByRole("tab", { name: "Exceptions" }))
  .first();
if (await exc.count()) {
  await click(exc);
  await wait(2600);
}
await cap("");
await click(nav(/Risks/));
await wait(1200);
await cap(
  "Early warnings and the risk register. The heatmap shows residual probability against impact.",
);
await scrollToEl(p.getByRole("heading", { name: "Risk heatmap" }), 90, 2000);
await wait(2600);
const cell = p.getByRole("button", { name: /R-003, R-009/ }).first();
if (await cell.count()) {
  await cap("Choosing a cell filters the register to those risks.");
  await click(cell);
  await wait(1400);
  await scrollToEl(
    p.getByRole("heading", { name: /Prioritised risk register/ }),
    90,
    1600,
  );
  await wait(2600);
}
await cap("");
await click(nav(/Change control/));
await wait(1200);
await cap(
  "Change control: approved changes that are not yet in the baseline are called out with their value.",
);
await wait(3800);
await scrollToEl(
  p.getByRole("heading", { name: /baseline reconciliation/i }),
  90,
  1600,
);
await wait(3000);
await cap("");
await click(nav(/Weekly report/));
await wait(1200);
await cap(
  "The weekly report cannot be published until its controls pass: variance analyses, baseline versions, decision authority.",
);
await scrollToEl(
  p.getByRole("heading", { name: /Publication controls/ }),
  90,
  1800,
);
await wait(4500);
await cap("");
await click(nav(/Weekly position|Overview/));
await wait(1000);
await cap(
  "Local-first: everything stays in this browser or on this Mac. React, TypeScript, Playwright-tested.",
);
await wait(3800);
await cap("");
await wait(600);
const v = p.video();
await ctx.close();
console.log(await v.path());
await b.close();
