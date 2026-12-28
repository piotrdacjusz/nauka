// Postęp → Claude: przy „Zrobione” i raz dziennie przy otwarciu wysyła listę przerobionych lekcji formularzem Google
// („Nauka postęp”, piotrdacjusz@). Bez logowania i sekretów; treść to same identyfikatory lekcji i daty.
// Odczyt: bin/nauka-postep.py w vaulcie (arkusz odpowiedzi jako CSV).
const POSTEP_FORM = ""; // https://docs.google.com/forms/d/e/<id>/formResponse
const POSTEP_POLE = ""; // entry.<numer> pola „postep”
function wyslijPostep(powod) {
  if (!POSTEP_FORM || !POSTEP_POLE) return;
  let s = {}, m = {};
  try { s = (JSON.parse(localStorage.getItem("nauka-v1")) || {}).done || {}; } catch (e) {}
  try { m = JSON.parse(localStorage.getItem("nauka-mimochodem")) || {}; } catch (e) {}
  const f = new URLSearchParams();
  f.set(POSTEP_POLE, JSON.stringify({ v: 1, powod, czas: new Date().toISOString(), done: s, mimochodem: m }));
  try { fetch(POSTEP_FORM, { method: "POST", mode: "no-cors", body: f, keepalive: true }).catch(() => {}); } catch (e) {}
  try { localStorage.setItem("nauka-postep-wyslany", new Date().toISOString().slice(0, 10)); } catch (e) {}
}
(function () {
  // w aplikacji: każdy zapis stanu (Zrobione, odhaczenie) idzie też do formularza
  if (typeof zapisz === "function") { const _z = zapisz; zapisz = function () { _z(); wyslijPostep("zapis"); }; }
  if (localStorage.getItem("nauka-postep-wyslany") !== new Date().toISOString().slice(0, 10)) wyslijPostep("otwarcie");
})();
