/* ============================================================
   booking.js — Ca' della Valletta
   Widget "richiesta disponibilità".

   Obiettivo unico: massimizzare le richieste inviate.
   - calendario sempre aperto, sul primo mese della stagione
   - prezzo subito visibile, date scrivibili anche a mano
   - nessuna domanda sul metodo di pagamento
   - ogni canale di contatto parte già compilato, zero copia-incolla

   Il widget non dichiara quali date siano libere e non consulta
   nessun calendario: sarebbe una promessa che il sito non può
   mantenere. Dice il prezzo e fa partire la richiesta; è Giacomo
   a confermare la disponibilità quando risponde.

   Tutte le stringhe visibili stanno in I18N: unica fonte per
   le cinque lingue del sito (it, en, fr, de, es).
   ============================================================ */
(function () {
'use strict';

/* ============================================================
   1. CONFIGURAZIONE
   ------------------------------------------------------------
   Il widget non dice quali date siano libere: mostra il
   calendario, calcola il prezzo e manda la richiesta. È Giacomo a
   confermare la disponibilità rispondendo.

   I prezzi stanno solo nel foglio Google qui sotto: una copia nel
   codice resterebbe indietro senza che nessuno se ne accorga. Se
   il foglio non risponde il widget non inventa cifre, mostra le
   date scelte e lascia comunque partire la richiesta.
   ============================================================ */
var CONFIG = {
    phone:      '393489617894',
    phonePretty:'+39 348 96 17 894',
    email:      'info@cadellavalletta.it',

    sheetCsv:   'https://docs.google.com/spreadsheets/d/e/2PACX-1vROmTNDLNHlbBVbuIa2H2QZMO5sLDCvX1gBe1WP_5dNXp7OOmblUiwVFZXprxgUgECRWVZSCL9AYzvo/pub?output=csv',

    /* Volutamente vuoti: niente viene registrato sul server.
       Chi apre la pagina, tocca il calendario o sceglie le date non
       lascia traccia da nessuna parte; le richieste arrivano solo
       dove arrivavano prima, su WhatsApp, in posta o al telefono.
       Il percorso resta leggibile nel browser, in window.CDV_FUNNEL. */
    requestEndpoint:      '',
    trackEndpoint:        '',

    cityTaxPerNight:  3,
    cityTaxMaxNights: 3,

    debug: false
};

/* ============================================================
   2. STRINGHE — cinque lingue, una sola fonte
   ============================================================ */
var I18N = {
    it: {
        tagline:     'Richiesta gratuita, nessun pagamento ora',
        manualTitle: 'Oppure scrivi le date',
        fmtLine:     'Formato GG/MM/AAAA',
        errInvalid:  'Data non valida',
        errPast:     'Data già passata',
        errSeason:   'Siamo aperti da {from} a {to}',
        errOrder:    'La partenza deve venire dopo l\'arrivo',
        pickDates:   'Scegli le date',
        checkIn:     'Arrivo',
        checkOut:    'Partenza',
        guests:      'Ospiti',
        guest1:      '1 ospite',
        guest2:      '2 ospiti',
        night:       'notte',
        nights:      'notti',
        total:       'Totale',
        cityTax:     'Tassa di soggiorno',
        showDetail:  'Dettaglio per notte',
        hideDetail:  'Nascondi dettaglio',
        ctaWhatsapp: 'Invia richiesta su WhatsApp',
        ctaEmail:    'Invia per email',
        ctaEmailShort: 'Email',
        ctaCall:     'Chiama',
        ctaNote:     'Gratis e senza impegno. Rispondiamo entro poche ore.',
        changeDates: 'Cambia date',
        emptyHint:   'Scegli le date per vedere il prezzo',
        priceAsk:    'Te lo confermiamo nella risposta',
        stickyPick:  'Scegli le date',
        stickySend:  'Invia richiesta',
        sending:     'Apro…',
        msgGreet:    'Ciao, vorrei prenotare la',
        msgAsk:      'Potete confermarmi se è disponibile? Grazie!',
        msgSubject:  'Richiesta prenotazione',
        noscript:    'Per prenotare scrivici su WhatsApp, via email o chiamaci.'
    },
    en: {
        tagline:     'Free request, no payment now',
        manualTitle: 'Or type your dates',
        fmtLine:     'Format DD/MM/YYYY',
        errInvalid:  'Not a valid date',
        errPast:     'That date has already passed',
        errSeason:   'We are open from {from} to {to}',
        errOrder:    'Check-out must be after check-in',
        pickDates:   'Choose your dates',
        checkIn:     'Check-in',
        checkOut:    'Check-out',
        guests:      'Guests',
        guest1:      '1 guest',
        guest2:      '2 guests',
        night:       'night',
        nights:      'nights',
        total:       'Total',
        cityTax:     'City tax',
        showDetail:  'Price per night',
        hideDetail:  'Hide details',
        ctaWhatsapp: 'Send request on WhatsApp',
        ctaEmail:    'Send by email',
        ctaEmailShort: 'Email',
        ctaCall:     'Call us',
        ctaNote:     'Free, no commitment. We reply within a few hours.',
        changeDates: 'Change dates',
        emptyHint:   'Choose your dates to see the price',
        priceAsk:    'We confirm it in our reply',
        stickyPick:  'Choose dates',
        stickySend:  'Send request',
        sending:     'Opening…',
        msgGreet:    'Hello, I would like to book the',
        msgAsk:      'Could you confirm whether it is available? Thank you!',
        msgSubject:  'Booking request',
        noscript:    'To book, message us on WhatsApp, send an email or call us.'
    },
    fr: {
        tagline:     'Demande gratuite, aucun paiement maintenant',
        manualTitle: 'Ou saisissez vos dates',
        fmtLine:     'Format JJ/MM/AAAA',
        errInvalid:  'Date non valide',
        errPast:     'Cette date est déjà passée',
        errSeason:   'Nous sommes ouverts de {from} à {to}',
        errOrder:    'Le départ doit suivre l\'arrivée',
        pickDates:   'Choisissez vos dates',
        checkIn:     'Arrivée',
        checkOut:    'Départ',
        guests:      'Personnes',
        guest1:      '1 personne',
        guest2:      '2 personnes',
        night:       'nuit',
        nights:      'nuits',
        total:       'Total',
        cityTax:     'Taxe de séjour',
        showDetail:  'Détail par nuit',
        hideDetail:  'Masquer le détail',
        ctaWhatsapp: 'Envoyer la demande sur WhatsApp',
        ctaEmail:    'Envoyer par email',
        ctaEmailShort: 'Email',
        ctaCall:     'Appeler',
        ctaNote:     'Gratuit et sans engagement. Nous répondons en quelques heures.',
        changeDates: 'Changer les dates',
        emptyHint:   'Choisissez vos dates pour voir le prix',
        priceAsk:    'Nous le confirmons dans notre réponse',
        stickyPick:  'Choisir les dates',
        stickySend:  'Envoyer la demande',
        sending:     'Ouverture…',
        msgGreet:    'Bonjour, je voudrais réserver la',
        msgAsk:      'Pouvez-vous me confirmer si elle est disponible ? Merci !',
        msgSubject:  'Demande de réservation',
        noscript:    'Pour réserver, écrivez-nous sur WhatsApp, par email ou appelez-nous.'
    },
    de: {
        tagline:     'Kostenlose Anfrage, jetzt keine Zahlung',
        manualTitle: 'Oder Daten eingeben',
        fmtLine:     'Format TT/MM/JJJJ',
        errInvalid:  'Kein gültiges Datum',
        errPast:     'Dieses Datum ist bereits vergangen',
        errSeason:   'Wir haben von {from} bis {to} geöffnet',
        errOrder:    'Die Abreise muss nach der Anreise liegen',
        pickDates:   'Wählen Sie Ihre Daten',
        checkIn:     'Anreise',
        checkOut:    'Abreise',
        guests:      'Gäste',
        guest1:      '1 Gast',
        guest2:      '2 Gäste',
        night:       'Nacht',
        nights:      'Nächte',
        total:       'Gesamt',
        cityTax:     'Kurtaxe',
        showDetail:  'Preis pro Nacht',
        hideDetail:  'Details ausblenden',
        ctaWhatsapp: 'Anfrage über WhatsApp senden',
        ctaEmail:    'Per E-Mail senden',
        ctaEmailShort: 'E-Mail',
        ctaCall:     'Anrufen',
        ctaNote:     'Kostenlos und unverbindlich. Wir antworten innerhalb weniger Stunden.',
        changeDates: 'Daten ändern',
        emptyHint:   'Wählen Sie Ihre Daten, um den Preis zu sehen',
        priceAsk:    'Wir bestätigen ihn in unserer Antwort',
        stickyPick:  'Daten wählen',
        stickySend:  'Anfrage senden',
        sending:     'Wird geöffnet…',
        msgGreet:    'Hallo, ich möchte gerne buchen:',
        msgAsk:      'Können Sie mir bestätigen, ob es frei ist? Vielen Dank!',
        msgSubject:  'Buchungsanfrage',
        noscript:    'Schreiben Sie uns für eine Buchung auf WhatsApp, per E-Mail oder rufen Sie an.'
    },
    es: {
        tagline:     'Solicitud gratuita, sin pago ahora',
        manualTitle: 'O escribe las fechas',
        fmtLine:     'Formato DD/MM/AAAA',
        errInvalid:  'Fecha no válida',
        errPast:     'Esa fecha ya ha pasado',
        errSeason:   'Abrimos de {from} a {to}',
        errOrder:    'La salida debe ser posterior a la entrada',
        pickDates:   'Elige tus fechas',
        checkIn:     'Entrada',
        checkOut:    'Salida',
        guests:      'Huéspedes',
        guest1:      '1 huésped',
        guest2:      '2 huéspedes',
        night:       'noche',
        nights:      'noches',
        total:       'Total',
        cityTax:     'Tasa turística',
        showDetail:  'Detalle por noche',
        hideDetail:  'Ocultar detalle',
        ctaWhatsapp: 'Enviar solicitud por WhatsApp',
        ctaEmail:    'Enviar por email',
        ctaEmailShort: 'Email',
        ctaCall:     'Llamar',
        ctaNote:     'Gratis y sin compromiso. Respondemos en pocas horas.',
        changeDates: 'Cambiar fechas',
        emptyHint:   'Elige tus fechas para ver el precio',
        priceAsk:    'Te lo confirmamos en nuestra respuesta',
        stickyPick:  'Elegir fechas',
        stickySend:  'Enviar solicitud',
        sending:     'Abriendo…',
        msgGreet:    'Hola, me gustaría reservar la',
        msgAsk:      '¿Podéis confirmarme si está disponible? ¡Gracias!',
        msgSubject:  'Solicitud de reserva',
        noscript:    'Para reservar escríbenos por WhatsApp, por email o llámanos.'
    }
};

var LOCALES = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };

/* Copia del listino pubblicato: se Google Sheets non risponde il
   preventivo esce lo stesso, marcato come indicativo.
   Tenere allineato al foglio. */
/* ============================================================
   3. STATO
   ============================================================ */
var S = {
    lang: 'it', locale: 'it-IT', t: I18N.it,
    room: 'king', roomName: 'Camera',
    pricing: [],
    guests: 2,
    fp: null,
    quote: null,
    detailOpen: false,
    box: null, root: null, sticky: null,
    inIn: null, inOut: null, manualTouched: false, applying: false
};

/* ============================================================
   4. UTILITÀ
   ============================================================ */
function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls)  n.className = cls;
    if (text != null) n.textContent = text;
    return n;
}
function midnight(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function key(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

/* Conta i giorni per calendario, non dividendo millisecondi.
   Evita l'errore di una notte nel weekend del cambio ora. */
function nightsBetween(a, b) {
    var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((ub - ua) / 86400000);
}
/* La stagione sono i mesi che compaiono nel foglio: aggiungendo
   là una riga si apre un mese, togliendola si chiude. */
function seasonMonths() {
    return S.pricing.map(function (r) { return r.mese; });
}
function isOffSeason(d) {
    var ms = seasonMonths();
    /* Foglio irraggiungibile: non si sa quando la struttura apre.
       Meglio lasciar scegliere che chiudere mesi a caso. */
    if (!ms.length) return false;
    return ms.indexOf(d.getMonth() + 1) === -1;
}

function money(n) {
    try {
        return new Intl.NumberFormat(S.locale, {
            style: 'currency', currency: 'EUR',
            minimumFractionDigits: 0, maximumFractionDigits: 0
        }).format(n);
    } catch (e) { return '€ ' + Math.round(n); }
}
function dateLong(d) {
    try {
        return new Intl.DateTimeFormat(S.locale, {
            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
        }).format(d);
    } catch (e) { return d.toLocaleDateString(); }
}
function dateShort(d) {
    try {
        return new Intl.DateTimeFormat(S.locale, { day: 'numeric', month: 'short' }).format(d);
    } catch (e) { return d.getDate() + '/' + (d.getMonth() + 1); }
}
function nightWord(n) { return n === 1 ? S.t.night : S.t.nights; }

/* ============================================================
   5. FUNNEL
   ------------------------------------------------------------
   Ogni evento va su dataLayer e gtag se presenti, sull'endpoint
   se configurato, e resta leggibile in window.CDV_FUNNEL.
   ============================================================ */
var FUNNEL = [];
window.CDV_FUNNEL = FUNNEL;

function track(name, params) {
    var p = params || {};
    var payload = {
        event: 'bw_' + name,
        room: S.room, lang: S.lang,
        page: location.pathname,
        ts: new Date().toISOString()
    };
    for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) payload[k] = p[k];

    FUNNEL.push(payload);
    try { (window.dataLayer = window.dataLayer || []).push(payload); } catch (e) {}
    try { if (typeof window.gtag === 'function') window.gtag('event', payload.event, payload); } catch (e) {}
    if (CONFIG.trackEndpoint) {
        try {
            /* kind dice al foglio su quale scheda scrivere, così i tre
               indirizzi possono essere lo stesso identico URL. */
            var body = JSON.stringify({ kind: 'track', data: payload });
            if (navigator.sendBeacon) navigator.sendBeacon(CONFIG.trackEndpoint, body);
            else fetch(CONFIG.trackEndpoint, { method: 'POST', mode: 'no-cors', body: body });
        } catch (e) {}
    }
    try { sessionStorage.setItem('cdv_last_step', payload.event); } catch (e) {}
    if (CONFIG.debug) console.log('[funnel]', payload.event, payload);
}

/* ============================================================
   6. DATI — listino e disponibilità
   ============================================================ */
function parseCSV(text) {
    var lines = text.replace(/\r/g, '').trim().split('\n');
    if (lines.length < 2) return [];
    var head = lines[0].split(',').map(function (h) { return h.trim(); });
    var out = [];
    for (var i = 1; i < lines.length; i++) {
        var cols = lines[i].split(',');
        if (cols.length !== head.length) continue;
        var o = {};
        for (var j = 0; j < head.length; j++) {
            var v = (cols[j] || '').trim();
            o[head[j]] = (v !== '' && !isNaN(v)) ? Number(v) : v;
        }
        out.push(o);
    }
    return out;
}

function loadPricing() {
    var sep = CONFIG.sheetCsv.indexOf('?') > -1 ? '&' : '?';
    return fetch(CONFIG.sheetCsv + sep + 't=' + Date.now())
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (txt) {
            var rows = parseCSV(txt).filter(function (r) { return r.mese; });
            if (!rows.length) throw new Error('listino vuoto');
            rows.sort(function (a, b) { return a.mese - b.mese; });
            S.pricing = rows;
        })
        .catch(function (e) {
            /* Nessuna cifra di ripiego: un prezzo vecchio scritto nel
               codice sarebbe peggio di nessun prezzo. Il widget resta
               in piedi e la richiesta parte lo stesso. */
            S.pricing = [];
            if (CONFIG.debug) console.warn('listino non raggiungibile:', e.message);
        });
}


