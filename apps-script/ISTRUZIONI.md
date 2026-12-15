# Far tornare il calendario Teamup

Dieci minuti, una volta sola. Non serve saper programmare: si copia, si incolla, si preme Esegui.

## Perché serve

Il widget deve sapere quali date sono già prese. Le prende dal calendario Teamup, che le pubblica in un file `.ics`.

Il problema è che Teamup non autorizza i browser a leggere quel file da un altro sito: manca un'intestazione tecnica che serve a dare il permesso. Finora il sito provava a passare da dei "ponti" pubblici gratuiti, ma sono tutti fuori uso. **Il calendario non sa più quali date sono occupate da quando quei ponti sono caduti.**

Un piccolo programma sul tuo account Google risolve: legge lui il file da Teamup — un programma non ha quella restrizione, ce l'hanno solo i browser — e passa al sito solo l'elenco delle date prese.

Non riceve e non salva niente di chi visita il sito. Risponde solo a domande del tipo "quali date sono occupate nella camera king?".

## Cosa fare

**1.** Vai su [script.google.com](https://script.google.com) con il tuo account Google e clicca **Nuovo progetto**.

**2.** Dagli un nome, in alto a sinistra: `Calendario Ca' della Valletta`.

**3.** Nel riquadro grande c'è un esempio di codice. Cancella tutto quello che c'è dentro, apri il file `Codice.gs` che trovi qui in questa stessa cartella, copia tutto il suo contenuto e incollalo al suo posto.

**4.** Salva con l'icona del dischetto.

**5.** In alto c'è un menù a tendina con il nome di una funzione. Scegli **`prova`** e clicca **Esegui**.

La prima volta Google chiede il permesso di leggere siti esterni. Segui: *Rivedi autorizzazioni* → scegli il tuo account → compare un avviso giallo, clicca *Avanzate* → *Apri Calendario Ca' della Valletta (non sicuro)* → *Consenti*.

L'avviso è normale: Google lo mostra per ogni programma che non ha fatto certificare, e questo è tuo.

**6.** In basso si apre il registro di esecuzione. Devi leggere qualcosa come:

```
king: 32 periodi occupati
   dal 2026-06-12 al 2026-06-13
   ...
deluxe: 16 periodi occupati
```

Se i numeri ci sono, sta leggendo Teamup correttamente.

**7.** In alto a destra: **Distribuisci** → **Nuova distribuzione**.

- Clicca l'ingranaggio accanto a *Seleziona tipo* e scegli **App web**.
- *Esegui come*: **Me**.
- *Chi ha accesso*: **Chiunque**.
- **Distribuisci**.

Su *Chi ha accesso* serve davvero **Chiunque**: chi visita il sito non ha un account Google, e il programma deve poter rispondere anche a lui. Non è un rischio — l'unica cosa che sa dire è quali notti sono occupate nelle tue due camere, e i feed a cui può arrivare sono solo quei due, scritti dentro al programma.

**8.** Google ti dà un indirizzo lungo che finisce con `/exec`. Copialo.

**9.** Apri il file `booking.js` nella cartella principale del sito. In cima, dentro `CONFIG`, trovi:

```js
    availabilityEndpoint: '',
```

Incolla l'indirizzo fra gli apici:

```js
    availabilityEndpoint: 'https://script.google.com/macros/s/AKfy.../exec',
```

**10.** Pubblica il sito come fai di solito. Fatto: il calendario torna a mostrare le date occupate.

## Controllare che funzioni

Apri una pagina camera e guarda il calendario: i giorni presi devono essere barrati e tratteggiati, e non cliccabili.

Per una verifica più diretta, incolla nel browser l'indirizzo `/exec` aggiungendoci in fondo `?room=king`. Deve rispondere con un elenco di date. Se invece leggi `{"error":...}`, il messaggio dice cos'è andato storto.

## Se cambi qualcosa nel programma

Dopo ogni modifica il codice **non** va in funzione da solo: devi fare **Distribuisci** → **Gestisci distribuzioni** → matita → *Versione: Nuova versione* → **Distribuisci**. L'indirizzo resta lo stesso, quindi non serve rimettere mano a `booking.js`.

## Se aggiungi una camera

In cima a `Codice.gs` c'è l'elenco dei calendari:

```js
var FEED = {
  king:   'https://ics.teamup.com/feed/.../0.ics',
  deluxe: 'https://ics.teamup.com/feed/.../0.ics'
};
```

Aggiungi una riga con il nome breve della camera nuova e il suo feed, poi ridistribuisci come sopra. Il nome breve dev'essere lo stesso che sta nella pagina HTML, in `data-room`.

## Se qualcosa non va

**Il registro dice "Teamup ha risposto 404"** — il link del feed è cambiato o è sbagliato. Riprendilo da Teamup e sostituiscilo in cima a `Codice.gs`.

**Il calendario sul sito resta tutto bianco, nessuna data barrata** — di solito è il passaggio 7 fatto con *Chi ha accesso* su "Solo io". Rifai la distribuzione scegliendo **Chiunque**.

**Hai modificato il programma e non cambia niente** — manca la nuova versione: vedi il paragrafo qui sopra.

**Le date cambiano su Teamup ma il sito ci mette un po'** — normale: il programma tiene in memoria la risposta per dieci minuti per non interrogare Teamup a ogni visita. Per cambiare quel tempo, in `Codice.gs` c'è `MINUTI_DI_CACHE`.

## Se un giorno Google smette di funzionare

Il sito non si rompe. Senza risposta dal programma, il widget mostra il calendario comunque, con un avviso che la disponibilità non è verificata, e la richiesta si può mandare lo stesso. È lo stesso comportamento che ha oggi.
