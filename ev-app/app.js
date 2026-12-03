const FRESHNESS_MS = 5 * 24 * 60 * 60 * 1000;
const DATA_URL = "data/ev-data.json";
const LS_DATA = "eaf_data";
const LS_TS = "eaf_ts";
const GEWICHTE = { preis: 0.30, familie: 0.25, ausstattung: 0.20, reichweite: 0.15, ladezeit: 0.10 };
const SORTIERUNG = {
  empfehlung: { label: "Empfehlung", fn: (a, b) => b.gesamt - a.gesamt },
  preis: { label: "Preis (aufsteigend)", fn: (a, b) => a.preisAbEUR - b.preisAbEUR },
  familie: { label: "Familienfreundlichkeit", fn: (a, b) => b.scores.familie - a.scores.familie },
  ausstattung: { label: "Ausstattung", fn: (a, b) => b.scores.ausstattung - a.scores.ausstattung },
  reichweite: { label: "Reichweite (absteigend)", fn: (a, b) => b.reichweiteKmWLTP - a.reichweiteKmWLTP },
  ladezeit: { label: "Ladezeit 10–80 % (aufsteigend)", fn: (a, b) => a.ladezeit10_80Min - b.ladezeit10_80Min }
};

let daten = null;
let sortKey = "empfehlung";

function preisScore(preis, max) { return Math.round(100 - (preis / max) * 100); }
function reichweiteScore(km) { return Math.max(0, Math.min(100, Math.round((km / 700) * 100))); }
function ladezeitScore(min) { return Math.max(0, Math.min(100, Math.round(100 - ((min - 15) / 25) * 100))); }

function anreichern(m, max) {
  const preis = preisScore(m.preisAbEUR, max);
  const reichweite = reichweiteScore(m.reichweiteKmWLTP);
  const ladezeit = ladezeitScore(m.ladezeit10_80Min);
  const familie = m.scores.familie;
  const ausstattung = m.scores.ausstattung;
  return Object.assign({}, m, {
    scores: { preis, familie, ausstattung, reichweite, ladezeit },
    gesamt: Math.round(preis * GEWICHTE.preis + familie * GEWICHTE.familie + ausstattung * GEWICHTE.ausstattung + reichweite * GEWICHTE.reichweite + ladezeit * GEWICHTE.ladezeit)
  });
}

function commonsUrl(datei) {
  return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(datei) + "?width=900";
}

function fmtEUR(n) { return n.toLocaleString("de-DE") + " €"; }

function karte(m, rang) {
  const bilder = m.bilder.map(b =>
    `<figure><img src="${commonsUrl(b.datei)}" alt="${m.name} – ${b.label}" loading="lazy" onerror="this.onerror=null;this.src='icons/placeholder.svg'"><figcaption>${b.label}</figcaption></figure>`
  ).join("");
  const balken = [
    ["Preis", m.scores.preis],
    ["Familie", m.scores.familie],
    ["Ausstattung", m.scores.ausstattung],
    ["Reichweite", m.scores.reichweite],
    ["Ladezeit", m.scores.ladezeit]
  ].map(([l, v]) => `<div class="bar-row"><span>${l}</span><span class="bar"><i style="width:${v}%"></i></span><b>${v}</b></div>`).join("");
  return `<article class="card">
    <div class="gallery"><span class="rank">#${rang}</span>${bilder}</div>
    <div class="body">
      <div class="hersteller">${m.hersteller}</div>
      <h2>${m.name}</h2>
      <div class="price">ab ${fmtEUR(m.preisAbEUR)} <small>· Gesamtwertung ${m.gesamt}/100</small></div>
      <div class="specs">
        <div class="spec"><b>${m.reichweiteKmWLTP} km</b>Reichweite (WLTP)</div>
        <div class="spec"><b>${m.ladezeit10_80Min} Min</b>Ladezeit 10–80 % (bis ${m.ladeleistungKW} kW)</div>
        <div class="spec"><b>${m.kofferraumL} l</b>Kofferraumvolumen</div>
        <div class="spec"><b>${m.sitze} Sitze</b>Familienpraxis</div>
      </div>
      <div class="bars">${balken}</div>
      <div class="foerderung">💶 Förderung: ${m.foerderung}</div>
      <div class="actions"><a class="btn primary" href="${m.link}" target="_blank" rel="noopener">Hersteller ansehen</a></div>
    </div>
  </article>`;
}

function render() {
  const liste = document.getElementById("liste");
  const modelle = daten.modelle.map(m => anreichern(m, daten.maxPreisEUR)).sort(SORTIERUNG[sortKey].fn);
  liste.innerHTML = modelle.map((m, i) => karte(m, i + 1)).join("");
  document.getElementById("hinweis").textContent = daten.hinweis;
  document.getElementById("foerderung").textContent = "ℹ️ " + daten.foerderungAllgemein;
  const ts = Number(localStorage.getItem(LS_TS) || 0);
  document.getElementById("stand").textContent = ts
    ? "Angebote aktualisiert am " + new Date(ts).toLocaleString("de-DE") + " (Stand der Daten: " + daten.stand + ")"
    : "Stand der Daten: " + daten.stand;
}

async function ladeDaten(force) {
  const ts = Number(localStorage.getItem(LS_TS) || 0);
  const cached = localStorage.getItem(LS_DATA);
  if (!force && cached && Date.now() - ts < FRESHNESS_MS) {
    daten = JSON.parse(cached);
    render();
    return;
  }
  document.getElementById("liste").innerHTML = '<div class="loading">Suche nach aktuellen Angeboten …</div>';
  try {
    const res = await fetch(DATA_URL + "?ts=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    daten = await res.json();
    localStorage.setItem(LS_DATA, JSON.stringify(daten));
    localStorage.setItem(LS_TS, String(Date.now()));
  } catch (e) {
    if (cached) {
      daten = JSON.parse(cached);
    } else {
      document.getElementById("liste").innerHTML = '<div class="loading">Keine Daten verfuegbar (offline?). Bitte Verbindung pruefen.</div>';
      return;
    }
  }
  render();
}

document.getElementById("sortbar").addEventListener("click", e => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  sortKey = btn.dataset.sort;
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === btn));
  render();
});
document.getElementById("refresh").addEventListener("click", () => ladeDaten(true));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
ladeDaten(false);
