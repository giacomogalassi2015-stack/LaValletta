/* ============================================================
   Ca' della Valletta — lettore dei calendari
   ------------------------------------------------------------
   Teamup e Booking.com non permettono al browser di leggere i
   loro feed .ics direttamente: manca l'intestazione che glielo
   consentirebbe, e i ponti pubblici gratuiti sono fuori uso.
   Questo script li legge al posto del browser e gli passa solo
   l'elenco dei giorni occupati.

   Una camera può avere più calendari: li unisce e restituisce
   un elenco solo.

   Non riceve e non salva nulla di chi visita il sito. Risponde
   soltanto a domande del tipo "quali date sono prese nella
   camera king?".

   Istruzioni per pubblicarlo: vedi ISTRUZIONI.md.
   ============================================================ */


/* ------------------------------------------------------------
   DA ESEGUIRE UNA VOLTA SOLA, qui dentro nell'editor di Google.

   Scrivi i link qui sotto, scegli "configuraFeed" nel menù in
   alto e premi Esegui. Restano salvati nel progetto Google, che
   è tuo e privato.

   NON ricopiarli nel file che sta nella cartella del sito: il
   repository su GitHub è pubblico, e un link scritto lì sarebbe
   leggibile da chiunque. Qui invece non esce da Google.
   ------------------------------------------------------------ */
function configuraFeed() {
  var feed = {
    king: [
      'https://ics.teamup.com/feed/ksb6u6inopb4yrqt7s/0.ics'
      // , 'INCOLLA QUI IL LINK BOOKING.COM DELLA KING'
    ],
    deluxe: [
      'https://ics.teamup.com/feed/ksp83j9i4iq83deosz/0.ics'
      // , 'INCOLLA QUI IL LINK BOOKING.COM DELLA DELUXE'
    ]
  };

  PropertiesService.getScriptProperties().setProperty('FEED', JSON.stringify(feed));
  CacheService.getScriptCache().removeAll(Object.keys(feed).map(function (c) { return 'busy_' + c; }));

  Object.keys(feed).forEach(function (c) {
    Logger.log(c + ': ' + feed[c].length + ' calendari salvati');
  });
}


/* Se configuraFeed non è mai stato eseguito si usano questi, che
   sono già scritti in chiaro nelle pagine del sito e quindi non
   aggiungono niente di riservato. */
var FEED_PREDEFINITI = {
  king:   ['https://ics.teamup.com/feed/ksb6u6inopb4yrqt7s/0.ics'],
  deluxe: ['https://ics.teamup.com/feed/ksp83j9i4iq83deosz/0.ics']
};

/* Per quanti minuti riusare la risposta già calcolata. Tiene il
   widget veloce e non tempesta i calendari di richieste. */
var MINUTI_DI_CACHE = 10;

/* Rete di sicurezza. Un evento più lungo di così non è una
   prenotazione né una chiusura di stagione: è un promemoria, o
   un'etichetta, messa sul calendario da qualcuno che non pensava
   la leggesse anche il sito.

   Senza questo limite basta un evento sbagliato — per dire, uno
   che arriva al 2100 — perché il widget mostri tutto occupato e
   il sito smetta di ricevere richieste senza che nessuno se ne
   accorga. Gli eventi scartati finiscono nell'avviso, così si
   vedono invece di sparire in silenzio. */
var MASSIMO_NOTTI_PER_EVENTO = 185;


function feedDellaCamera(camera) {
  var salvati = PropertiesService.getScriptProperties().getProperty('FEED');
  var mappa = FEED_PREDEFINITI;
  if (salvati) {
    try { mappa = JSON.parse(salvati); } catch (e) { /* malformato: si usano i predefiniti */ }
  }
  var v = mappa[camera];
  if (!v) return null;
  return (typeof v === 'string') ? [v] : v;
}


