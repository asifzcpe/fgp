// Builds a print banner (10 inch wide, at least 48 inch / 4 ft long) from the
// price list in ../index.html. Run:  node banner/build-banner.mjs
// Output: banner/banner.html, banner/banner.pdf, banner/banner.png
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, "..", "index.html"), "utf8");

const WIDTH_IN = 10;
const MIN_HEIGHT_IN = 48;
const PNG_DPI = 150;
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// --- read sections and items from the site -------------------------------
const sections = [];
for (const m of src.matchAll(/<section class="menu" id="([^"]+)">([\s\S]*?)<\/section>/g)) {
  const body = m[2];
  const h2 = body.match(/<h2>([\s\S]*?)<\/h2>/)[1];
  const icon = (body.match(/<use href="#([^"]+)"/) || [])[1] || "i-scissors";
  const title = strip(h2.replace(/<small>[\s\S]*?<\/small>/, ""));
  const sub = strip((h2.match(/<small>([\s\S]*?)<\/small>/) || [, ""])[1]);
  const items = [];
  for (const it of body.matchAll(/<span class="name">([\s\S]*?)<\/span><span class="dots"><\/span><span class="price[^"]*">([\s\S]*?)<\/span>/g)) {
    const raw = it[1].replace(/<span class="tag">[\s\S]*?<\/span>/g, "");
    const note = strip((raw.match(/<em>([\s\S]*?)<\/em>/) || [, ""])[1]);
    const name = strip(raw.replace(/<em>[\s\S]*?<\/em>/g, ""));
    items.push({ name, note, price: strip(it[2]) });
  }
  sections.push({ title, sub, icon, items });
}

const info = {};
for (const m of src.matchAll(/<h3>[\s\S]*?<\/svg>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/g)) {
  info[strip(m[1])] = strip(m[2].replace(/<br\s*\/?>/g, ", "));
}
const symbols = src.match(/<svg width="0"[\s\S]*?<\/svg>/)[0];
const fontLink = src.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>/)[0];

const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

// --- banner HTML --------------------------------------------------------
let serial = 0;
const sectionHtml = sections.map((s) => `
  <section>
    <div class="sec-head">
      <div class="icon"><svg><use href="#${s.icon}"/></svg></div>
      <h2>${s.title}${s.sub ? `<small>${s.sub}</small>` : ""}</h2>
    </div>
    ${s.items.map((it) => `
    <div class="row">
      <span class="no">${bn(++serial)}</span>
      <span class="name">${it.name}${it.note ? ` <em>(${it.note})</em>` : ""}</span>
      <span class="dots"></span>
      <span class="price">${it.price}</span>
    </div>`).join("")}
  </section>`).join("");

