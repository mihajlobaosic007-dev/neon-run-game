# NEON RUN

Besplatna 3D trka za telefon i računar. Igra za jednog nema instalaciju: sve su obični fajlovi. Igra uživo koristi mali server iz foldera `server`.

## Pokretanje

- **Na računaru:** dvaput klikni na `index.html`.
- **Na internetu:** otpremi ceo folder (osim `tests`, `server/node_modules`, `server/data` i `legacy`) na bilo koji hosting za obične sajtove. Koristi adresu sa `https://`; tada igra može da se doda na početni ekran i radi bez interneta.
- Ako je stara verzija već na nekoj adresi, stavi novu na **istu adresu**. Napredak igrača vezan je za adresu i prenosi se sam.

## Rang lista: šta treba da uradiš u Firebase konzoli

Lista radi i bez ovoga, ali **dok ne uradiš ove korake, bilo ko može da menja ili briše rezultate u bazi**.

1. Otvori Firebase konzolu i svoj projekat `neon-run-f3c89`.
2. **Authentication → Sign-in method → Anonymous → Enable.** Igrači se ne registruju; svako u pozadini dobija svoj identitet.
3. **Project settings → General → Web API Key.** Kopiraj ga u `js/config.js` između navodnika kod `firebaseApiKey`. Taj ključ nije tajna, sme da bude u igri.
4. Otpremi izmenjenu igru i proveri da rezultat stiže na listu.
5. **Realtime Database → Rules.** Sačuvaj stara pravila negde sa strane, pa nalepi sadržaj fajla `firebase.rules.json` i klikni Publish.

Redosled je važan: ako pravila objaviš pre koraka 2–4, novi rezultati se odbijaju dok ih ne završiš. Ništa se ne gubi, igra ih čuva i šalje kasnije.

Šta pravila rade: svako menja samo svoj red, rezultat može samo da raste, mora da bude moguć za dužinu trke, a stari rezultati se samo čitaju. Šta ne mogu: vešt varalica i dalje može da pošalje izmišljen, ali moguć rezultat. Za to bi bio potreban server koji ponavlja celu trku.

## Igra uživo

Trka 1 na 1, Brzi meč, Arena, Zajedno i privatne sobe traže poseban server. Isključeno je dok ga ne postaviš. **Prati [docs/POSTAVLJANJE.md](docs/POSTAVLJANJE.md)**; ono uključuje i korake za rang listu iznad. Kako sve radi: [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md).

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
| `js/leaderboard.js` | rang lista |
| `legacy/index-original.html` | tvoja stara verzija, netaknuta |
| `legacy/neon-run-2.0/` | verzija 2.0, pre velike prerade svetova |

## Testovi (za programera)

`node tests/progress.test.js`, `node tests/powers.test.js`, `node tests/bot.test.js`, `node tests/ui.test.js`, `node tests/update.test.js` (treba Chrome i puppeteer-core). Slike za pregled izgleda: `tests/shots.js` (mape i izazovi), `tests/moments.js` (prelazi, cilj, padovi), `tests/skins.js`, `tests/screens.js`. Brzina i memorija: `tests/perf.js`. Testovi u pregledaču presreću Firebase i ne diraju pravu bazu.
