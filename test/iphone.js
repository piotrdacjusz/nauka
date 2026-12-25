// Test na iPhonie 13 mini: render, lekcja zrobiona, quiz, powtórka; zero błędów konsoli
// użycie: node test/iphone.js <url> <katalog na zrzuty>
const { chromium, devices } = require("playwright");
const URL_ = process.argv[2] || "http://localhost:8765/nauka/";
const OUT = process.argv[3] || "/tmp/nauka-test";
(async () => {
  require("fs").mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.PWE || undefined });
  const ctx = await b.newContext({ ...devices["iPhone 13 Mini"] });
  const p = await ctx.newPage();
  const bledy = [];
  p.on("console", m => { if (m.type() === "error") bledy.push(m.text()); });
  p.on("pageerror", e => bledy.push(String(e)));
  p.on("requestfailed", r => bledy.push("request failed: " + r.url()));
  const ok = (w, opis) => { if (!w) throw new Error("FAIL: " + opis); console.log("ok  " + opis); };

  await p.goto(URL_); await p.waitForSelector(".kursy li");
  ok((await p.locator(".kursy li").count()) === 8, "8 kursów na ekranie głównym");
  ok((await p.textContent(".powt .licz")).trim() === "0", "licznik powtórek = 0 na starcie");
  await p.screenshot({ path: `${OUT}/1-start.png`, fullPage: true });

  await p.click('a[href="#/k/gw"]'); await p.waitForSelector(".nast");
  await p.screenshot({ path: `${OUT}/2-kurs.png`, fullPage: true });
  await p.click("[data-zrob]");
  ok((await p.textContent(".glowa .ile")).includes("1 z 9"), "po „Zrobione” postęp 1 z 9");
  ok((await p.locator(".lekcje li.zrob").count()) === 1, "lekcja 1 odhaczona na liście");
  await p.screenshot({ path: `${OUT}/3-zrobione.png` });

  await p.click(".dymek .btn"); await p.waitForSelector(".quiz h2");
  const n = await p.evaluate(() => Q.pula.length);
  for (let i = 0; i < n; i++) {
    const idx = i === 0 ? await p.evaluate(() => { const x = Q.pula[Q.i]; return (x.p.ok + 1) % x.p.a.length; }) : await p.evaluate(() => Q.pula[Q.i].p.ok);
    await p.click(`.o[data-j="${idx}"]`);
    if (i === 0) { ok(await p.locator(".o.zla").count() === 1, "zła odpowiedź podświetlona"); await p.screenshot({ path: `${OUT}/4-quiz-blad.png` }); }
    ok(await p.isVisible(".why"), `wyjaśnienie widoczne (pytanie ${i + 1})`);
    await p.click(".dalej");
  }
  await p.waitForSelector(".wynik");
  ok((await p.textContent(".wielki")).trim() === `${n - 1} z ${n}`, `wynik quizu ${n - 1} z ${n}`);
  await p.screenshot({ path: `${OUT}/5-wynik.png`, fullPage: true });

  // jutro: przesuwamy daty o dzień wstecz
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("nauka-v1")); for (const k in s.q) s.q[k].d = "2000-01-01"; localStorage.setItem("nauka-v1", JSON.stringify(s)); });
  await p.goto(URL_); await p.waitForSelector(".kursy li");
  ok(+(await p.textContent(".powt .licz")) === n, `jutro do powtórki: ${n}`);
  await p.screenshot({ path: `${OUT}/6-do-powtorki.png` });
  await p.click(".powt"); await p.waitForSelector(".quiz h2");
  const m = await p.evaluate(() => Q.pula.length);
  for (let i = 0; i < m; i++) { await p.click(`.o[data-j="${await p.evaluate(() => Q.pula[Q.i].p.ok)}"]`); await p.click(".dalej"); }
  await p.waitForSelector(".wynik");
  const st = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem("nauka-v1")).q));
  ok(st.every(x => x.s === 1), "po dobrej powtórce każde pytanie na etapie 2 (3 dni)");
  await p.goto(URL_); await p.waitForSelector(".kursy li");
  ok((await p.textContent(".powt .licz")).trim() === "0", "po powtórce licznik 0");
  ok((await p.textContent(".powt small")).includes("za 3 dni"), "następna powtórka za 3 dni");

  // reset po błędzie
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("nauka-v1")); for (const k in s.q) s.q[k].d = "2000-01-01"; localStorage.setItem("nauka-v1", JSON.stringify(s)); });
  await p.goto(URL_); await p.waitForSelector(".kursy li"); await p.click(".powt"); await p.waitForSelector(".quiz h2");
  const id0 = await p.evaluate(() => Q.pula[0].id);
  await p.click(`.o[data-j="${await p.evaluate(() => { const x = Q.pula[0]; return (x.p.ok + 1) % x.p.a.length; })}"]`);
  const s0 = await p.evaluate(id => JSON.parse(localStorage.getItem("nauka-v1")).q[id], id0);
  ok(s0.s === 0 && s0.d > "2000-01-01", "błąd = reset do etapu 1 (jutro)");

  // wszystkie kursy otwierają się
  for (const k of ["chemia", "matematyka", "rysunek", "bhp", "ti", "owi", "animacje"]) {
    await p.goto(URL_ + "#/k/" + k); await p.waitForSelector(".nast");
  }
  await p.goto(URL_ + "#/kopia"); await p.waitForSelector("#eksport");
  await p.screenshot({ path: `${OUT}/7-kopia.png` });
  const sw = await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()));
  ok(sw, "service worker zarejestrowany");

  console.log(bledy.length ? "BŁĘDY KONSOLI:\n" + bledy.join("\n") : "ok  zero błędów konsoli");
  await b.close();
  process.exit(bledy.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
