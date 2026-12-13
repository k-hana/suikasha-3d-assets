// Suikasha 3D 素材集の一覧。index.json を読み、サムネイルを並べる。選んだ素材を data/ から取り出して、
// ポーズ人形の「素材のまとめ」（pose-doll-pack）の JSON にしてダウンロードするか、開いた Studio のページへ送る。
const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "on") for (const [e, f] of Object.entries(v)) n.addEventListener(e, f);
    else if (v === true) n.setAttribute(k, "");
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null && x !== false));
  return n;
};

const PAGE = 120;
const PACK_FORMAT = "pose-doll-pack";
// Studio に入れられる種類（セットは Studio に全部入っているので選ばない）
const PICKABLE = new Set(["poses", "groups", "hands", "characters", "parts", "scenekits"]);
const opener = window.opener && new URLSearchParams(location.search).get("from") === "pose-doll" ? window.opener : null;

const ui = { index: null, kind: "poses", cat: "すべて", q: "", hideStudio: false, shown: PAGE, picked: new Map() };

const catOf = (it) => {
  if (it.kind === "poses") return it.cat || "そのほか";
  if (it.kind === "groups") return `${it.people} 人`;
  if (it.kind === "parts") return String(it.cat ?? "").split("/").slice(0, 2).join("/");
  return it.world ?? "";
};
const textOf = (it) => [it.name, it.note, it.cat, it.variant].filter(Boolean).join(" ").toLowerCase();
const listOf = () => ui.index.items.filter((it) => it.kind === ui.kind);
const filtered = () => {
  const words = ui.q.toLowerCase().split(/\s+/).filter(Boolean);
  return listOf().filter((it) => (ui.cat === "すべて" || catOf(it) === ui.cat)
    && (!ui.hideStudio || !it.studio)
    && words.every((w) => textOf(it).includes(w)));
};
const keyOf = (it) => `${it.kind}/${it.id}`;

function renderKinds() {
  $("kinds").replaceChildren(...Object.entries(ui.index.kinds).map(([k, v]) => el("button", {
    type: "button", "aria-pressed": String(k === ui.kind),
    on: { click: () => { ui.kind = k; ui.cat = "すべて"; ui.shown = PAGE; render(); } },
  }, `${v.label}（${v.count}）`)));
}

function renderCats() {
  const counts = new Map();
  for (const it of listOf()) counts.set(catOf(it), (counts.get(catOf(it)) ?? 0) + 1);
  const cats = [...counts.keys()].filter(Boolean);
  $("cats").replaceChildren(...(cats.length > 1 ? ["すべて", ...cats] : []).map((c) => el("button", {
    type: "button", "aria-pressed": String(c === ui.cat),
    on: { click: () => { ui.cat = c; ui.shown = PAGE; render(); } },
  }, c === "すべて" ? c : `${c}（${counts.get(c)}）`)));
}

function card(it) {
  const pickable = PICKABLE.has(it.kind);
  const on = ui.picked.has(keyOf(it));
  return el("li", {
    class: "card", "data-key": keyOf(it), role: pickable ? "checkbox" : null, "aria-checked": pickable ? String(on) : null, tabindex: "0",
    title: it.note ?? it.name,
    on: {
      click: (e) => { if (e.target.closest(".info")) return; pickable ? toggle(it) : showDetail(it); },
      keydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickable ? toggle(it) : showDetail(it); } },
    },
  },
  it.thumb ? el("img", { src: it.thumb, alt: "", loading: "lazy", width: 256, height: 256 }) : el("div", { class: "noimg" }, "絵なし"),
  it.studio ? el("span", { class: "badge" }, "Studio にあり") : null,
  pickable ? el("span", { class: "check", "aria-hidden": "true" }) : null,
  el("button", { type: "button", class: "info", "aria-label": `${it.name} の説明`, on: { click: () => showDetail(it) } }, "i"),
  el("div", { class: "name" }, it.name, it.variant && it.variant !== "ふつう" && !it.name.includes(it.variant) ? `（${it.variant}）` : ""));
}

function render() {
  renderKinds();
  renderCats();
  const list = filtered();
  $("count").textContent = `${list.length} 件${ui.kind === "sets" ? "（背景のセットは Studio に全部入っています）" : ""}`;
  $("grid").replaceChildren(...list.slice(0, ui.shown).map(card));
  $("more").hidden = list.length <= ui.shown;
  renderBar();
}