/* ============================================================
   7. PREZZI
   ============================================================ */
function quoteFor(checkIn, checkOut, guests) {
    var nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) return null;

    var perNight = [];
    var room = 0;
    var cur = new Date(checkIn);

    for (var i = 0; i < nights; i++) {
        var rule = null;
        for (var j = 0; j < S.pricing.length; j++) {
            if (S.pricing[j].mese === cur.getMonth() + 1) { rule = S.pricing[j]; break; }
        }
        var p = null;
        if (rule) {
            p = (S.room === 'king') ? rule.prezzo_king : rule.prezzo_deluxe;
            var dow = cur.getDay();
            if ((dow === 5 || dow === 6) && rule.extra_weekend) p += rule.extra_weekend;
            if (guests === 1 && rule.sconto_singolo) p -= p * (rule.sconto_singolo / 100);
        }
        /* Mese senza listino, o foglio non raggiungibile: si tiene
           il soggiorno e si lascia perdere la cifra. Le date
           restano scelte e la richiesta parte lo stesso, che è
           l'unica cosa che conta davvero. */
        if (p === null) {
            return {
                checkIn: checkIn, checkOut: checkOut, nights: nights, guests: guests,
                room: null, cityTax: null, total: null, perNight: []
            };
        }
        room += p;
        perNight.push({ date: new Date(cur), price: p });
        cur = addDays(cur, 1);
    }

    /* Maggiorazione per soggiorno di una sola notte */
    if (nights === 1) {
        var r0 = null;
        for (var k = 0; k < S.pricing.length; k++) {
            if (S.pricing[k].mese === checkIn.getMonth() + 1) { r0 = S.pricing[k]; break; }
        }
        if (r0 && r0.maggiorazione_singola) {
            var extra = room * (r0.maggiorazione_singola / 100);
            room += extra;
            perNight[0].price += extra;
        }
    }

    room = Math.round(room);
    var taxNights = Math.min(nights, CONFIG.cityTaxMaxNights);
    var cityTax   = CONFIG.cityTaxPerNight * guests * taxNights;

    return {
        checkIn: checkIn, checkOut: checkOut, nights: nights, guests: guests,
        room: room, cityTax: cityTax, total: room + cityTax, perNight: perNight
    };
}

