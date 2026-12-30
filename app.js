// Nauka — hub kursów: postęp, quizy, powtórki wg krzywej zapominania
const INTERWALY = [1, 3, 7, 14, 30, 90]; // dni
const KLUCZ = "nauka-v1";
const NA_SESJE = 15;

let KURSY = [], QUIZY = {}, S = wczytaj();
const $ = s => document.querySelector(s);
const app = () => $("#app");

function wczytaj() {
  try { const s = JSON.parse(localStorage.getItem(KLUCZ)); if (s && s.done && s.q) return s; } catch (e) {}
  return { done: {}, q: {}, start: dzis() };
}
function zapisz() { localStorage.setItem(KLUCZ, JSON.stringify(S)); }

function dzis(plus = 0) {
  const d = new Date(); d.setDate(d.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dniDo(data) {
  const [a, b] = [new Date(dzis() + "T12:00"), new Date(data + "T12:00")];
  return Math.round((b - a) / 864e5);
}
function kiedy(n) {
  if (n <= 0) return "dziś";
  if (n === 1) return "jutro";
  if (n === 2) return "pojutrze";
  return `za ${n} dni`;
}
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function tasuj(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pytania(kid, lid) { return (QUIZY[kid] && QUIZY[kid][lid]) || []; }
function kurs(kid) { return KURSY.find(k => k.id === kid); }

// --- powtórki ---
function wszystkiePytania(filtr) {
  const out = [];
  for (const k of KURSY) for (const l of k.lekcje) {
    const kl = `${k.id}/${l.id}`;
    if (!S.done[kl]) continue;
    pytania(k.id, l.id).forEach((p, i) => {
      const id = `${kl}/${i}`, st = S.q[id];
      if (!filtr || filtr(id, st, k, l)) out.push({ id, p, k, l, st });
    });
  }
  return out;
}
const doPowtorki = () => wszystkiePytania((id, st) => st && st.d <= dzis());
function odpowiedz(id, dobrze, tryb) {
  const st = S.q[id] || { s: -1, d: dzis(1) };
  if (!dobrze) { st.s = 0; st.d = dzis(INTERWALY[0]); }
  else if (tryb === "powtorka") { st.s = Math.min(st.s + 1, INTERWALY.length - 1); st.d = dzis(INTERWALY[st.s]); }
  st.n = (st.n || 0) + 1; if (dobrze) st.ok = (st.ok || 0) + 1;
  S.q[id] = st; zapisz();
}

function oznacz(kid, lid, zrobione) {
  const kl = `${kid}/${lid}`;
  if (zrobione) {
    S.done[kl] = dzis();
    pytania(kid, lid).forEach((p, i) => { const id = `${kl}/${i}`; if (!S.q[id]) S.q[id] = { s: 0, d: dzis(INTERWALY[0]) }; });
  } else delete S.done[kl];
  zapisz();
}
const ileZrobionych = k => k.lekcje.filter(l => S.done[`${k.id}/${l.id}`]).length;
const nastepna = k => k.lekcje.find(l => !S.done[`${k.id}/${l.id}`]);

// --- aktualizacja PWA (Piotr 30.12: „żeby zapisana strona aktualizowała się względem nowych buildów, najchętniej jednym przyciskiem”) ---
// czyści tylko pamięć podręczną (caches), nigdy localStorage z postępem i wersjami ćwiczeń
const wersjaLokalna = async () => { try { return (await caches.keys()).find(x => x.startsWith("nauka-")) || null; } catch (e) { return null; } };
const wersjaSieci = async () => { try { const t = await (await fetch("sw.js", { cache: "no-store" })).text(); return (t.match(/WERSJA = "([^"]+)"/) || [])[1] || null; } catch (e) { return null; } };
async function aktualizuj() {
  const b = document.querySelectorAll(".aktual"); b.forEach(x => { x.disabled = true; x.firstChild.textContent = "⟳ Aktualizuję… "; });
  try {
    const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (r) { await r.update().catch(() => {}); const w = r.installing || r.waiting; if (w) w.postMessage("skipWaiting"); }
    await Promise.all((await caches.keys()).map(k => caches.delete(k)));
  } catch (e) {}
  location.reload();
}
const przyciskAkt = () => `<button class="aktual" type="button">⟳ Aktualizuj <small class="wer"></small></button>`;
async function podepnijAkt() {
  document.querySelectorAll(".aktual").forEach(x => x.onclick = aktualizuj);
  const l = await wersjaLokalna(); document.querySelectorAll(".aktual .wer").forEach(x => x.textContent = l || "");
}
async function sprawdzNowa() {
  const [l, s] = await Promise.all([wersjaLokalna(), wersjaSieci()]);
  if (l && s && l !== s && !document.getElementById("nowa")) {
    const d = document.createElement("button"); d.id = "nowa"; d.type = "button"; d.textContent = "Jest nowa wersja, dotknij, żeby zaktualizować";
    d.onclick = aktualizuj; document.body.prepend(d);
  }
}

// --- widoki ---
function pasek(z, w) { return `<div class="pasek" role="progressbar" aria-valuenow="${z}" aria-valuemax="${w}"><i style="width:${w ? (100 * z / w) : 0}%"></i></div>`; }

// grupy na ekranie głównym (Piotr 29.12: osobno Studia i Zawodowe); kurs bez pola grupa = zawodowe
const GRUPY = [["zawodowe", "Zawodowe"], ["studia", "Studia"]];
function ekranStart() {
  const due = doPowtorki(), lekcjeDue = new Set(due.map(x => `${x.k.id}/${x.l.id}`)).size;
  const przyszle = wszystkiePytania((id, st) => st && st.d > dzis()).map(x => x.st.d).sort();
  const nast = przyszle[0];
  const wszystkie = KURSY.reduce((a, k) => a + k.lekcje.length, 0), zrob = KURSY.reduce((a, k) => a + ileZrobionych(k), 0);
  app().innerHTML = `
  <header class="glowa">
    ${przyciskAkt()}
    <h1>Nauka</h1>
    <p>${zrob} z ${wszystkie} lekcji za Tobą</p>
  </header>
  <main>
    ${KURSY.filter(k => k.naGorze).map(k => `<a class="kafel" href="${k.naGorze.url}"><b>${esc(k.naGorze.t)}</b><small>${esc(k.naGorze.opis || "")}</small></a>`).join("")}
    <a class="powt ${due.length ? "" : "pusta"}" href="${due.length ? "#/powtorka" : "#/"}">
      <span class="licz">${due.length}</span>
      <span class="opis">${due.length ? `<b>do powtórki dziś</b><small>pytania z ${lekcjeDue} lekcji · ok. ${Math.max(1, Math.round(Math.min(due.length, NA_SESJE) * 0.4))} min</small>` : `<b>dziś czysto</b><small>${nast ? `następna powtórka ${kiedy(dniDo(nast))}` : "oznacz lekcję jako zrobioną, a pytania wrócą jutro"}</small>`}</span>
    </a>
    ${GRUPY.map(([g, tyt]) => { const kk = KURSY.filter(k => (k.grupa || "zawodowe") === g); return kk.length ? `
    <h2 class="grupa"><span class="etyk">${tyt}</span></h2>
    <ul class="kursy">
      ${kk.map(k => { const z = ileZrobionych(k), n = k.lekcje.length; return `
      <li><a href="#/k/${k.id}">
        <span class="plama">${ikona(k.ikona)}</span>
        <span class="tr"><b>${esc(k.nazwa)}</b>${pasek(z, n)}<small>${z === n ? "cały kurs przerobiony" : `${z} / ${n} · dalej: ${esc(nastepna(k).t)}`}</small></span>
      </a></li>`; }).join("")}
    </ul>` : ""; }).join("")}
    <a class="stopka" href="#/kopia">${ikona("kopia")} kopia postępu</a>
  </main>`;
}

function ekranKurs(kid) {
  const k = kurs(kid); if (!k) return (location.hash = "#/");
  const z = ileZrobionych(k), n = nastepna(k), maQuiz = wszystkiePytania((id, st, kk) => kk.id === kid).length;
  app().innerHTML = `
  <header class="glowa mala">
    <a class="wstecz" href="#/" aria-label="Wróć">${ikona("wstecz")}</a>
    ${przyciskAkt()}
    <h1>${esc(k.nazwa)}</h1>
    <p>${esc(k.podtytul)}</p>
    ${pasek(z, k.lekcje.length)}<p class="ile">${z} z ${k.lekcje.length} lekcji</p>
  </header>
  <main>
    ${k.naGorze ? `<a class="kafel" href="${k.naGorze.url}"><b>${esc(k.naGorze.t)}</b><small>${esc(k.naGorze.opis || "")}</small></a>` : ""}
    ${n ? `<section class="nast">
      <span class="etyk">następna lekcja</span>
      <h2>${esc(n.t)}</h2>
      <div class="przyc"><a class="btn" href="${n.url}" target="_blank" rel="noopener">Otwórz lekcję</a>
      <button class="btn jasny" data-zrob="${n.id}">${ikona("ok")} Zrobione</button></div>
    </section>` : `<section class="nast koniec"><span class="etyk">komplet</span><h2>Cały kurs przerobiony. Teraz tylko powtórki.</h2></section>`}
    ${maQuiz ? `<a class="btn obrys pelny" href="#/quiz/${kid}">Przepytaj mnie z przerobionych</a>` : ""}
    <ol class="lekcje">
      ${k.lekcje.map((l, i) => { const d = !!S.done[`${kid}/${l.id}`]; return `
      <li class="${d ? "zrob" : ""} ${n && n.id === l.id ? "teraz" : ""}">
        <button class="ptak" data-przel="${l.id}" aria-label="${d ? "Cofnij zrobione" : "Oznacz jako zrobione"}" aria-pressed="${d}">${d ? ikona("ok") : `<span>${i + 1}</span>`}</button>
        <a href="${l.url}" target="_blank" rel="noopener">${esc(l.t)}</a>
      </li>`; }).join("")}
    </ol>
  </main>`;
  app().querySelectorAll("[data-zrob]").forEach(b => b.onclick = () => { oznacz(kid, b.dataset.zrob, true); ekranKurs(kid); dymek(kid, b.dataset.zrob); });
  app().querySelectorAll("[data-przel]").forEach(b => b.onclick = () => {
    const lid = b.dataset.przel, byl = !!S.done[`${kid}/${lid}`];
    oznacz(kid, lid, !byl); ekranKurs(kid); if (!byl) dymek(kid, lid);
  });
}

function dymek(kid, lid) {
  const ile = pytania(kid, lid).length;
  const d = document.createElement("div"); d.className = "dymek";
  d.innerHTML = `<p><b>Zrobione.</b> ${ile ? "Pytania z tej lekcji wrócą do powtórki." : "Ta lekcja nie ma jeszcze pytań."}</p>${ile ? `<a class="btn" href="#/quiz/${kid}/${lid}">Sprawdź się teraz</a>` : ""}<button class="zamknij" aria-label="Zamknij">×</button>`;
  document.body.appendChild(d);
  const zdejmij = () => d.remove();
  d.querySelector(".zamknij").onclick = zdejmij;
  d.querySelector("a") && (d.querySelector("a").onclick = zdejmij);
  setTimeout(zdejmij, 9000);
}

// --- quiz ---
let Q = null;
function startQuiz(tryb, kid, lid) {
  let pula;
  if (tryb === "powtorka") pula = tasuj(doPowtorki()).slice(0, NA_SESJE);
  else if (lid) pula = pytania(kid, lid).map((p, i) => ({ id: `${kid}/${lid}/${i}`, p, k: kurs(kid), l: kurs(kid).lekcje.find(l => l.id === lid) }));
  else pula = tasuj(wszystkiePytania((id, st, k) => k.id === kid)).slice(0, 10);
  if (!pula.length) return (location.hash = kid ? `#/k/${kid}` : "#/");
  Q = { tryb, kid, pula, i: 0, dobrze: 0, bledy: [] };
  krokQuizu();
}
function krokQuizu() {
  const x = Q.pula[Q.i], kol = tasuj(x.p.a.map((t, j) => ({ t, j })));
  const powrot = Q.kid ? `#/k/${Q.kid}` : "#/";
  app().innerHTML = `
  <header class="glowa mala quizg">
    <a class="wstecz" href="${powrot}" aria-label="Przerwij">${ikona("wstecz")}</a>
    <p class="ile">${Q.tryb === "powtorka" ? "powtórka" : "quiz"} · ${Q.i + 1} z ${Q.pula.length}</p>
    ${pasek(Q.i, Q.pula.length)}
  </header>
  <main class="quiz">
    <p class="skad">${esc(x.k.nazwa)} · ${esc(x.l.t)}</p>
    <h2>${esc(x.p.q)}</h2>
    <div class="odp">${kol.map(o => `<button class="o" data-j="${o.j}">${esc(o.t)}</button>`).join("")}</div>
    <div class="why" hidden></div>
    <button class="btn pelny dalej" hidden>${Q.i + 1 < Q.pula.length ? "Dalej" : "Koniec"}</button>
  </main>`;
  app().querySelectorAll(".o").forEach(b => b.onclick = () => {
    if (Q.zablok) return; Q.zablok = true;
    const j = +b.dataset.j, ok = j === x.p.ok;
    app().querySelectorAll(".o").forEach(c => { c.disabled = true; if (+c.dataset.j === x.p.ok) c.classList.add("dobra"); });
    if (!ok) b.classList.add("zla");
    if (ok) Q.dobrze++; else Q.bledy.push(x);
    odpowiedz(x.id, ok, Q.tryb);
    const w = app().querySelector(".why"); w.hidden = false;
    w.innerHTML = `<b>${ok ? "Dobrze." : "Nie tym razem."}</b> ${esc(x.p.why || "")}`;
    const d = app().querySelector(".dalej"); d.hidden = false; d.focus({ preventScroll: true });
    d.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  app().querySelector(".dalej").onclick = () => { if (!Q || !Q.zablok) return; Q.zablok = false; Q.i++; Q.i < Q.pula.length ? krokQuizu() : koniecQuizu(); };
  window.scrollTo(0, 0);
}
function koniecQuizu() {
  const { dobrze, pula, bledy, tryb, kid } = Q, zostalo = doPowtorki().length;
  const przyszle = wszystkiePytania((id, st) => st && st.d > dzis()).map(x => x.st.d).sort();
  app().innerHTML = `
  <header class="glowa mala"><a class="wstecz" href="${kid ? `#/k/${kid}` : "#/"}" aria-label="Wróć">${ikona("wstecz")}</a><p class="ile">${tryb === "powtorka" ? "powtórka" : "quiz"} skończony</p></header>
  <main class="wynik">
    <p class="wielki">${dobrze} z ${pula.length}</p>
    <p>${tryb === "powtorka" ? (dobrze === pula.length ? "Czysto. Te pytania odsuwają się w czasie." : "Pomyłki wracają jutro, reszta odsuwa się w czasie.") : (dobrze === pula.length ? "Czysto. Terminy powtórek bez zmian." : "Pomyłki wracają jutro, terminy reszty bez zmian.")}</p>
    ${bledy.length ? `<h3>Do zapamiętania</h3><ul class="bledy">${bledy.map(x => `<li><b>${esc(x.p.q)}</b><span>${esc(x.p.a[x.p.ok])}</span></li>`).join("")}</ul>` : ""}
    <p class="drobny">${zostalo ? `Na dziś zostało jeszcze ${zostalo}.` : przyszle.length ? `Następna powtórka ${kiedy(dniDo(przyszle[0]))}.` : ""}</p>
    ${zostalo && tryb === "powtorka" ? `<a class="btn pelny" href="#/powtorka?${Date.now()}">Powtórz kolejne</a>` : ""}
    <a class="btn obrys pelny" href="#/">Ekran główny</a>
  </main>`;
  Q = null;
}

// --- kopia ---
function ekranKopia() {
  const txt = JSON.stringify(S);
  app().innerHTML = `
  <header class="glowa mala"><a class="wstecz" href="#/" aria-label="Wróć">${ikona("wstecz")}</a><h1>Kopia postępu</h1><p>Postęp żyje w tym telefonie. Kopia chroni go przed wyczyszczeniem Safari.</p></header>
  <main class="kopia">
    <button class="btn pelny" id="eksport">Zapisz kopię (plik JSON)</button>
    <label class="btn obrys pelny">Wczytaj kopię z pliku<input type="file" id="import" accept=".json,application/json" hidden></label>
    <p class="drobny">${Object.keys(S.done).length} lekcji zrobionych · ${Object.keys(S.q).length} pytań w powtórkach</p>
    <p id="kom" class="kom" role="status"></p>
  </main>`;
  $("#eksport").onclick = async () => {
    const nazwa = `nauka-kopia-${dzis()}.json`, plik = new File([txt], nazwa, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [plik] })) { try { await navigator.share({ files: [plik], title: nazwa }); return; } catch (e) { if (e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(plik); a.download = nazwa; a.click();
    $("#kom").textContent = "Kopia zapisana.";
  };
  $("#import").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d.done || !d.q) throw new Error("zły plik");
      S = d; zapisz(); $("#kom").textContent = `Wczytane: ${Object.keys(S.done).length} lekcji.`;
    } catch (err) { $("#kom").textContent = "To nie jest kopia z tej aplikacji."; }
  };
}

// --- router ---
function trasa() {
  Q = null; S = wczytaj();
  const h = location.hash.replace(/\?.*$/, "");
  let m;
  if ((m = h.match(/^#\/k\/([\w-]+)$/))) ekranKurs(m[1]);
  else if (h === "#/powtorka") startQuiz("powtorka");
  else if ((m = h.match(/^#\/quiz\/([\w-]+)(?:\/([\w-]+))?$/))) startQuiz("trening", m[1], m[2]);
  else if (h === "#/kopia") ekranKopia();
  else ekranStart();
  podepnijAkt();
}

async function start() {
  try { KURSY = await (await fetch("kursy.json")).json();
  await Promise.all(KURSY.map(async k => { try { const r = await fetch(`quizy/${k.id}.json`); if (r.ok) QUIZY[k.id] = await r.json(); } catch (e) {} }));
  addEventListener("hashchange", trasa);
  addEventListener("visibilitychange", () => { if (!document.hidden && !Q) trasa(); });
  trasa();
  } catch (e) { app().innerHTML = `<main><p>Nie udało się uruchomić aplikacji. Sprawdź połączenie.</p><button class="btn pelny" onclick="location.reload()">Spróbuj ponownie</button>${przyciskAkt()}</main>`; podepnijAkt(); }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
  setTimeout(sprawdzNowa, 1500);
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("controllerchange", () => setTimeout(podepnijAkt, 300));
}
start();