function doGet(e) {
  var camera = (e && e.parameter && e.parameter.room) || '';
  var feed   = feedDellaCamera(camera);

  if (!feed || !feed.length) {
    return rispondi({ error: 'camera sconosciuta: ' + camera, busy: [] });
  }

  var cache = CacheService.getScriptCache();
  var inCache = cache.get('busy_' + camera);
  if (inCache) return rispondi(JSON.parse(inCache));

  var periodi = [];
  var problemi = [];

  for (var i = 0; i < feed.length; i++) {
    try {
      var ics = UrlFetchApp.fetch(feed[i], { muteHttpExceptions: true, followRedirects: true });
      if (ics.getResponseCode() !== 200) {
        throw new Error('ha risposto ' + ics.getResponseCode());
      }
      periodi = periodi.concat(occupatiDaIcs(ics.getContentText()));
    } catch (err) {
      problemi.push('calendario ' + (i + 1) + ': ' + err);
    }
  }

  /* Se nessun calendario ha risposto è meglio dire che non si sa,
     che inventare date libere. Se ne ha risposto almeno uno si usa
     quello: meglio sapere qualcosa che niente. */
  if (problemi.length === feed.length) {
    return rispondi({ error: problemi.join(' | '), busy: [] });
  }

  var setaccio = scartaEventiAbnormi(periodi);
  setaccio.scartati.forEach(function (p) {
    problemi.push('ignorato un evento di ' + notti(p) + ' notti, dal ' + p.from
                  + ' al ' + p.to + ': troppo lungo per essere una prenotazione');
  });

  var risposta = { busy: unisci(setaccio.tenuti) };
  if (problemi.length) risposta.warning = problemi.join(' | ');

  cache.put('busy_' + camera, JSON.stringify(risposta), MINUTI_DI_CACHE * 60);
  return rispondi(risposta);
}


/* ------------------------------------------------------------
   Da testo iCal a elenco di periodi occupati.
   from e to sono due notti comprese: il giorno di to è ancora
   occupato, quello dopo è libero.
   ------------------------------------------------------------ */
function occupatiDaIcs(testo) {
  var righe = srotola(testo);
  var fuori = [];
  var dentro = false, ev = null;

  for (var i = 0; i < righe.length; i++) {
    var riga = righe[i];

    if (riga.indexOf('BEGIN:VEVENT') === 0) { dentro = true; ev = {}; continue; }

    if (riga.indexOf('END:VEVENT') === 0) {
      if (dentro && ev && ev.inizio) {
        var periodo = periodoDiEvento(ev);
        if (periodo) fuori.push(periodo);
      }
      dentro = false; ev = null;
      continue;
    }

    if (!dentro) continue;

    var duePunti = riga.indexOf(':');
    if (duePunti < 0) continue;
    var nome   = riga.slice(0, duePunti);
    var valore = riga.slice(duePunti + 1).trim();
    var chiave = nome.split(';')[0].toUpperCase();

    if (chiave === 'DTSTART') { ev.inizio = valore; }
    else if (chiave === 'DTEND') { ev.fine = valore; }
    else if (chiave === 'STATUS') { ev.stato = valore.toUpperCase(); }
    else if (chiave === 'TRANSP') { ev.trasparente = (valore.toUpperCase() === 'TRANSPARENT'); }
  }

  return fuori;
}


function periodoDiEvento(ev) {
  /* Un evento annullato, o segnato come "non occupa", lascia la
     camera libera. */
  if (ev.stato === 'CANCELLED') return null;
  if (ev.trasparente) return null;

  var inizio = aData(ev.inizio);
  if (!inizio) return null;

  var fine;
  if (!ev.fine) {
    /* Senza DTEND l'evento dura un giorno solo. */
    fine = inizio;
  } else {
    var f = aData(ev.fine);
    if (!f) return null;
    /* Nel formato iCal la fine è esclusiva: chi parte il 14
       libera la camera per chi arriva il 14. Lo stesso vale per
       un orario di fine a mezzanotte. */
    if (tuttoIlGiorno(ev.fine) || mezzanotte(ev.fine)) fine = giorniDopo(f, -1);
    else fine = f;
  }

  if (fine < inizio) return null;
  return { from: comeTesto(inizio), to: comeTesto(fine) };
}


/* Separa i periodi credibili da quelli troppo lunghi per essere
   veri. Restituisce gli uni e gli altri: chi chiama decide se
   segnalarli. */