/* ============================================================
   8. MESSAGGI — brevi, umani, nella lingua del cliente
   ============================================================ */
function buildMessage(q) {
    var t = S.t;
    return [
        t.msgGreet + ' ' + S.roomName + '.',
        '',
        t.checkIn  + ': ' + dateLong(q.checkIn),
        t.checkOut + ': ' + dateLong(q.checkOut),
        q.nights + ' ' + nightWord(q.nights) + ' · ' + (q.guests === 1 ? t.guest1 : t.guest2),
        '',
        /* Senza listino la riga del totale sparisce: meglio una riga
           in meno che una cifra campata in aria. */
        q.total === null ? null : (t.total + ': ' + money(q.total)),
        q.total === null ? null : '',
        t.msgAsk
    ].filter(function (r) { return r !== null; }).join('\n');
}

function buildSubject(q) {
    return S.t.msgSubject + ' · ' + S.roomName + ' · ' +
           dateShort(q.checkIn) + ' – ' + dateShort(q.checkOut) + ' · ' +
           (q.guests === 1 ? S.t.guest1 : S.t.guest2);
}

/* Registra la richiesta lato server, se configurato. Non blocca
   mai l'apertura di WhatsApp o della posta. */
function recordRequest(channel, q) {
    if (!CONFIG.requestEndpoint) return;
    var body = JSON.stringify({
        kind: 'request',
        data: {
            channel: channel, room: S.room, roomName: S.roomName, lang: S.lang,
            checkIn: q.checkIn.toISOString().slice(0, 10),
            checkOut: q.checkOut.toISOString().slice(0, 10),
            nights: q.nights, guests: q.guests, total: q.total,
            message: buildMessage(q), subject: buildSubject(q), page: location.href
        }
    });
    try {
        if (navigator.sendBeacon) navigator.sendBeacon(CONFIG.requestEndpoint, body);
        else fetch(CONFIG.requestEndpoint, { method: 'POST', mode: 'no-cors', body: body, keepalive: true });
    } catch (e) {}
}

