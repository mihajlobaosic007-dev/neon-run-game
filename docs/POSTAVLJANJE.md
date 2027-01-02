# Kako da uključiš igru uživo

Igra radi i bez ovoga: dok ne završiš korake, dugme UŽIVO kaže da igra više igrača još nije uključena, a sve ostalo radi kao i do sada. Idi redom. **Redosled je važan.**

## 1. Firebase: prijava igrača

U [Firebase konzoli](https://console.firebase.google.com) otvori projekat `neon-run-f3c89`.

1. **Authentication → Sign-in method → Anonymous → Enable.** Svaki igrač u pozadini dobija svoj identitet, bez registracije.
2. Na istom mestu uključi i **Email/Password**. To je samo za igrače koji žele isti napredak na više telefona.
3. **Project settings → General → Web API Key.** Kopiraj ga u `js/config.js`, između navodnika kod `firebaseApiKey`. Ovaj ključ nije tajna.

## 2. Firebase: ključ za server

**Project settings → Service accounts → Generate new private key.** Preuzeće se JSON fajl.

**Ovaj fajl JESTE tajna**: ko ga ima, može da menja celu bazu. Ne šalji ga nikome (ni meni) i ne stavljaj ga na GitHub. Treba ti samo u koraku 4.

## 3. Nova verzija na GitHub

Napravi čist paket, bez nepotrebnih fajlova. U folderu igre pokreni:

```powershell
git archive --format=zip -o ..\neon-run-4.zip multiplayer
```

Raspakuj `neon-run-4.zip` i sadržaj otpremi u repozitorijum `neon-run-game`, kao i prošli put. Paket ima oko 90 fajlova, a sajt prima najviše 100 odjednom. Ako si posle pravljenja paketa menjao `js/config.js`, otpremi i svoju izmenjenu verziju tog fajla.

## 4. Server

GitHub Pages čuva samo obične fajlove i ne može da pokreće server, pa on mora na drugo mesto.

| Hosting | Stalna veza | Cena | Za ovu igru |
|---|---|---|---|
| **Render, plaćeni** (predlog) | da, bez vremenskog ograničenja | 7 $ mesečno (512 MB) | Najlakši: poveže se sa GitHub-om, sve se klikće. Uvek budan. |
| Render, besplatni | da | 0 $ | Samo za probu: zaspi posle 15 min bez igrača, budi se oko minut, ima desetinu jezgra. |
| Fly.io | da | oko 3,7 $ mesečno (512 MB) | Jeftiniji, ali se podešava komandama. |
| Railway | da | od 5 $ mesečno, plus potrošnja | Lak, ali cena zavisi od potrošnje. |
| Svoj VPS | da | razlikuje se | Sve održavaš sam. Nije za početak. |

Cene su proverene u decembru 2026; pre plaćanja pogledaj stranicu hostinga. Kreni sa besplatnim Renderom, pa pređi na plaćeni kad proradi.

Na Renderu:

1. Napravi nalog i izaberi **New → Web Service**, pa repozitorijum `neon-run-game`.
2. Region: najbliži igračima (Frankfurt, ako je ponuđen). **Root Directory ostavi prazno**, jer server koristi iste fajlove kao igra.
3. **Build Command:** `cd server && npm ci --omit=dev`
4. **Start Command:** `node server/src/index.js`
5. **Health Check Path:** `/health`
6. **Environment**: unesi vrednosti iz [server/.env.example](../server/.env.example). U `FIREBASE_SERVICE_ACCOUNT` nalepi ceo sadržaj JSON fajla iz koraka 2. Na besplatnom paketu stavi `MAX_MATCHES` na 5.
7. Kad se podigne, otvori `https://TVOJA-ADRESA/health`. Treba da piše `"ok":true`.

Broj instanci mora da ostane **1** (vidi ograničenja u [ARHITEKTURA.md](ARHITEKTURA.md)).

### Prelazak na 5.0

Server i sajt moraju da se osveže **zajedno**, jer 5.0 ne može da igra uživo sa starom verzijom. Nova podešavanja nisu potrebna. Dok se server pokreće, mečevi koji su u toku se poništavaju bez poraza.

### Prelazak na 6.0

I ovde server i sajt idu **zajedno**. Nova podešavanja nisu potrebna. Pri prvom pokretanju server jednom uradi dve stvari: skloni dogovorene stare redove sa rang liste (kopija ostaje u `mp/archive/cleanup-6`) i zauzme postojeća imena. Izveštaj o duplim imenima je u `mp/audit/usernames`. Ako to ne uspe, server se ne pokreće, a razlog piše u Render logu.

## 5. Poveži igru sa serverom

U `js/config.js` upiši adresu servera kod `serverUrl`, npr. `'https://neon-run.onrender.com'`, i otpremi taj fajl. Proveri sa dva telefona: UŽIVO → Privatna soba → pošalji kod.

## 6. Zaključaj bazu

**Trenutno bilo ko može da čita i menja celu bazu.** Zato ovo ne preskači.

1. Prvo odigraj jednu običnu trku i proveri da rezultat stiže na rang listu. To potvrđuje da korak 1 radi.
2. **Realtime Database → Export JSON**: sačuvaj kopiju baze.
3. **Rules**: sačuvaj stara pravila sa strane, nalepi sadržaj `firebase.rules.json` i klikni **Publish**.
4. Odigraj još jednu trku i jedan meč uživo i proveri da oba rezultata stižu.

Od 6.0 pravila dozvoljavaju svima da čitaju rang liste, a pisanje samo serveru. Ko još ima staru verziju igre (5.x) moraće da je osveži da bi mu se rezultati upisivali.

## Ako nešto ne radi

| Vidiš | Uzrok |
|---|---|
| „Igra više igrača još nije uključena na ovoj adresi“ | prazan `serverUrl` ili `firebaseApiKey` |
| Stalno piše da se povezuje sa serverom | server spava (sačekaj minut), ili adresa igre nije u `ALLOWED_ORIGINS` |
| Server se gasi i piše „Nedostaju podešavanja“ | u poruci piše koja vrednost fali |
| Svi dobijaju grešku prijave | Anonymous nije uključen, ili je `FIREBASE_PROJECT_ID` pogrešan |

Povratak na staro: isprazni `serverUrl` i otpremi `js/config.js`. Igra uživo se isključi, a napredak igrača ostaje.

Svako novo otpremanje na GitHub ponovo pokreće server. Mečevi u toku se tada poništavaju bez poraza, pa otpremaj kad je malo igrača.
