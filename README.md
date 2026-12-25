# Nauka — mój Deepstash

Hub kursów, które robimy razem: postęp, quizy po lekcjach, powtórki wg krzywej zapominania (1, 3, 7, 14, 30, 90 dni; błąd = od nowa).
Strona: https://piotrdacjusz.github.io/nauka/

- `kursy.json` — kursy i lekcje (linki do podręczników), `quizy/<kurs>.json` — pytania `{lekcja: [{q, a, ok, why}]}`
- postęp w localStorage (`nauka-v1`), kopia JSON na ekranie „kopia postępu”
- nowy kurs: dopisz do `kursy.json`, quizy do `quizy/`, plik do listy w `sw.js` i podbij `WERSJA`
- test: `node test/iphone.js http://localhost:8766/nauka/` (iPhone 13 mini, zero błędów konsoli)