/* ============================================================
   9. CALENDARIO
   ============================================================ */
function firstBookableDate() {
    var d = midnight(new Date());
    for (var i = 0; i < 800; i++) {
        if (!isOffSeason(d)) return d;
        d = addDays(d, 1);
    }
    return midnight(new Date());
}

/* Il calendario non sa quali notti siano già prese: conferma
   Giacomo rispondendo. Qui si chiudono solo i mesi in cui la
   struttura non apre, dove un prezzo non esisterebbe. */
function disableRule(date) {
    return isOffSeason(midnight(date));
}

function buildCalendar(host) {
    var input = el('input', 'bw-fp-input');
    input.type = 'text';
    input.setAttribute('aria-label', S.t.pickDates);
    input.setAttribute('tabindex', '-1');
    host.appendChild(input);

    var wide = window.matchMedia('(min-width: 768px)').matches;
    var fpLocale = (S.lang === 'en') ? 'default'
                 : (window.flatpickr && flatpickr.l10ns && flatpickr.l10ns[S.lang]) ? S.lang : 'default';

    S.fp = flatpickr(input, {
        inline: true,
        mode: 'range',
        minDate: 'today',
        showMonths: wide ? 2 : 1,
        monthSelectorType: 'static',
        locale: fpLocale,
        disable: [disableRule],
        onDayCreate: function (sel, str, inst, dayElem) {
            var d = dayElem.dateObj;
            if (!d) return;
            if (isOffSeason(d)) dayElem.classList.add('bw-offseason');
        },
        onChange: onDatesChange
    });

    /* Si apre sul primo mese con date prenotabili */
    S.fp.jumpToDate(firstBookableDate(), true);

    host.addEventListener('click', function onFirst() {
        track('calendar_touch');
        host.removeEventListener('click', onFirst);
    }, { once: true });
}

/* Apre un solo giorno che la regola normale terrebbe chiuso.
   Serve per la partenza: l'ultima notte di stagione è il 31
   ottobre, quindi si esce la mattina del primo di chiusura, e
   quel giorno dev'essere scegliibile pur non essendo prenotabile. */
function allowExit(limit) {
    var limitKey = key(limit);
    S.fp.set('maxDate', limit);
    S.fp.set('disable', [function (date) {
        var d = midnight(date);
        if (key(d) === limitKey) return false;
        return disableRule(d);
    }]);
}

/* Dopo l'arrivo, chiude il calendario alla fine della stagione:
   un soggiorno non può scavalcare i mesi di chiusura. */
function capRangeAfter(start) {
    var limit = null;
    var d = addDays(start, 1);
    for (var i = 0; i < 400; i++) {
        if (isOffSeason(d)) { limit = d; break; }
        d = addDays(d, 1);
    }
    if (limit) {
        allowExit(limit);
    } else {
        S.fp.set('maxDate', null);
        S.fp.set('disable', [disableRule]);
    }
}
function uncapRange() {
    S.fp.set('maxDate', null);
    S.fp.set('disable', [disableRule]);
}

function onDatesChange(selected) {
    if (selected.length === 0) {
        uncapRange();
        S.quote = null;
        renderQuote();
        syncManualFields(true);
        return;
    }
    if (selected.length === 1) {
        capRangeAfter(midnight(selected[0]));
        S.quote = null;
        renderQuote();
        syncManualFields(true);
        track('checkin', { date: midnight(selected[0]).toISOString().slice(0, 10) });
        return;
    }

    var a = midnight(selected[0]);
    var b = midnight(selected[1]);

    /* Stesso giorno: estendo a una notte, sempre valida perché
       la notte di arrivo è libera per costruzione. */
    if (key(a) === key(b)) {
        b = addDays(a, 1);
        S.fp.setDate([a, b], false);
    }

    uncapRange();
    S.quote = quoteFor(a, b, S.guests);
    renderQuote();
    syncManualFields(true);

    track('dates', {
        checkIn: a.toISOString().slice(0, 10),
        checkOut: b.toISOString().slice(0, 10),
        nights: nightsBetween(a, b)
    });
    if (S.quote) track('quote', { value: S.quote.total, nights: S.quote.nights, guests: S.guests });
}

/* ============================================================
   9bis. SCRITTURA DIRETTA DELLE DATE
   ------------------------------------------------------------
   Chi conosce già le sue date non deve sfogliare mesi: scrive e
   il calendario lo segue. La scrittura propone, il calendario
   resta l'unica fonte di verità: niente viene applicato se non
   supera gli stessi controlli di una selezione col dito.
   ============================================================ */

function pad2(n) { return (n < 10 ? '0' : '') + n; }
function fmtField(d) { return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear(); }

