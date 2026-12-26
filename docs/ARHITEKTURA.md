# Kako radi igra uživo (za programera)

## Osnovna ideja

Igra i server koriste **iste fajlove** iz `js/` (spisak je u `server/src/sim.js`). Telefon odmah odigrava trku u koracima od 1/120 s i serveru šalje samo komande: `[korak, komanda]`. Server iz tih komandi ponovo odigra istu trku. Poeni, novčići, pobednik i rang dolaze isključivo iz serverove trke; rezultat koji bi telefon poslao ne postoji u protokolu.

- Napade i pomoć (`fx`) server pošalje igri, koja ih upisuje u svoj tok. Ako to ne uradi za 3 s, upisuje ih server i šalje ceo zapis (`m:sync`).
- Razlika u stanju se otkriva poređenjem i ispravlja istim putem.

## Stanja i prekidi

`WAITING → READY → COUNTDOWN → PLAYING → FINISHED → RESULTS`

| Događaj | Šta se desi |
|---|---|
| kratak prekid, promena mreže, zaključan telefon | igra teče dalje, komande se pošalju po povratku (`m:resume`) |
| osvežena stranica | vraća se u isti meč (`m:sync` i brzo odigravanje) |
| odsutan duže od 12 s | ispada, protivnik nastavlja |
| ispao u prvih 10 s meča 1 na 1 | meč se poništava, rang se ne menja |
| oba otišla | meč se poništava |
| restart servera | mečevi se poništavaju, bez poraza |
| povratak posle kraja | rezultat je u istoriji |
| isti nalog na dva mesta | važi poslednje, prvo dobija poruku |
| prvi stigao na cilj | ostali imaju još 20 s |

## Fajlovi

| Igra | Server |
|---|---|
| `mp.js` pravila oba kraja | `app.js` veze, prijava, poruke |
| `net.js` veza i sat | `match.js` meč |
| `live.js` tok meča | `matchmaker.js` red čekanja, `rooms.js` sobe |
| `auth.js` identitet | `auth.js` provera Firebase tokena |
| `cloud.js`, `merge.js` napredak na nalogu | `saves.js` |
| `mp-ui.js`, `mp-hud.js`, `css/mp.css` izgled | `players.js` rang, sezone, misije, nagrade; `friends.js`; `rating.js` Elo; `guard.js` ograničenja; `store.js` baza |

## Baza (`mp/`, piše samo server)

| Putanja | Sadržaj |
|---|---|
| `mp/players/<uid>` | ime, skin, rang, sezona, statistika, misije |
| `mp/codes/<kod>` | kod igrača → uid |
| `mp/saves/<uid>` | napredak i njegov kontrolni zbir |
| `mp/results/<meč>` | rezultat, upisuje se tačno jednom |
| `mp/hist/<uid>` | poslednji mečevi |
| `mp/lb/<lista>/<period>/<uid>` | rang liste |
| `mp/edges/<a~b>`, `mp/friendIdx/<uid>` | prijateljstva |

Postojeći `leaderboard/` se ne dira: njega i dalje piše igra. **Rezultati igre za jednog nisu serverski provereni**, samo ih pravila baze ograničavaju.

## Spajanje napretka

Pri prvom povezivanju igra pravi lokalnu kopiju (`neonRunSave_precloud`), a server spaja: skupovi (skinovi, dostignuća) se sabiraju, rekordi uzimaju veći, novčići se vode kao prihod i trošak **po uređaju**, pa ponovljeno slanje ništa ne duplira. Server posle upisa pročita zapis i proveri zbir.

## Pokretanje i testovi

```powershell
cd server; npm ci; npm run dev
```

Otvori http://localhost:8080 u dva prozora (jedan privatni). Baza je lokalni fajl, prava se ne dira.

- Server: `node --test server/test/<ime>.test.js`, imena `unit`, `live-race`, `live-rooms`, `live-modes`, `security`
- Dva prava pregledača: `node tests/mp.test.js race|room|coop|auth|off`
- Igra za jednog: `node tests/ui.test.js flow|crawl|net|modes|save|perf`, `tests/progress.test.js`, `tests/bot.test.js`
- Opterećenje: `node server/test/load.js 60 14` (parova, sekundi)

## Izmereno (laptop, robot-igrači na istom računaru)

| Igrača | Mečeva | CPU servera | Memorija | Odgovor p50 / p99 | Ka igraču | Neslaganja |
|---|---|---|---|---|---|---|
| 120 | 60 | 37% jezgra | 174 MB | 1 / 17 ms | 0,9 KB/s | 0 |
| 240 | 120 | 57% jezgra | 205 MB | 8 / 53 ms | 1,0 KB/s | 0 |

Na hostingu nije mereno. Procena za pola jezgra je oko 40 mečeva (80 igrača), za besplatni paket oko 5 mečeva.

## Poznata ograničenja

- **Jedan proces.** Red čekanja, sobe i mečevi su u memoriji. Za više servera treba Redis i vezivanje meča za server. Pri novoj verziji hosting kratko drži oba servera, pa igrači na starom i novom ne vide jedni druge.
- Automat koji igra umesto čoveka (bot) šalje ispravne komande; ograničenja ga ne prepoznaju pouzdano. Izmišljen rezultat nije moguć.
- Napredak iz igre za jednog dolazi sa telefona. Server proverava granice, ali ne može da dokaže svaki novčić.
- Dostignuće osvojeno na dva uređaja bez interneta može nagradu da donese dvaput.
- Stare rang liste i rezultati se ne brišu sami.
- „Obriši napredak“ briše podatke sa telefona, ne i nalog na serveru.
- Različiti pregledači mogu neznatno drugačije da računaju; to ispravlja usklađivanje, ali Safari nije isproban.
