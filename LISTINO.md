# Come si cambiano prezzi, offerte, festività e prenotazioni

Tutto quello che il sito dice sui prezzi arriva da un solo foglio Google.
Nel codice del sito non c'è nemmeno un euro scritto a mano: se cambi il
foglio, il sito cambia da solo, senza che nessuno debba toccare niente e
senza ripubblicare nulla.

**Il foglio:**
https://docs.google.com/spreadsheets/d/1wofzwEbKuvOG8T-o-ObywKQAWGnieR_RybeCmq4Zzs0/edit

Una cosa sola va lasciata com'è: la condivisione deve restare su
**"Chiunque abbia il link può visualizzare"**. Se la togli, il sito non
riesce più a leggere i prezzi.

---

## Le sei schede

### `tariffe` — quanto costa una notte

| colonna | cosa ci scrivi |
|---|---|
| `data_inizio`, `data_fine` | il periodo, in formato 01/04/2027 |
| `prezzo_king`, `prezzo_deluxe` | il prezzo a notte (puoi scrivere `€ 125` o `125`) |
| `min_notti` | soggiorno minimo sulle notti di quel periodo (vuoto = quello generale) |
| `notte_singola` | `SI` o `NO`: in quel periodo si vende anche una notte sola? |
| `note` | per te, il sito non la legge |

**Il periodo decide anche la stagione.** Le date che nessuna riga copre
non si possono scegliere sul calendario: sono grigie. Oggi la prima riga
comincia il 25 marzo 2027 e l'ultima finisce il 31 ottobre 2027, quindi
dal 1° novembre in poi il calendario è chiuso. Quando vuoi aprire il
2028, aggiungi le righe del 2028.

**Se due periodi si accavallano vince il più corto.** Così per un ponte o
una settimana speciale ti basta aggiungere una riga di tre giorni sopra
quella di stagione: non devi spezzare niente.

### `festivita` — i giorni che costano di più

| colonna | cosa ci scrivi |
|---|---|
| `data` | un giorno solo, 26/03/2027 |
| `nome` | per te |
| `maggiorazione_perc` | quanto si aggiunge, es. `30%` |
| `min_notti` | soggiorno minimo per chi dorme quella notte |
| `promo_ammesse` | `SI` o `NO` |

Una notte di festa **non** prende anche la maggiorazione del weekend: o
l'una o l'altra, mai tutte e due. E con `promo_ammesse = NO` quella notte
resta a prezzo pieno anche dentro un soggiorno scontato.

Attenzione: una festività fuori dai periodi di `tariffe` non serve a
niente, perché quel giorno non è prenotabile.

### `promozioni` — gli sconti

Una riga per offerta. **`attiva` deve essere `SI`**, altrimenti la riga
viene ignorata: è così che accendi e spegni un'offerta.

| colonna | cosa ci scrivi |
|---|---|
| `nome` | per te |
| `camera` | `tutte`, `king` o `deluxe` |
| `soggiorno_dal`, `soggiorno_al` | **quali notti** lo sconto tocca (vuoto = tutte) |
| `sconto_perc` | es. `15%` |
| `notte_gratis_ogni` | es. `4` per "4 notti al prezzo di 3" |
| `min_notti_promo` | quante notti deve durare il soggiorno per averla |
| `giorni_arrivo` | **quali notti della settimana** lo sconto tocca, es. `dom,lun,mar,mer` (vuoto = tutte) |
| `arrivo_entro_giorni` | last minute: `10` = solo per chi arriva entro 10 giorni |
| `prenota_almeno_giorni_prima` | prenota prima: `60` = solo chi prenota con 60 giorni di anticipo |
| `prenotabile_dal`, `prenotabile_al` | in che giorni dell'anno l'offerta si può prendere |
| `icona` | vedi sotto |
| `etichetta_it`, `etichetta_en`, `etichetta_fr`, `etichetta_de`, `etichetta_es` | **il testo che legge il cliente**, una per lingua |
| `etichetta_sito` | la scorta: si usa dove la colonna della lingua è vuota |

**Lo sconto si conta notte per notte, non sul soggiorno in blocco.** Una
notte è scontata solo se cade dentro `soggiorno_dal`–`soggiorno_al`, se è
uno dei `giorni_arrivo`, e se non è una festività con `promo_ammesse =
NO`. Chi prenota due settimane, una dentro l'offerta e una fuori, paga
scontate solo le notti giuste. E vale anche al contrario: chi arriva di
giovedì tiene comunque lo sconto sulle sue notti da domenica a mercoledì.

> La colonna si chiama ancora `giorni_arrivo`, ma non guarda più il
> giorno di arrivo: guarda ogni notte. Se vuoi puoi rinominarla
> `giorni_notti`, il sito capisce tutti e due i nomi. Le etichette che
> dicono "Arrivi dom–mer" vanno cambiate in "Notti dom–mer", altrimenti
> promettono una cosa e il conto ne fa un'altra.

Scrivi `sconto_perc` **oppure** `notte_gratis_ogni`, mai tutti e due: con
tutti e due la riga viene scartata.