function renderBar() {
  const n = ui.picked.size;
  $("bar").hidden = n === 0;
  $("picked").textContent = `${n} 件を選んでいます`;
  $("useStudio").hidden = !opener;
}

function toggle(it) {
  const k = keyOf(it);
  if (ui.picked.has(k)) ui.picked.delete(k); else ui.picked.set(k, it);
  const node = $("grid").querySelector(`[data-key="${CSS.escape(k)}"]`);
  if (node) node.setAttribute("aria-checked", String(ui.picked.has(k)));
  renderBar();
}

function showDetail(it) {
  const pickable = PICKABLE.has(it.kind);
  $("detailBody").replaceChildren(
    it.thumb ? el("img", { src: it.thumb, alt: "" }) : null,
    el("h2", {}, it.name),
    el("p", {}, `${ui.index.kinds[it.kind].label}${catOf(it) ? `・${catOf(it)}` : ""}${it.studio ? "・Studio に入っています" : ""}`),
    it.note ? el("p", {}, it.note) : null,
    el("div", { class: "row" },
      pickable ? el("button", { type: "button", on: { click: () => { toggle(it); $("detail").close(); } } }, ui.picked.has(keyOf(it)) ? "選ぶのをやめる" : "選ぶ") : null,
      pickable ? el("button", { type: "button", on: { click: () => void deliver([it], "download") } }, "これだけダウンロード") : null));
  $("detail").showModal();
}

/* ---------- 素材を取り出す ---------- */

const fileCache = new Map();
const getJson = (path) => {
  if (!fileCache.has(path)) fileCache.set(path, fetch(path).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); }));
  return fileCache.get(path);
};

/** 選んだ素材を pose-doll-pack にする（形は data/ のファイルから取る）。 */
async function buildPack(items) {
  const libraries = {};
  const byKind = new Map();
  for (const it of items) byKind.set(it.kind, [...(byKind.get(it.kind) ?? []), it]);
  for (const [kind, list] of byKind) {
    const meta = ui.index.kinds[kind];
    const files = meta.files ? [...new Set(list.map((it) => meta.files[it.world]).filter(Boolean))] : [meta.file];
    const ids = new Set(list.map((it) => it.id));
    const found = [];
    for (const f of files) for (const x of (await getJson(f)).items) if (ids.has(x.id)) found.push(x);
    libraries[kind] = { format: meta.format, version: 1, items: found };
  }
  return { format: PACK_FORMAT, version: 1, source: location.href.split("?")[0], license: ui.index.license, libraries };
}

async function deliver(items, how) {
  const btns = [$("download"), $("useStudio")];
  btns.forEach((b) => { b.disabled = true; });
  try {
    const pack = await buildPack(items);
    if (how === "studio" && opener) {
      opener.postMessage({ type: "suikasha-3d-pick", pack }, "*"); // 中身は公開の素材だけ（受け取る側がこのサイトの住所かを確かめる）
      $("picked").textContent = `${items.length} 件を Studio に送りました`;
      return;
    }
    const blob = new Blob([JSON.stringify(pack, null, 1)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `suikasha-3d-${new Date().toISOString().slice(0, 10)}-${items.length}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  } catch (err) {
    alert(`取り出せませんでした: ${err.message}`);
  } finally {
    btns.forEach((b) => { b.disabled = false; });
  }
}

window.addEventListener("message", (e) => {
  if (opener && e.source === opener && e.data?.type === "suikasha-3d-picked") {
    $("picked").textContent = "Studio に入りました。ポーズ人形の「自分の」の欄を見てください";
    ui.picked.clear();
    setTimeout(render, 1500);
  }
});

/* ---------- はじめる ---------- */

$("q").addEventListener("input", (e) => { ui.q = e.target.value.trim(); ui.shown = PAGE; render(); });
$("hideStudio").addEventListener("change", (e) => { ui.hideStudio = e.target.checked; ui.shown = PAGE; render(); });
$("more").addEventListener("click", () => { ui.shown += PAGE; render(); });
$("clear").addEventListener("click", () => { ui.picked.clear(); render(); });
$("download").addEventListener("click", () => void deliver([...ui.picked.values()], "download"));
$("useStudio").addEventListener("click", () => void deliver([...ui.picked.values()], "studio"));

ui.index = await getJson("index.json");
const hash = new URLSearchParams(location.hash.slice(1));
if (ui.index.kinds[hash.get("kind")]) ui.kind = hash.get("kind");
render();