/* Inserisce le barre mentre si digita.
   Chi scrive solo cifre: 1007 diventa 10/07.
   Chi scrive i separatori: 20-7- diventa 20/07/, perché un
   separatore chiude il numero che lo precede. */
function maskDate(v) {
    var raw = String(v);
    var endsWithSep = /\D$/.test(raw);

    /* Un separatore digitato chiude il numero che lo precede:
       "2-" vale 02. Dopo questa normalizzazione resta una sola
       sequenza di cifre, che si taglia sempre in 2 / 2 / 4. */
    var segs = raw.split(/\D+/);
    while (segs.length && segs[segs.length - 1] === '') segs.pop();

    var digits = '';
    for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        var closed = (i < segs.length - 1) || endsWithSep;
        if (i < 2 && closed && seg.length === 1) seg = '0' + seg;
        digits += seg;
    }
    digits = digits.slice(0, 8);

    var out;
    if (digits.length > 4)      out = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
    else if (digits.length > 2) out = digits.slice(0, 2) + '/' + digits.slice(2);
    else                        out = digits;

    /* Barra già pronta appena un segmento è completo */
    if (endsWithSep && (digits.length === 2 || digits.length === 4)) out += '/';
    return out;
}

function digitCount(v) { return String(v).replace(/\D/g, '').length; }

/* Accetta 10/7/27, 10-07-2027, 10.7.2027, 2027-07-10, 10072027.
   Senza anno (solo 10/07) sceglie la prossima volta che quella
   data arriva, così scrivere quattro cifre basta. */
function parseTypedDate(str) {
    var s = String(str || '').trim();
    if (!s) return null;

    var day = null, mon = null, year = null;
    var m = s.match(/^(\d{1,4})\s*[\/\-.\s]\s*(\d{1,2})(?:\s*[\/\-.\s]\s*(\d{1,4}))?$/);

    if (m) {
        if (m[1].length === 4 && m[3]) { year = +m[1]; mon = +m[2]; day = +m[3]; }
        else { day = +m[1]; mon = +m[2]; year = m[3] ? +m[3] : null; }
    } else {
        var g = s.replace(/\D/g, '');
        if (g.length === 8 || g.length === 6) {
            day = +g.slice(0, 2); mon = +g.slice(2, 4); year = +g.slice(4);
        } else if (g.length === 4) {
            day = +g.slice(0, 2); mon = +g.slice(2, 4); year = null;
        } else return null;
    }

    if (!day || !mon || mon < 1 || mon > 12 || day < 1 || day > 31) return null;
    if (year !== null && year < 100) year += 2000;

    if (year === null) {
        var today = midnight(new Date());
        year = today.getFullYear();
        if (key(new Date(year, mon - 1, day)) < key(today)) year++;
    }
    if (year < 1970 || year > 2100) return null;

    var d = new Date(year, mon - 1, day);
    d.setHours(0, 0, 0, 0);
    /* Scarta il 31 febbraio e simili */
    if (d.getDate() !== day || d.getMonth() !== mon - 1) return null;
    return d;
}

function seasonText() {
    var ms = seasonMonths().slice().sort(function (a, b) { return a - b; });
    if (!ms.length) return S.t.errSeason;
    function nameOf(m) {
        try { return new Intl.DateTimeFormat(S.locale, { month: 'long' }).format(new Date(2001, m - 1, 1)); }
        catch (e) { return String(m); }
    }
    return S.t.errSeason.replace('{from}', nameOf(ms[0])).replace('{to}', nameOf(ms[ms.length - 1]));
}

/* Perché un singolo giorno non va bene come arrivo */
function dayProblem(d) {
    if (key(d) < key(midnight(new Date()))) return S.t.errPast;
    if (isOffSeason(d)) return seasonText();
    return null;
}

/* Perché un soggiorno intero non va bene: ogni notte, dall'arrivo
   alla sera prima della partenza, dev'essere in stagione. */
function rangeProblem(a, b) {
    if (nightsBetween(a, b) < 1) return S.t.errOrder;
    var cur = new Date(a);
    while (key(cur) < key(b)) {
        if (isOffSeason(cur)) return seasonText();
        cur = addDays(cur, 1);
    }
    return null;
}

function manualHint() { return document.getElementById('bw-manual-hint'); }

function clearManualMarks() {
    var h = manualHint();
    /* La riga torna al promemoria del formato: resta sempre qualcosa
       da leggere sotto i campi, invece di un vuoto che si apre e chiude. */
    if (h) { h.textContent = S.t.fmtLine; h.className = 'bw-manual-hint'; }
    [S.inIn, S.inOut].forEach(function (i) {
        if (!i) return;
        i.classList.remove('is-bad');
        i.removeAttribute('aria-invalid');
    });
}

function manualFail(msg, field) {
    var h = manualHint();
    if (h) { h.textContent = msg; h.className = 'bw-manual-hint is-bad'; }
    if (field) { field.classList.add('is-bad'); field.setAttribute('aria-invalid', 'true'); }
    track('manual_error', { reason: msg });
}

/* Scrive in forma piena le date già leggibili. Vale anche quando il
   periodo ha un problema: chi legge l'avviso vede comunque per intero
   quello che ha scritto, anno compreso. */
function normalizeTyped(a, b, ignoreFocus) {
    var act = ignoreFocus ? null : document.activeElement;
    if (a && S.inIn  !== act) S.inIn.value  = fmtField(a);
    if (b && S.inOut !== act) S.inOut.value = fmtField(b);
}

/* force = l'utente ha finito di scrivere (uscita dal campo o Invio):
   solo allora segnalo un testo incompleto come errore. */