**Le offerte non si sommano.** Se un soggiorno ne prende più di una, il
sito applica quella che fa risparmiare di più, e basta.

**Le offerte non si vedono prima di scegliere le date.** Non c'è nessuna
vetrina in cima al widget: lo sconto compare nel preventivo, quando c'è.

**I nomi delle icone che funzionano:**
`percentuale`, `fulmine`, `clessidra`, `calendario`, `luna`, `foglia`,
`regalo`, `cuore`, `stella`. Un nome diverso non è un errore: resta
l'etichetta, senza icona.

### `disponibilita` — le date già prese

| colonna | cosa ci scrivi |
|---|---|
| `camera` | `King`, `Deluxe` o `Tutte` |
| `arrivo`, `partenza` | le date, come sul gestionale |
| `tipo` | `PRENOTAZIONE` oppure `CHIUSURA` |

Si occupano le notti dall'arrivo alla sera prima della partenza: il
giorno di partenza resta libero per il prossimo ospite.

**Sul calendario si vedono tre stati diversi**, perché a chi guarda
cambiano la decisione:

- **grigio chiaro**, senza segno: fuori stagione, non apriamo
- **barrato rosso**: `PRENOTAZIONE`, quella notte è di un altro ospite
- **barrato grigio**: `CHIUSURA`, l'abbiamo chiusa noi

Chi prova lo stesso si sente dire la cosa giusta — *"In queste date la
camera è già prenotata"*, non *"siamo chiusi"*. La mattina della partenza
può cadere su una notte presa: quella notte non si paga, e si riconosce
dall'anello.

Appena sceglie l'arrivo, sotto il calendario compare una riga che dice
cosa manca e fin dove si può andare — *"Ora scegli la partenza · al
massimo fino al 13 mag"* — con accanto **Cambia arrivo**, per ricominciare
senza perdere il mese che si stava guardando.

Le due camere sono indipendenti: una riga su `King` non tocca la Deluxe.
Con `Tutte` si bloccano tutt'e due.

### `impostazioni` — le regole generali

Una riga per regola, `chiave` e `valore`.

| chiave | oggi | cosa fa |
|---|---|---|
| `min_notti_default` | 1 | soggiorno minimo quando non lo dice né il periodo né la festività |
| `notte_singola_giorni` | dom,lun,mar,mer,gio | in che giorni si vende una notte sola |
| `maggiorazione_notte_singola` | 20% | quanto si aggiunge per una notte sola |
| `maggiorazione_weekend` | 5% | quanto si aggiunge nelle notti di weekend |
| `notti_weekend` | ven,sab | quali notti contano come weekend |
| `sconto_uso_singolo` | 5% | sconto per chi dorme da solo |
| `tassa_soggiorno_persona_notte` | 3 | tassa di soggiorno |
| `tassa_soggiorno_max_notti` | 3 | dopo quante notti la tassa smette di salire |
| `notti_orfane` | SI | interruttore non ancora usato |

La riga `sconto_notti_orfane` puoi cancellarla: il sito non la legge.

**La caparra non esiste in nessuna scheda e in nessuna lingua.** Il sito
non la nomina mai: la spieghi tu rispondendo.

### `piani` — le tariffe fra cui l'ospite sceglie

Una riga per tariffa. Oggi ce ne sono due: la flessibile e la non
rimborsabile a −10%.

| colonna | a cosa serve |
|---|---|
| `id` | nome corto senza spazi, serve solo al sito (`standard`, `non_rimborsabile`) |
| `attivo` | SI/NO: NO la spegne subito, senza cancellare la riga |
| `predefinito` | SI sulla tariffa che vale quando l'ospite non sceglie niente. **Una sola riga può averlo** |
| `variazione_perc` | `-10` abbassa il prezzo del 10%, `+5` lo alzerebbe. Vuoto = prezzo pieno |
| `supplemento_soggiorno` | una cifra fissa per tutto il soggiorno |
| `supplemento_persona_notte` | una cifra per persona e per notte |
| `prenota_almeno_giorni_prima` | **la regola del calendario**: sotto questo numero di giorni la tariffa non compare più |
| `min_notti` | sotto queste notti non compare |
| `cumulabile_promo` | NO la fa sparire quando sul soggiorno c'è già un'offerta |
| `rimborsabile`, `cancellazione_gratuita_giorni` | per ora non cambiano niente nel sito: sono il promemoria di cosa hai scritto nei termini |
| `icona` | una fra: percentuale, fulmine, clessidra, calendario, luna, foglia, regalo, cuore, stella |
| `nome_it` … `nome_es` | come si chiama, nelle cinque lingue |
| `condizioni_it` … `condizioni_es` | la riga piccola sotto il nome: cosa sta accettando l'ospite |

**Come si comporta a schermo.** Sotto il totale compaiono le tariffe
ammesse, ognuna col suo prezzo. Se ne è ammessa una sola, non compare
niente: un elenco con un elemento solo è finto, e la frase sulla
cancellazione gratuita, letta a cinque giorni dall'arrivo, prometterebbe
una cosa che non si può più avere.

