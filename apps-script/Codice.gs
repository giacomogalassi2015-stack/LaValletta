/* ============================================================
   Ca' della Valletta — lettore del calendario Teamup
   ------------------------------------------------------------
   Teamup non permette al browser di leggere il feed .ics
   direttamente: manca l'intestazione che glielo consentirebbe,
   e i proxy pubblici gratuiti sono tutti fuori uso. Questo
   script legge il feed al posto del browser e gli passa solo
   l'elenco dei giorni occupati.

   Non riceve e non salva nulla di chi visita il sito.
   Risponde soltanto a domande del tipo "quali date sono prese
   nella camera king?".

   Istruzioni per pubblicarlo: vedi ISTRUZIONI.md.
   ============================================================ */

/* I feed delle due camere. L'elenco sta qui e non nell'indirizzo
   della richiesta: così lo script risponde solo per questi due
   calendari e non può essere usato da altri per leggere feed
   qualsiasi. */
var FEED = {
  king:   'https://ics.teamup.com/feed/ksb6u6inopb4yrqt7s/0.ics',
  deluxe: 'https://ics.teamup.com/feed/ksp83j9i4iq83deosz/0.ics'
};

/* Per quanti minuti riusare la risposta già calcolata. Tiene il
   widget veloce e non tempesta Teamup di richieste. */
var MINUTI_DI_CACHE = 10;


function doGet(e) {
  var camera = (e && e.parameter && e.parameter.room) || '';
  var feed   = FEED[camera];

  if (!feed) {
    return rispondi({ error: 'camera sconosciuta', busy: [] });
  }

  var cache = CacheService.getScriptCache();
  var inCache = cache.get('busy_' + camera);
  if (inCache) return rispondi(JSON.parse(inCache));

  var risposta;
  try {
    var ics = UrlFetchApp.fetch(feed, {
      muteHttpExceptions: true,
      followRedirects: true
    });
    if (ics.getResponseCode() !== 200) {
      throw new Error('Teamup ha risposto ' + ics.getResponseCode());
    }
    risposta = { busy: occupatiDaIcs(ics.getContentText()) };
  } catch (err) {
    /* Meglio dire che non si sa, che inventare date libere. */
    return rispondi({ error: String(err), busy: [] });
  }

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

    if (chiave === 'DTSTART') { ev.inizio = valore; ev.inizioTuttoIlGiorno = /VALUE=DATE(;|$)/i.test(nome); }
    else if (chiave === 'DTEND') { ev.fine = valore; }
    else if (chiave === 'STATUS') { ev.stato = valore.toUpperCase(); }
    else if (chiave === 'TRANSP') { ev.trasparente = (valore.toUpperCase() === 'TRANSPARENT'); }
  }

  fuori.sort(function (a, b) { return a.from < b.from ? -1 : (a.from > b.from ? 1 : 0); });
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
  ['king', 'deluxe'].forEach(function (camera) {
    var r = JSON.parse(doGet({ parameter: { room: camera } }).getContent());
    Logger.log(camera + ': ' + (r.busy || []).length + ' periodi occupati'
               + (r.error ? '  ERRORE: ' + r.error : ''));
    (r.busy || []).slice(0, 5).forEach(function (b) {
      Logger.log('   dal ' + b.from + ' al ' + b.to);
    });
  });
}
