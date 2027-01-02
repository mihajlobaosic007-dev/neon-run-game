/* NEON RUN – podešavanja servera
   apiKey: Web API ključ iz Firebase konzole (Project settings → General).
   To NIJE tajna, ali dok je prazan, igra šalje rezultate bez proverenog identiteta.
   Uputstvo korak po korak: README.md → "Rang lista". */
'use strict';
window.NR = window.NR || {};
window.NR.CONFIG = {
  firebaseUrl: 'https://neon-run-f3c89-default-rtdb.europe-west1.firebasedatabase.app',
  firebaseApiKey: 'AIzaSyB1CWdPOSYmekyptqbkkSoZlYH7fCvEPwg',
  // Adresa servera za igru više igrača, npr. 'https://neon-run.onrender.com' (docs/POSTAVLJANJE.md). Prazno = isključeno.
  serverUrl: 'https://neon-run-game-0q5p.onrender.com',
  // Nagrada za prvo mesto na mesečnoj listi (samo natpis; isplata je uvek ručna). amount: 0 sakriva natpis.
  monthlyPrize: { amount: 100, currency: '€' }
};