function applyTyped(force) {
    if (!S.inIn || !S.inOut || !S.fp) return;

    var rawA = S.inIn.value.trim(), rawB = S.inOut.value.trim();
    var a = parseTypedDate(rawA), b = parseTypedDate(rawB);
    clearManualMarks();

    if (rawA && !a) { if (force) { normalizeTyped(a, b, true); manualFail(S.t.errInvalid, S.inIn);  } return; }
    if (rawB && !b) { if (force) { normalizeTyped(a, b, true); manualFail(S.t.errInvalid, S.inOut); } return; }

    if (!a) {
        if (force) {
            /* Campi svuotati del tutto: azzero anche il calendario.
               Altrimenti rimetto quello che il calendario già sa,
               così i due non restano mai in disaccordo. */
            if (!rawA && !rawB) { S.applying = true; S.fp.clear(); uncapRange(); S.applying = false; }
            else syncManualFields(true);
        }
        return;
    }

    var badDay   = dayProblem(a);
    var badRange = (!badDay && b) ? rangeProblem(a, b) : null;
    var problem  = badDay || badRange;

    /* S.applying tiene fermi i campi mentre muovo il calendario:
       senza, il testo appena scritto e il messaggio d'errore
       verrebbero sovrascritti dalla sincronizzazione. */
    S.applying = true;
    if (problem) {
        S.fp.clear();
        uncapRange();
    } else {
        /* Il vincolo di massimo va tolto prima di proporre un
           periodo nuovo, o flatpickr lo rifiuta in silenzio. Se la
           partenza cade sul primo giorno di chiusura va aperta a
           mano, altrimenti sparirebbe senza dire niente. */
        if (b && isOffSeason(b)) allowExit(b);
        else uncapRange();
        S.fp.setDate(b ? [a, b] : [a], true);
    }
    S.fp.jumpToDate(a, true);
    S.applying = false;

    if (problem) {
        normalizeTyped(a, b, force);
        manualFail(problem, badDay ? S.inIn : S.inOut);
        return;
    }

    syncManualFields();

    /* Scrittura conclusa: il testo passa alla forma piena, anno
       compreso, anche se il campo è ancora a fuoco. */
    if (force) normalizeTyped(a, b, true);

    if (b) track('manual_applied', { nights: nightsBetween(a, b) });
}

/* Dal calendario ai campi. Non tocca il campo che si sta usando,
   così la normalizzazione non dà fastidio mentre si scrive. */
function syncManualFields(fromCalendar) {
    if (S.applying) return;
    if (!S.inIn || !S.inOut || !S.fp) return;
    var sel = S.fp.selectedDates;

    /* Quando a comandare è il calendario, i campi lo seguono sempre.
       Il campo a fuoco si risparmia solo durante la scrittura, per non
       spostare il cursore sotto le dita di chi sta ancora digitando. */
    var act = fromCalendar ? null : document.activeElement;
    if (S.inIn  !== act) S.inIn.value  = sel[0] ? fmtField(midnight(sel[0])) : '';
    if (S.inOut !== act) S.inOut.value = sel[1] ? fmtField(midnight(sel[1])) : '';
    if (sel.length) clearManualMarks();
}

function buildManualEntry(root) {
    var t = S.t;

    var wrap = el('div', 'bw-manual');
    var title = el('span', 'bw-manual-title', t.manualTitle);
    title.id = 'bw-manual-title';
    wrap.appendChild(title);

    var row = el('div', 'bw-manual-row');

    function field(which, labelText, hintOrder) {
        var box = el('div', 'bw-field');
        var id  = 'bw-date-' + which;

        var lab = el('label', 'bw-field-label', labelText);
        lab.htmlFor = id;

        var inp = document.createElement('input');
        inp.type        = 'text';
        inp.id          = id;
        inp.className   = 'bw-field-input';
        inp.maxLength   = 10;
        inp.setAttribute('inputmode',    'numeric');
        inp.setAttribute('autocomplete', 'off');
        inp.setAttribute('autocorrect',  'off');
        inp.setAttribute('autocapitalize', 'off');
        inp.setAttribute('spellcheck',   'false');
        inp.setAttribute('enterkeyhint', hintOrder);
        inp.setAttribute('aria-describedby', 'bw-manual-hint');

        box.appendChild(lab);
        box.appendChild(inp);
        row.appendChild(box);
        return inp;
    }

    S.inIn  = field('in',  t.checkIn,  'next');
    S.inOut = field('out', t.checkOut, 'done');
    wrap.appendChild(row);

    var hint = el('p', 'bw-manual-hint');
    hint.id = 'bw-manual-hint';
    hint.setAttribute('role', 'status');
    hint.textContent = t.fmtLine;
    wrap.appendChild(hint);

    [S.inIn, S.inOut].forEach(function (inp, idx) {
        var isFirst = (idx === 0);

        inp.addEventListener('input', function () {
            var atEnd = (inp.selectionStart === inp.value.length);
            var masked = maskDate(inp.value);
            if (masked !== inp.value && atEnd) {
                inp.value = masked;
                try { inp.setSelectionRange(masked.length, masked.length); } catch (e) {}
            }
            inp.classList.remove('is-bad');
            inp.removeAttribute('aria-invalid');

            /* Otto cifre = giorno, mese e anno per intero: applico
               subito e passo al campo dopo, senza far premere nulla. */
            if (digitCount(inp.value) === 8) {
                applyTyped(false);
                if (isFirst && atEnd && !S.inOut.value) S.inOut.focus();
            }
        });

        inp.addEventListener('blur',  function () { applyTyped(true); });
        inp.addEventListener('focus', function () {
            if (!S.manualTouched) { S.manualTouched = true; track('manual_focus'); }
        });

        inp.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            applyTyped(true);
            if (isFirst && !S.inOut.value) S.inOut.focus(); else inp.blur();
        });

        /* Incollare "10/07/2027 - 14/07/2027" riempie entrambi */
        inp.addEventListener('paste', function (e) {
            var cb = e.clipboardData || window.clipboardData;
            if (!cb) return;
            var txt = cb.getData('text') || '';
            var found = txt.match(/\d{1,4}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{2,4}/g);
            if (!found || found.length < 2) return;
            e.preventDefault();
            var d1 = parseTypedDate(found[0]), d2 = parseTypedDate(found[1]);
            if (d1) S.inIn.value  = fmtField(d1);
            if (d2) S.inOut.value = fmtField(d2);
            applyTyped(true);
        });
    });

    root.appendChild(wrap);
}

/* ============================================================
   10. INTERFACCIA
   ============================================================ */
