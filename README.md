# NEON RUN

Besplatna 3D trka za telefon i računar. Igra za jednog nema instalaciju: sve su obični fajlovi. Igra uživo koristi mali server iz foldera `server`.

## Pokretanje

- **Na računaru:** dvaput klikni na `index.html`.
- **Na internetu:** otpremi ceo folder (osim `tests`, `server/node_modules`, `server/data` i `legacy`) na bilo koji hosting za obične sajtove. Koristi adresu sa `https://`; tada igra može da se doda na početni ekran i radi bez interneta.
- Ako je stara verzija već na nekoj adresi, stavi novu na **istu adresu**. Napredak igrača vezan je za adresu i prenosi se sam.

## Rang liste (od 6.0)

Igra više ne piše u bazu. Posle trke šalje serveru zapis svojih poteza, server tu trku ponovi i tek onda upiše rezultat. Liste se kod svih osvežavaju same. Ako server spava ili nema interneta, trka čeka na telefonu i šalje se kasnije.

**Dok ne objaviš pravila baze, neko vešt i dalje može direktno da menja bazu.** Koraci: [docs/POSTAVLJANJE.md](docs/POSTAVLJANJE.md), deo 6. Uradi to pre nego što isplatiš prvu nagradu.

## Mesečna nagrada

Iznos i valuta su u `js/config.js`, kod `monthlyPrize`. Mesec se menja u ponoć po Beogradu, a stari meseci ostaju u arhivi. Igra ne isplaćuje ništa sama: pobednika proveravaš i plaćaš ti.

## Igra uživo

Trka 1 na 1, Brzi meč, Arena, Zajedno i privatne sobe traže poseban server. Isključeno je dok ga ne postaviš. **Prati [docs/POSTAVLJANJE.md](docs/POSTAVLJANJE.md)**; ono uključuje i zaključavanje baze. Kako sve radi: [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md).

## Gde je šta

| Fajl | Šta sadrži |
|---|---|
| `js/data.js` | svetovi, skinovi, cene, misije, dostignuća, režimi, nagrade |
| `js/maps.js` | 24 mape (3 po svetu) i pravilo kojim se smenjuju |
| `js/path.js` | oblici staze u prostoru: krivine, petlje, usponi, spirale |
| `js/game.js`, `js/track.js` | pravila igre i pravljenje staze |
| `js/challenges.js`, `js/challenge-view.js` | 16 izazova: pravila i izgled |
| `js/deck.js` | crtanje staze, rupa, račvanja, kapija i prelaza između svetova |
| `js/save.js`, `js/progress.js` | čuvanje, nivoi, novčići, misije |
| `js/gl.js`, `js/shaders.js`, `js/world.js`, `js/entities.js`, `js/runner.js`, `js/fx.js`, `js/view.js` | slika |
| `js/powerups.js` | 9 moći sa staze: šta rade, koliko traju, koliko često se pojavljuju |
| `js/forks.js` | račvanja: parovi putanja po svetu, dužina, brzina, razmak |
| `js/power-view.js`, `js/power-hud.js`, `js/minimap.js`, `css/powers.css` | izgled moći, dva mesta za moći, izbor putanje, mala mapa |
| `js/install.js` | dugme „Dodaj na početni ekran“ i broj igrača uživo |
| `js/audio.js` | muzika i efekti (prave se uživo, nema zvučnih fajlova) |
| `js/ui.js`, `js/hud.js`, `css/style.css` | ekrani i izgled |
| `js/leaderboard.js` | rang liste uživo i red trka za slanje |
| `js/daily.js` | dnevni izazov: jedan pokušaj, nastavak posle prekida |
| `js/names.js` | jedinstvena imena |
| `js/online-ui.js`, `css/online.css` | mesečna lista, ekran izazova, rezultati |
| `legacy/index-original.html` | tvoja stara verzija, netaknuta |
| `legacy/neon-run-2.0/` | verzija 2.0, pre velike prerade svetova |

## Testovi (za programera)

`node tests/progress.test.js`, `node tests/powers.test.js`, `node tests/bot.test.js`, `node tests/ui.test.js`, `node tests/update.test.js`, `node tests/worlds.test.js`, `node tests/online.test.js` (treba Chrome i puppeteer-core). Slike za pregled izgleda: `tests/shots.js` (mape i izazovi), `tests/moments.js` (prelazi, cilj, padovi), `tests/skins.js`, `tests/screens.js`. Brzina i memorija: `tests/perf.js`. Testovi u pregledaču presreću Firebase i ne diraju pravu bazu.