const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<title>ফেমাস জেন্টস পার্লার — ব্যানার</title>
${fontLink}
<style id="page">@page { size: ${WIDTH_IN}in ${MIN_HEIGHT_IN}in; margin: 0; }</style>
<style>
  :root { --bg:#0f0d0b; --card:#1d1914; --line:#3a3226; --gold:#d4a64a; --gold-2:#f0cf85; --text:#f3ece0; --muted:#b3a792; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${WIDTH_IN}in; background: var(--bg); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Hind Siliguri", sans-serif; color: var(--text); line-height: 1.35; }
  .sheet { min-height: ${MIN_HEIGHT_IN}in; padding: 0.6in 0.55in 0.5in; display: flex; flex-direction: column;
    background: repeating-linear-gradient(135deg, transparent 0 0.3in, rgba(212,166,74,.04) 0.3in 0.33in), var(--bg); }
  h1, h2, .price, .no { font-family: "Baloo Da 2", "Hind Siliguri", sans-serif; }

  header { text-align: center; padding-bottom: 0.35in; border-bottom: 3px solid var(--gold); margin-bottom: 0.15in; }
  h1 { font-size: 64pt; line-height: 1.15; margin: 0 0 0.18in; color: #ff0000; letter-spacing: .01em;
    text-shadow:
      1px 1px 0 #c3000f, 2px 2px 0 #b3000e, 3px 3px 0 #a3000d, 4px 4px 0 #93000c, 5px 5px 0 #83000b,
      6px 6px 0 #74000a, 7px 7px 0 #650009, 8px 8px 0 #560008, 9px 9px 0 #470006,
      12px 13px 8px rgba(0,0,0,.65), 16px 20px 26px rgba(0,0,0,.75), 0 0 32px rgba(230,0,18,.3); }
  .owner { font-size: 20pt; font-weight: 600; color: var(--text); }
  .owner span, .contact span { color: var(--gold); }
  .contact { font-size: 16pt; color: var(--text); margin-top: 0.06in; }
  .tagline { display: inline-block; margin-top: 0.22in; padding: 0.04in 0.35in; border-radius: 999px;
    background: var(--gold); color: #1a1408; font-family: "Baloo Da 2", sans-serif; font-weight: 800; font-size: 20pt; }

  section { padding-top: 0.28in; }
  .sec-head { display: flex; align-items: center; gap: 0.18in; margin-bottom: 0.15in; padding-bottom: 0.1in; border-bottom: 1px solid var(--line); }
  .icon { flex: 0 0 0.7in; height: 0.7in; border-radius: 0.16in; display: grid; place-items: center;
    background: rgba(212,166,74,.14); border: 2px solid rgba(212,166,74,.5); color: var(--gold-2); }
  .icon svg { width: 0.38in; height: 0.38in; }
  h2 { font-size: 30pt; line-height: 1.15; color: var(--gold-2); }
  h2 small { display: block; font-family: "Hind Siliguri", sans-serif; font-size: 14pt; font-weight: 400; color: var(--muted); }

  .row { display: flex; align-items: baseline; gap: 0.14in; padding: 0.06in 0.05in; border-bottom: 1px dashed rgba(212,166,74,.18); }
  .no { flex: 0 0 0.44in; height: 0.44in; align-self: center; border-radius: 50%; display: grid; place-items: center;
    background: var(--gold); color: #1a1408; font-weight: 800; font-size: 16pt; line-height: 1; }
  .name { font-size: 19pt; font-weight: 500; }
  .name em { font-style: normal; color: var(--muted); font-size: 14pt; }
  .dots { flex: 1; min-width: 0.3in; border-bottom: 3px dotted var(--line); transform: translateY(-0.06in); }
  .price { font-size: 24pt; font-weight: 800; color: var(--gold-2); white-space: nowrap; }

  .spacer { flex: 1; min-height: 0.3in; }
  footer { border-top: 3px solid var(--gold); padding-top: 0.3in; text-align: center; }
  .call { font-family: "Baloo Da 2", sans-serif; font-size: 40pt; font-weight: 800; color: var(--gold-2); line-height: 1.1; }
  .call svg { width: 0.45in; height: 0.45in; vertical-align: -0.04in; margin-right: 0.08in; color: var(--gold); }
  .meta { font-size: 16pt; color: var(--text); margin-top: 0.1in; }
  .meta span { color: var(--gold); }
  .fine { margin-top: 0.12in; font-size: 12pt; color: var(--muted); }
</style>
</head>
<body>
${symbols}
<div class="sheet">
  <header>
    <h1>ফেমাস জেন্টস পার্লার</h1>
    <div class="owner"><span>স্বত্বাধিকারী:</span> মোঃ আদিল খান</div>
    <div class="contact"><span>মোবাইল:</span> ০১৯১২-৯২৬৫৫৪ &nbsp;·&nbsp; <span>ইমেইল:</span> adilkhan01912@gmail.com</div>
    <div class="contact"><span>ঠিকানা:</span> বাড়ি ১২, ব্লক সি, রোড ২০, সেকশন ১০, মিরপুর, ঢাকা-১২১৬</div>
    <div class="tagline">মূল্যতালিকা</div>
  </header>
  ${sectionHtml}
  <div class="spacer"></div>
  <footer>
    <div class="meta"><span>খোলার সময়:</span> ${info["খোলার সময়"] || ""}</div>
    <div class="fine">সকল মূল্য টাকায় (৳)</div>
  </footer>
</div>
<script>
  // After fonts load, make the PDF page exactly as tall as the content (never under ${MIN_HEIGHT_IN}in).
  document.fonts.ready.then(() => {
    const inches = Math.ceil(document.querySelector(".sheet").getBoundingClientRect().height / 96 * 10) / 10;
    const h = Math.max(${MIN_HEIGHT_IN}, inches);
    document.getElementById("page").textContent = "@page { size: ${WIDTH_IN}in " + h + "in; margin: 0; }";
    document.title = "H=" + h;
  });
</script>
</body>
</html>
`;

const htmlPath = join(here, "banner.html");
writeFileSync(htmlPath, html);

// --- render -------------------------------------------------------------
const url = "file://" + htmlPath;
const common = ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=15000"];
const dom = execFileSync(CHROME, [...common, "--dump-dom", url], { encoding: "utf8" });
const heightIn = Number((dom.match(/<title>H=([\d.]+)<\/title>/) || [])[1]);
if (!heightIn) throw new Error("Could not measure banner height (fonts may not have loaded)");

execFileSync(CHROME, [...common, "--no-pdf-header-footer", `--print-to-pdf=${join(here, "banner.pdf")}`, url], { stdio: "ignore" });
execFileSync(CHROME, [...common, `--force-device-scale-factor=${PNG_DPI / 96}`,
  `--window-size=${WIDTH_IN * 96},${Math.round(heightIn * 96)}`, `--screenshot=${join(here, "banner.png")}`, url], { stdio: "ignore" });

console.log(`${serial} items in ${sections.length} sections`);
console.log(`Banner size: ${WIDTH_IN} in x ${heightIn} in (${(heightIn / 12).toFixed(2)} ft)`);
console.log(`PNG: ${WIDTH_IN * PNG_DPI} x ${Math.round(heightIn * PNG_DPI)} px at ${PNG_DPI} dpi`);