function buildShell() {
    var t = S.t, root = S.root;
    root.innerHTML = '';

    /* Riga rassicurazione in alto */
    var tagline = el('p', 'bw-tagline');
    tagline.appendChild(el('i', 'fas fa-circle-check'));
    tagline.appendChild(document.createTextNode(' ' + t.tagline));
    root.appendChild(tagline);

    /* Calendario */
    var calWrap = el('div', 'bw-calendar');
    calWrap.setAttribute('role', 'group');
    calWrap.setAttribute('aria-label', t.pickDates);
    root.appendChild(calWrap);
    buildCalendar(calWrap);

    /* Scrittura diretta delle date, per chi le sa già */
    buildManualEntry(root);

    /* Ospiti */
    var guestsRow = el('div', 'bw-guests');
    var gLabel = el('span', 'bw-guests-label', t.guests);
    gLabel.id = 'bw-guests-label';
    guestsRow.appendChild(gLabel);

    var group = el('div', 'bw-seg');
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-labelledby', 'bw-guests-label');
    [1, 2].forEach(function (n) {
        var b = el('button', 'bw-seg-btn', n === 1 ? t.guest1 : t.guest2);
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(n === S.guests));
        if (n === S.guests) b.classList.add('is-on');
        b.addEventListener('click', function () { setGuests(n); });
        group.appendChild(b);
    });
    guestsRow.appendChild(group);
    root.appendChild(guestsRow);

    /* Preventivo */
    var quote = el('div', 'bw-quote');
    quote.id = 'bw-quote';
    quote.setAttribute('aria-live', 'polite');
    root.appendChild(quote);

    /* Azioni */
    var actions = el('div', 'bw-actions');
    actions.id = 'bw-actions';
    root.appendChild(actions);

    renderQuote();
}

function setGuests(n) {
    if (S.guests === n) return;
    S.guests = n;
    var btns = S.root.querySelectorAll('.bw-seg-btn');
    for (var i = 0; i < btns.length; i++) {
        var on = (i === n - 1);
        btns[i].classList.toggle('is-on', on);
        btns[i].setAttribute('aria-checked', String(on));
    }
    if (S.quote) {
        S.quote = quoteFor(S.quote.checkIn, S.quote.checkOut, n);
        renderQuote();
    }
    track('guests', { guests: n });
}

function renderQuote() {
    var box = document.getElementById('bw-quote');
    if (!box) return;
    var t = S.t, q = S.quote;
    box.innerHTML = '';

    if (!q) {
        /* Nessun doppione: il riquadro sparisce e resta solo
           l'invito a scegliere le date, nell'area azioni. */
        box.className = 'bw-quote is-empty';
        renderActions();
        renderSticky();
        return;
    }
    box.className = 'bw-quote';

    /* Date scelte */
    var head = el('div', 'bw-stay');
    var legs = el('div', 'bw-stay-legs');
    [[t.checkIn, q.checkIn], [t.checkOut, q.checkOut]].forEach(function (p) {
        var leg = el('div', 'bw-leg');
        leg.appendChild(el('span', 'bw-leg-label', p[0]));
        leg.appendChild(el('strong', 'bw-leg-date', dateLong(p[1])));
        legs.appendChild(leg);
    });
    head.appendChild(legs);

    var change = el('button', 'bw-change', t.changeDates);
    change.type = 'button';
    change.addEventListener('click', function () {
        S.fp.clear();
        uncapRange();
        S.quote = null;
        renderQuote();
        S.fp.jumpToDate(firstBookableDate(), true);
        track('change_dates');
    });
    head.appendChild(change);
    box.appendChild(head);

    /* Totale */
    var totalRow = el('div', 'bw-total');
    var left = el('div', 'bw-total-left');
    left.appendChild(el('span', 'bw-total-label', t.total));
    left.appendChild(el('span', 'bw-total-meta',
        q.nights + ' ' + nightWord(q.nights) + ' · ' + (q.guests === 1 ? t.guest1 : t.guest2)));
    totalRow.appendChild(left);
    totalRow.appendChild(q.total === null
        ? el('span', 'bw-total-ask', t.priceAsk)
        : el('span', 'bw-total-value', money(q.total)));
    box.appendChild(totalRow);

    /* Senza listino non c'è niente da dettagliare: restano le date
       e i pulsanti, che bastano a far partire la richiesta. */
    if (q.total === null) {
        renderActions();
        renderSticky();
        return;
    }

    /* Dettaglio apribile */
    var toggle = el('button', 'bw-detail-toggle', S.detailOpen ? t.hideDetail : t.showDetail);
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', String(S.detailOpen));
    toggle.setAttribute('aria-controls', 'bw-detail');
    box.appendChild(toggle);

    var detail = el('div', 'bw-detail');
    detail.id = 'bw-detail';
    if (!S.detailOpen) detail.hidden = true;
    q.perNight.forEach(function (n) {
        var row = el('div', 'bw-night');
        row.appendChild(el('span', null, dateShort(n.date)));
        row.appendChild(el('span', null, money(n.price)));
        detail.appendChild(row);
    });
    var taxRow = el('div', 'bw-night bw-night-tax');
    taxRow.appendChild(el('span', null, t.cityTax));
    taxRow.appendChild(el('span', null, money(q.cityTax)));
    detail.appendChild(taxRow);
    box.appendChild(detail);

    toggle.addEventListener('click', function () {
        S.detailOpen = !S.detailOpen;
        detail.hidden = !S.detailOpen;
        toggle.textContent = S.detailOpen ? t.hideDetail : t.showDetail;
        toggle.setAttribute('aria-expanded', String(S.detailOpen));
        if (S.detailOpen) track('detail_open');
    });

    renderActions();
    renderSticky();
}

function waHref(q) {
    return 'https://wa.me/' + CONFIG.phone + '?text=' + encodeURIComponent(buildMessage(q));
}
function mailHref(q) {
    return 'mailto:' + CONFIG.email +
           '?subject=' + encodeURIComponent(buildSubject(q)) +
           '&body='    + encodeURIComponent(buildMessage(q));
}

