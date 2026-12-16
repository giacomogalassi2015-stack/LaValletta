# Come si cambiano prezzi, offerte e festività

Tutto quello che il sito dice sui prezzi arriva da un solo foglio Google.
Nel codice del sito non c'è nemmeno un euro scritto a mano: se cambi il
foglio, il sito cambia da solo, senza che nessuno debba toccare niente e
senza ripubblicare nulla.

**Il foglio:**
https://docs.google.com/spreadsheets/d/1dZAd-bxnJYnAlvtjdplqxEjPm9EW9OkQfBBR3-XFr-A/edit

Una cosa sola va lasciata com'è: la condivisione deve restare su
**"Chiunque abbia il link può visualizzare"**. Se la togli, il sito non
riesce più a leggere i prezzi.

---

## Le quattro schede

### `tariffe` — quanto costa una notte

| colonna | cosa ci scrivi |
|---|---|
| `data_inizio`, `data_fine` | il periodo, in formato 01/04/2027 |
| `prezzo_king`, `prezzo_deluxe` | il prezzo a notte (puoi scrivere `€ 125` o `125`) |
| `min_notti` | soggiorno minimo per chi arriva in quel periodo (vuoto = quello generale) |
| `note` | per te, il sito non la legge |

**Il periodo decide anche la stagione.** Le date che nessuna riga copre
non si possono scegliere sul calendario: sono grigie. Oggi l'ultima riga
finisce il 31 ottobre 2027, quindi dal 1° novembre in poi il calendario è
chiuso. Quando vuoi aprire il 2028, aggiungi le righe del 2028.

**Se due periodi si accavallano vince il più corto.** Così per un ponte o
una settimana speciale ti basta aggiungere una riga di tre giorni sopra
quella di stagione: non devi spezzare niente.

### `festivita` — i giorni che costano di più

| colonna | cosa ci scrivi |
|---|---|
| `data` | un giorno solo, 26/03/2027 |
| `nome` | per te |
| `maggiorazione_perc` | quanto si aggiunge, es. `30%` |
| `min_notti` | soggiorno minimo per chi arriva quel giorno |
| `promo_ammesse` | `SI` o `NO` |

Una notte di festa **non** prende anche la maggiorazione del weekend: o
l'una o l'altra, mai tutte e due.

Attenzione: una festività fuori dai periodi di `tariffe` non serve a
niente, perché quel giorno non è prenotabile. Oggi la Pasqua 2027 (26–28
marzo) è in questa situazione: le tariffe cominciano il 1° aprile.

### `promozioni` — gli sconti

Una riga per offerta. **`attiva` deve essere `SI`**, altrimenti la riga
viene ignorata: è così che accendi e spegni un'offerta.

| colonna | cosa ci scrivi |
|---|---|
| `nome` | per te |
| `camera` | `tutte`, `king` o `deluxe` |
| `soggiorno_dal`, `soggiorno_al` | su quali notti vale (vuoto = tutte) |
| `sconto_perc` | es. `15%` |
| `notte_gratis_ogni` | es. `4` per "4 notti al prezzo di 3" |
| `min_notti_promo` | quante notti servono per averla |
| `giorni_arrivo` | es. `ven,sab` (vuoto = qualsiasi giorno) |
| `arrivo_entro_giorni` | last minute: `10` = solo per chi arriva entro 10 giorni |
| `prenota_almeno_giorni_prima` | prenota prima: `60` = solo chi prenota con 60 giorni di anticipo |
| `prenotabile_dal`, `prenotabile_al` | in che giorni dell'anno l'offerta è in vetrina |
| `codice` | se lo metti, l'offerta si vede solo a chi scrive quel codice |
| `icona` | vedi sotto |
| `etichetta_sito` | **il testo che legge il cliente**, in tutte le lingue |
| `in_evidenza` | `SI` = compare anche sopra il calendario, prima di scegliere le date |

Scrivi `sconto_perc` **oppure** `notte_gratis_ogni`, mai tutti e due: con
tutti e due la riga viene scartata.

**Le offerte non si sommano.** Se un soggiorno ne prende più di una, il
sito applica quella che fa risparmiare di più, e basta.

`etichetta_sito` si vede uguale in tutte e cinque le lingue, quindi
conviene tenerla corta e fatta di numeri: `-20%`, `4 = 3`, `-15% last
minute`.

**I nomi delle icone che funzionano:**
`percentuale`, `fulmine`, `clessidra`, `calendario`, `luna`, `foglia`,
`regalo`, `cuore`, `stella`. Un nome diverso non è un errore: resta
l'etichetta, senza icona.

**Sui codici.** Il codice si legge in chiaro: chi se ne intende può
trovarlo guardando dentro la pagina. Va bene per premiare chi torna o chi
riceve la newsletter, non per uno sconto che non vuoi far sapere in giro.
Chi riceve un link fatto così entra con il codice già dentro:
`https://www.cadellavalletta.it/ITA/camera-king-ita?promo=BENTORNATO`

### `impostazioni` — le regole generali

Una riga per regola, `chiave` e `valore`.

| chiave | oggi | cosa fa |
|---|---|---|
| `min_notti_default` | 2 | soggiorno minimo quando non lo dice né il periodo né la festività |
| `maggiorazione_weekend` | 5% | quanto si aggiunge nelle notti di weekend |
| `notti_weekend` | ven,sab | quali notti contano come weekend |
| `sconto_uso_singolo` | — | sconto per chi dorme da solo |
| `maggiorazione_notte_singola` | — | quanto si aggiunge per una notte sola |
| `tassa_soggiorno_persona_notte` | | tassa di soggiorno |
| `tassa_soggiorno_max_notti` | | dopo quante notti la tassa smette di salire |
| `caparra_perc` | 40% | **letta ma mai mostrata**: la caparra la spieghi tu rispondendo, il sito non la nomina mai, in nessuna lingua |
| `notti_orfane` | NO | interruttore non ancora usato |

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

## L'ordine dei conti, per curiosità

Per ogni notte, in quest'ordine:

1. il prezzo del periodo
2. festività **oppure** weekend, mai tutti e due
3. l'offerta migliore fra quelle che valgono
4. sconto uso singolo, se l'ospite è uno
5. maggiorazione, se la notte è una sola
6. arrotondamento all'euro

Poi si somma la tassa di soggiorno. L'arrotondamento è notte per notte,
così le righe del *Dettaglio per notte* sommate danno esattamente il
totale scritto sopra: un cliente che controlla trova i conti giusti.