function scartaEventiAbnormi(periodi) {
  var tenuti = [], scartati = [];
  for (var i = 0; i < periodi.length; i++) {
    var p = periodi[i];
    if (notti(p) > MASSIMO_NOTTI_PER_EVENTO) scartati.push(p);
    else tenuti.push(p);
  }
  return { tenuti: tenuti, scartati: scartati };
}

function notti(p) {
  var a = aDataTesto(p.from), b = aDataTesto(p.to);
  return Math.round((b - a) / 86400000) + 1;
}


/* Due calendari sulla stessa camera si sovrappongono spesso.
   Qui i periodi si ordinano e quelli attaccati o sovrapposti
   diventano uno solo. */
function unisci(periodi) {
  if (!periodi.length) return [];

  var ordinati = periodi.slice().sort(function (a, b) {
    return a.from < b.from ? -1 : (a.from > b.from ? 1 : 0);
  });

  var fuori = [ordinati[0]];
  for (var i = 1; i < ordinati.length; i++) {
    var p = ordinati[i];
    var ultimo = fuori[fuori.length - 1];
    /* Attaccati: il nuovo comincia il giorno dopo la fine del
       precedente, o anche prima. */
    var giornoDopo = comeTesto(giorniDopo(aDataTesto(ultimo.to), 1));
    if (p.from <= giornoDopo) {
      if (p.to > ultimo.to) ultimo.to = p.to;
    } else {
      fuori.push(p);
    }
  }
  return fuori;
}


/* ------------------------------------------------------------
   Utilità
   ------------------------------------------------------------ */

/* Nel formato iCal una riga lunga va a capo e prosegue con uno
   spazio o una tabulazione: qui si ricuciono. */
function srotola(testo) {
  var grezze = String(testo).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  var fuori = [];
  for (var i = 0; i < grezze.length; i++) {
    var r = grezze[i];
    if (r && (r.charAt(0) === ' ' || r.charAt(0) === '\t') && fuori.length) {
      fuori[fuori.length - 1] += r.slice(1);
    } else {
      fuori.push(r);
    }
  }
  return fuori;
}

function tuttoIlGiorno(valore) { return /^\d{8}$/.test(valore); }

function mezzanotte(valore) {
  var m = valore.match(/^\d{8}T(\d{2})(\d{2})(\d{2})/);
  return !!m && m[1] === '00' && m[2] === '00' && m[3] === '00';
}

/* Conta solo il giorno di calendario: l'ora non serve, e usare
   un orario farebbe scivolare la data avanti o indietro quando
   cambia il fuso. */
function aData(valore) {
  var m = String(valore).match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function aDataTesto(testo) {
  var p = String(testo).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function giorniDopo(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function comeTesto(d) {
  var mm = d.getMonth() + 1, gg = d.getDate();
  return d.getFullYear() + '-' + (mm < 10 ? '0' : '') + mm + '-' + (gg < 10 ? '0' : '') + gg;
}

function rispondi(oggetto) {
  return ContentService
    .createTextOutput(JSON.stringify(oggetto))
    .setMimeType(ContentService.MimeType.JSON);
}


/* ------------------------------------------------------------
   Prova rapida: in alto scegli questa funzione e premi Esegui.
   Nel registro devono comparire dei periodi con delle date.
   ------------------------------------------------------------ */
function prova() {
  CacheService.getScriptCache().removeAll(['busy_king', 'busy_deluxe']);

  ['king', 'deluxe'].forEach(function (camera) {
    var feed = feedDellaCamera(camera) || [];
    var r = JSON.parse(doGet({ parameter: { room: camera } }).getContent());

    Logger.log(camera + ': ' + feed.length + ' calendari, '
               + (r.busy || []).length + ' periodi occupati'
               + (r.error ? '   ERRORE: ' + r.error : '')
               + (r.warning ? '   ATTENZIONE: ' + r.warning : ''));

    (r.busy || []).slice(0, 8).forEach(function (b) {
      Logger.log('   dal ' + b.from + ' al ' + b.to);
    });
  });
}