function renderActions() {
    var box = document.getElementById('bw-actions');
    if (!box) return;
    var t = S.t, q = S.quote;
    box.innerHTML = '';

    if (!q) {
        var hint = el('button', 'bw-cta bw-cta-ghost', t.emptyHint);
        hint.type = 'button';
        hint.addEventListener('click', focusCalendar);
        box.appendChild(hint);
        return;
    }

    /* Canali reali: elementi <a>, non window.open. Funzionano
       anche nei browser interni di Instagram e Facebook. */
    var wa = el('a', 'bw-cta bw-cta-primary');
    wa.href = waHref(q);
    wa.rel = 'noopener';
    wa.appendChild(el('i', 'fab fa-whatsapp'));
    wa.appendChild(el('span', 'bw-cta-text', t.ctaWhatsapp));
    wa.addEventListener('click', function () {
        recordRequest('whatsapp', q);
        track('submit', { channel: 'whatsapp', value: q.total, nights: q.nights });
    });
    box.appendChild(wa);

    var note = el('p', 'bw-cta-note', t.ctaNote);
    box.appendChild(note);

    var row = el('div', 'bw-cta-row');

    var mail = el('a', 'bw-cta bw-cta-second');
    mail.href = mailHref(q);
    mail.setAttribute('aria-label', t.ctaEmail);
    mail.appendChild(el('i', 'fas fa-envelope'));
    mail.appendChild(el('span', 'bw-cta-text', t.ctaEmailShort));
    mail.addEventListener('click', function () {
        recordRequest('email', q);
        track('submit', { channel: 'email', value: q.total, nights: q.nights });
    });
    row.appendChild(mail);

    var call = el('a', 'bw-cta bw-cta-second');
    call.href = 'tel:+' + CONFIG.phone;
    call.appendChild(el('i', 'fas fa-phone'));
    call.appendChild(el('span', 'bw-cta-text', t.ctaCall));
    call.addEventListener('click', function () {
        recordRequest('phone', q);
        track('submit', { channel: 'phone', value: q.total, nights: q.nights });
    });
    row.appendChild(call);

    box.appendChild(row);
}

function focusCalendar() {
    var cal = S.root.querySelector('.bw-calendar');
    if (!cal) return;
    cal.scrollIntoView({ behavior: 'smooth', block: 'center' });
    cal.classList.add('is-pulsing');
    setTimeout(function () { cal.classList.remove('is-pulsing'); }, 1400);
}

/* ============================================================
   11. BARRA FISSA MOBILE — il pulsante sempre sotto il pollice
   ============================================================ */
function buildSticky() {
    var bar = el('div', 'bw-sticky');
    bar.id = 'bw-sticky';
    bar.hidden = true;
    document.body.appendChild(bar);
    S.sticky = bar;
    renderSticky();

    if (!('IntersectionObserver' in window)) return;

    /* Visibile da quando il widget entra in pagina, nascosta
       quando i pulsanti veri sono già sullo schermo. */
    var inBox = false, inActions = false;
    function update() {
        bar.hidden = !(inBox && !inActions);
        document.body.classList.toggle('bw-has-sticky', !bar.hidden);
    }
    new IntersectionObserver(function (e) {
        inBox = e[0].isIntersecting || e[0].boundingClientRect.top < 0;
        update();
        if (e[0].isIntersecting) track('view');
    }, { threshold: 0 }).observe(S.box);

    var actions = document.getElementById('bw-actions');
    if (actions) {
        new IntersectionObserver(function (e) {
            inActions = e[0].isIntersecting;
            update();
        }, { threshold: 0.6 }).observe(actions);
    }
}

function renderSticky() {
    var bar = S.sticky;
    if (!bar) return;
    var t = S.t, q = S.quote;
    bar.innerHTML = '';

    if (!q) {
        var hint = el('button', 'bw-sticky-cta', t.stickyPick);
        hint.type = 'button';
        hint.addEventListener('click', focusCalendar);
        bar.appendChild(el('span', 'bw-sticky-info', t.tagline));
        bar.appendChild(hint);
        return;
    }

    /* Senza prezzo restano solo le notti. La frase per esteso sta
       nel riquadro sopra: qui verrebbe tagliata a metà, e un
       messaggio troncato sembra un guasto. */
    var info = el('span', 'bw-sticky-info');
    var nights = q.nights + ' ' + nightWord(q.nights);
    if (q.total === null) {
        info.appendChild(el('strong', null, nights));
    } else {
        info.appendChild(el('strong', null, money(q.total)));
        info.appendChild(el('span', null, nights));
    }
    bar.appendChild(info);

    var wa = el('a', 'bw-sticky-cta');
    wa.href = waHref(q);
    wa.rel = 'noopener';
    wa.appendChild(el('i', 'fab fa-whatsapp'));
    wa.appendChild(document.createTextNode(' ' + t.stickySend));
    wa.addEventListener('click', function () {
        recordRequest('whatsapp', q);
        track('submit', { channel: 'whatsapp', from: 'sticky', value: q.total, nights: q.nights });
    });
    bar.appendChild(wa);
}

/* ============================================================
   12. AVVIO
   ============================================================ */
function boot() {
    var box = document.getElementById('preventivo-box');
    if (!box) return;
    S.box = box;

    var lang = (document.documentElement.lang || 'it').slice(0, 2).toLowerCase();
    S.lang   = I18N[lang] ? lang : 'it';
    S.t      = I18N[S.lang];
    S.locale = LOCALES[S.lang];

    S.room     = box.getAttribute('data-room') || 'king';
    S.roomName = box.getAttribute('data-room-name') || 'Camera';

    /* Gli endpoint si possono impostare anche da HTML, senza
       toccare questo file. */
    [['data-request-endpoint',      'requestEndpoint'],
     ['data-track-endpoint',        'trackEndpoint']].forEach(function (p) {
        var v = box.getAttribute(p[0]);
        if (v) CONFIG[p[1]] = v;
    });
    if (box.hasAttribute('data-debug')) CONFIG.debug = true;

    window.CURRENT_ROOM = S.room;
    window.ROOM_NAME    = S.roomName;

    var root = box.querySelector('.bw-root');
    if (!root) { root = el('div', 'bw-root'); box.appendChild(root); }
    S.root = root;

    /* Senza il calendario restano i contatti, che è quello che
       conta davvero: la richiesta deve poter partire comunque. */
    if (typeof window.flatpickr !== 'function') {
        root.innerHTML = '';
        root.appendChild(el('p', 'bw-noscript', S.t.noscript));
        return;
    }

    /* Il listino viene prima perché dice quali mesi sono in
       stagione, e quindi su quale mese aprire il calendario. */
    loadPricing().then(function () {
        buildShell();
        buildSticky();
    }).catch(function (e) {
        if (CONFIG.debug) console.error(e);
    });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