Oggi la non rimborsabile chiede 30 giorni di anticipo: chi cerca per la
settimana prossima vede solo il prezzo flessibile, esattamente come prima.
Il giorno che vuoi offrirla anche sotto data, svuota
`prenota_almeno_giorni_prima` e ricompare.

**La tariffa scelta arriva nel messaggio.** Se l'ospite prende la non
rimborsabile, su WhatsApp o in mail leggi una riga in più: *Tariffa
scelta: Non rimborsabile −10%*. Se quella riga **non** c'è, la richiesta è
alla flessibile.

Lo sconto si applica notte per notte, poi si arrotonda: su quattro notti
può uscire un euro o due sopra il −10% esatto del totale. È il prezzo da
pagare perché le righe del dettaglio sommate facciano il totale scritto
sopra, che è quello che un cliente controlla davvero.

**I termini e condizioni dicono già tutto questo** (articolo 3: 3.1
flessibile, 3.2 non rimborsabile, 3.3 tariffe promozionali future). Se
cambi `prenota_almeno_giorni_prima` o la percentuale, quell'articolo va
aggiornato a mano in cinque lingue.

Se cancelli la scheda, o Google non la manda, il sito non si ferma: resta
il prezzo di sempre e nessuna scelta di tariffa.

---

## In home: un calendario, due camere

Sopra "Le Nostre Camere" c'è un blocco che chiede le date e risponde con
**i due prezzi**, uno per camera. Da lì non parte nessuna richiesta: si
tocca la camera e si entra nella sua pagina con le date, gli ospiti e la
tariffa già impostati.

Non c'è niente da aggiornare: i prezzi arrivano dallo stesso foglio e li
calcola lo stesso motore delle pagine camera, una camera per volta, con
il prezzo scritto dentro la scheda che porta il nome di quella camera.

Una regola vale solo lì: **una notte si spegne nel calendario di home
solo se è presa in tutte e due le camere.** Se la King è presa e la
Deluxe è libera, la notte resta scegliibile e la scheda della King dice
"non disponibile in queste date". Altrimenti una camera libera sparirebbe
dal calendario per colpa dell'altra.

Se cambi il nome di una camera, cambialo anche nel blocco: sta
nell'HTML delle cinque home, in `data-camera-1-nome` e
`data-camera-2-nome`.

---

## Il soggiorno minimo: guarda tutte le notti, non solo l'arrivo

Se una notte dentro il soggiorno chiede tre notti, tre notti devono
essere — anche per chi arriva il giorno prima.

Esempio vero: il 26 e il 27 marzo chiedono tre notti. Chi arriva il 25
marzo non può fermarsi due notti, perché la seconda è il 26. Il sito
glielo dice con la data in chiaro: *"Il 26 mar richiede minimo 3 notti"*.

**La notte singola ha una regola sua.** Si vende solo nei giorni scritti
in `notte_singola_giorni`, mai in una festività, e mai in un periodo che
ha `notte_singola = NO`. Quando non si può, il minimo diventa due e il
sito spiega perché: *"Venerdì e sabato: minimo 2 notti"*.

---

## Cosa succede se sbagli a scrivere

**Una riga sbagliata non rompe il sito.** Viene saltata, e tutto il resto
continua a funzionare. Il sito scarta una riga quando: la data non esiste
(31/02), la fine viene prima dell'inizio, manca il prezzo, una promozione
non ha nome, o ha sia lo sconto che la notte gratis.

Se vuoi controllare: apri una pagina camera, premi F12, scheda *Console*.
Le righe saltate sono elencate lì, una per una, con il numero di riga.

## Cosa succede se Google non risponde

Il sito usa l'ultima copia del listino che quel telefono o computer aveva
già scaricato. Se non ne ha nessuna, non inventa prezzi: al posto del
totale scrive *"Te lo confermiamo nella risposta"*, e il pulsante per
mandare la richiesta resta dov'è. La richiesta parte lo stesso, con le
date e il numero di ospiti. Non si perde nessun cliente.

## Cosa succede se WhatsApp o la mail non si aprono

Capita nei browser dentro Instagram o Facebook, e su un computer senza
programma di posta. Se dopo un secondo e mezzo non è successo niente, la
pagina scende da sola ai contatti in fondo e li fa lampeggiare: numero,
mail e indirizzo si copiano a mano.

## L'ordine dei conti, per curiosità

Per ogni notte, in quest'ordine:

1. il prezzo del periodo
2. festività **oppure** weekend, mai tutti e due
3. l'offerta migliore fra quelle che valgono, solo sulle notti che tocca
4. sconto uso singolo, se l'ospite è uno
5. maggiorazione, se la notte è una sola
6. la tariffa scelta (flessibile o non rimborsabile)
7. arrotondamento all'euro

La tassa di soggiorno **resta fuori dal totale**: il numero grande è la
camera, e sotto, in piccolo, si legge quanto fa la tassa. L'arrotondamento
è notte per notte, così le righe del *Dettaglio per notte* sommate danno
esattamente il totale scritto sopra: un cliente che controlla trova i
conti giusti.
