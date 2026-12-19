# Piattino
[Gioca online](https://misciandosky.github.io/piattino/)

PWA in italiano con crediti virtuali, un giocatore e da 1 a 14 avversari automatici. Ingresso uguale per tutti. Le puntate vanno da 0,10 € al minore fra saldo e piatto, in multipli di 0,10 €. Il portafoglio virtuale è modificabile dal menu e salvato sul dispositivo. Da 1 a 5 si versa, da 6 a 10 si ritira. Il mazzo viene rimescolato dopo 40 estrazioni. Ogni giro termina a piatto vuoto.

Per giocare offline apri il sito una volta connesso e installalo dal menu del browser. Per sviluppo locale usa un server HTTP statico su localhost.

Mazzo di Florixc, [Carte napoletane al completo](https://commons.wikimedia.org/wiki/File:Carte_napoletane_al_completo.jpg), pubblico dominio. Le singole carte sono visualizzate tramite CSS.

Immagini © Banca centrale europea · [Monete](https://www.ecb.europa.eu/euro/coins/common/html/index.it.html) · [Banconote](https://www.ecb.europa.eu/euro/banknotes/current/denominations/html/index.it.html). Le immagini mostrano fino a tre tagli rappresentativi. Fa fede la cifra indicata. Powered by Misciandosky.

## Gioca con amici
Apri il gioco su entrambi i dispositivi e mantienilo in primo piano. Crea la partita e comunica il codice temporaneo a sei cifre. Gli amici selezionano Entra in partita e inseriscono il codice. Verifica il numero dei partecipanti prima di iniziare. Il codice non autentica le identità.

Il dispositivo host gestisce turni, carte e saldi virtuali separati. La puntata minima si imposta in multipli di dieci centesimi. Sotto il minimo si gioca tutto il piatto residuo. Se un partecipante esce durante un giro il tavolo si chiude.

Il multiplayer richiede Internet e usa PeerJS 1.5.5 (licenza in licenses.txt), con segnalazione pubblica PeerJS e servizi STUN/TURN predefiniti. Le connessioni dipendono dalla rete e dalla disponibilità dei servizi. Il singolo continua a funzionare offline.
