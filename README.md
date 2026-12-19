# Piattino
[Gioca online](https://misciandosky.github.io/piattino/)

PWA in italiano con crediti virtuali, un giocatore e da 1 a 14 avversari automatici. Ingresso uguale per tutti. Le puntate vanno da 0,10 € al minore fra saldo e piatto, in multipli di 0,10 €. Il portafoglio virtuale è modificabile dal menu e salvato sul dispositivo. Da 1 a 5 si versa, da 6 a 10 si ritira. Il mazzo viene rimescolato dopo 40 estrazioni. Ogni giro termina a piatto vuoto.

Per giocare offline apri il sito una volta connesso e installalo dal menu del browser. Per sviluppo locale usa un server HTTP statico su localhost.

Mazzo di Florixc, [Carte napoletane al completo](https://commons.wikimedia.org/wiki/File:Carte_napoletane_al_completo.jpg), pubblico dominio. Le singole carte sono visualizzate tramite CSS.

Immagini © Banca centrale europea · [Monete](https://www.ecb.europa.eu/euro/coins/common/html/index.it.html) · [Banconote](https://www.ecb.europa.eu/euro/banknotes/current/denominations/html/index.it.html). Le immagini mostrano fino a tre tagli rappresentativi. Fa fede la cifra indicata. Powered by Misciandosky.

## Gioca con amici su Wi-Fi
Aprire il gioco su ogni dispositivo, poi scegliere Gioca con amici. Una persona crea il tavolo LAN e sceglie Invita con QR. Il secondo giocatore seleziona Entra in partita LAN e scansiona il primo QR. Chi ospita scansiona la risposta. Ripetere per ogni amico prima di iniziare. Non condividere i dati di connessione con estranei.

WebRTC diretto senza servizi di segnalazione, STUN esterni o TURN. Le reti con isolamento dei dispositivi possono impedire la connessione. Tenere il gioco in primo piano. Una disconnessione durante il giro chiude il tavolo. Ogni giro parte dal saldo LAN configurato. Librerie QR e compressione incluse in qr.js, licenze in licenses.txt.
Chi ospita sceglie la puntata minima in multipli di 0,10 €. Se il piatto scende sotto il minimo si può puntare soltanto tutto il residuo. Si salta chi non ha saldo sufficiente.
