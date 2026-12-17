# Vecchi indirizzi che ricevono ancora visite

GitHub Pages non sa fare redirect da server: il file `_redirects` che trovi
in cartella è di Netlify e qui **non viene letto da nessuno**. L'unico modo
di recuperare un vecchio indirizzo è mettere al suo posto una paginetta che
rimbalza subito sulla destinazione giusta.

Google legge un `refresh` a 0 secondi come un trasloco permanente: l'indirizzo
vecchio smette di essere una pagina a sé e passa il suo peso a quella nuova.

## Come se ne aggiunge uno

Un file solo copre due indirizzi: GitHub Pages serve `index-de.html` sia da
`/index-de.html` sia da `/index-de`.

Copia questo contenuto in un file nuovo e sostituisci le quattro volte in cui
compare l'indirizzo di arrivo:

```html
<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Ca' della Valletta</title>
<link rel="canonical" href="DESTINAZIONE">
<meta http-equiv="refresh" content="0; url=DESTINAZIONE">
<script>location.replace("DESTINAZIONE");</script>
</head><body><a href="DESTINAZIONE">Ca' della Valletta</a></body></html>
```

Due regole, tutt'e due importanti:

- **niente `<meta name="robots" content="noindex">`.** Messo insieme al
  canonical è un segnale contraddittorio, e Google può finire per applicare il
  noindex alla pagina di arrivo: quattro di queste paginette puntano alla home.
- **niente voce nella `sitemap.xml`.** Nella sitemap vanno solo le 40 pagine
  vere. Una paginetta di rimbalzo lì dentro chiede a Google di indicizzare
  proprio quello che stiamo togliendo.

## Quelle che ci sono oggi

| File | Dove manda |
|---|---|
| `index-en.html` | `/` |
| `EN/index-en.html` | `/` |
| `EN/index.html` | `/` |
| `home/index.html` | `/` |
| `index-de.html` | `/DE/index-de` |
| `index-fr.html` | `/FR/index-fr` |
| `index-es.html` | `/ES/index-es` |
| `ITA/index.html` | `/ITA/index-ita` |
| `la-tua-vacanza/index.html` | `/ITA/index-ita` |
| `camera-deluxe.html` | `/ITA/camera-deluxe-ita` |
| `camera-king.html` | `/ITA/camera-king-ita` |
| `galleria.html` | `/ITA/galleria-ita` |
| `privacy.html` | `/ITA/privacy-ita` |
| `cookie-policy.html` | `/ITA/cookie-policy-ita` |
| `le-camere-2/index.html` | `/ITA/index-ita` |
| `contatti/index.html` | `/ITA/index-ita` |
| `area-marina-protetta/index.html` | `/ITA/faq-ita` |
| `trekking-nel-parco-delle-cinque-terre/index.html` | `/ITA/faq-ita` |
| `room/king-bedroom/index.html` | `/camera-king-en` |
| `room/king-deluxe/index.html` | `/camera-deluxe-en` |

Quando ne aggiungi una, aggiungi anche la riga qui sopra: fra un anno è
l'unico posto dove sta scritto perché quei file esistono.
