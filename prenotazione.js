/* Pagina di ritorno dal pagamento. L'indirizzo del motore e' lo stesso di booking.js. */
(function () {
    var MOTORE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin
    : /^(www\.)?cadellavalletta\.it$/.test(location.hostname) ? 'https://valletta-prenotazioni.giacomogalassi2015.workers.dev' : '';
    var T = {
        it: ['Un momento, sto confermando…', 'Controllo un\'ultima volta che le date siano libere.', 'Prenotazione confermata', 'La prenotazione è già valida.', 'Date non più disponibili', 'Mentre pagavi, la camera è stata prenotata da un altro ospite. Non ti è stato addebitato nulla. Scrivimi e cerchiamo altre date.', 'Pagamento ricevuto, conferma in arrivo', 'La carta non è ancora stata addebitata. Lascia aperta questa pagina: si aggiorna appena finisce il controllo delle date. Se la chiudi, ti scrivo io.', 'Prenotazione non trovata', 'Se hai pagato, scrivimi su WhatsApp e controllo subito.', 'Camera', 'Arrivo', 'Partenza', 'Ospiti', 'Pagato', 'Saldo all\'arrivo', 'Tassa di soggiorno sul posto', '/ITA/index-ita', 'it-IT', 'Camera King', 'Camera Deluxe'],
        en: ['One moment, confirming…', 'I am checking one last time that the dates are free.', 'Booking confirmed', 'Your booking is already valid.', 'Dates no longer available', 'While you were paying, another guest booked the room. You have not been charged. Write to me and we will look for other dates.', 'Payment received, confirmation on its way', 'Your card has not been charged yet. Keep this page open: it updates as soon as the dates are checked. If you close it, I will write to you.', 'Booking not found', 'If you have paid, message me on WhatsApp and I will check right away.', 'Room', 'Check-in', 'Check-out', 'Guests', 'Paid', 'Balance on arrival', 'City tax, paid on site', '/', 'en-GB', 'King Room', 'Deluxe Room'],
        fr: ['Un instant, je confirme…', 'Je vérifie une dernière fois que les dates sont libres.', 'Réservation confirmée', 'Votre réservation est déjà valable.', 'Dates plus disponibles', 'Pendant votre paiement, un autre client a réservé la chambre. Vous n\'avez pas été débité. Écrivez-moi et nous chercherons d\'autres dates.', 'Paiement reçu, confirmation en cours', 'Votre carte n\'a pas encore été débitée. Laissez cette page ouverte : elle se met à jour dès que les dates sont vérifiées. Si vous la fermez, je vous écrirai.', 'Réservation introuvable', 'Si vous avez payé, écrivez-moi sur WhatsApp et je vérifie tout de suite.', 'Chambre', 'Arrivée', 'Départ', 'Personnes', 'Payé', 'Solde à l\'arrivée', 'Taxe de séjour sur place', '/FR/index-fr', 'fr-FR', 'Chambre King', 'Chambre Deluxe'],
        de: ['Einen Moment, ich bestätige…', 'Ich prüfe ein letztes Mal, ob die Daten frei sind.', 'Buchung bestätigt', 'Ihre Buchung ist bereits gültig.', 'Daten nicht mehr verfügbar', 'Während Ihrer Zahlung hat ein anderer Gast das Zimmer gebucht. Ihre Karte wurde nicht belastet. Schreiben Sie mir, dann suchen wir andere Daten.', 'Zahlung erhalten, Bestätigung folgt', 'Ihre Karte wurde noch nicht belastet. Lassen Sie diese Seite geöffnet: Sie wird aktualisiert, sobald die Daten geprüft sind. Wenn Sie sie schließen, schreibe ich Ihnen.', 'Buchung nicht gefunden', 'Falls Sie bezahlt haben, schreiben Sie mir auf WhatsApp, ich prüfe es sofort.', 'Zimmer', 'Anreise', 'Abreise', 'Gäste', 'Bezahlt', 'Restbetrag bei Anreise', 'Kurtaxe vor Ort', '/DE/index-de', 'de-DE', 'King-Zimmer', 'Deluxe-Zimmer'],
        es: ['Un momento, estoy confirmando…', 'Compruebo por última vez que las fechas estén libres.', 'Reserva confirmada', 'Tu reserva ya es válida.', 'Fechas ya no disponibles', 'Mientras pagabas, otro huésped reservó la habitación. No se te ha cobrado nada. Escríbeme y buscamos otras fechas.', 'Pago recibido, confirmación en camino', 'Todavía no se ha cobrado en tu tarjeta. Deja esta página abierta: se actualiza al terminar de comprobar las fechas. Si la cierras, te escribo yo.', 'Reserva no encontrada', 'Si has pagado, escríbeme por WhatsApp y lo compruebo enseguida.', 'Habitación', 'Entrada', 'Salida', 'Huéspedes', 'Pagado', 'Resto a la llegada', 'Tasa turística en el alojamiento', '/ES/index-es', 'es-ES', 'Habitación King', 'Habitación Deluxe']
    };
    /* Condividi, salva, e cosa fare se l'email non arriva. */
    var N = {
        it: ['Condividi conferma', 'Inoltra per email', 'Salva o stampa', 'La prenotazione è confermata. Ti scrivo personalmente il prima possibile, e comunque prima dell\'arrivo, a {e}.', 'Conserva questa conferma. Se non ricevi la mia email entro 72 ore, ', 'contattami', ': potrebbe esserci un errore nei dati di contatto o un filtro spam.', 'Scrivimi su WhatsApp'],
        en: ['Share confirmation', 'Forward by email', 'Save or print', 'Your booking is confirmed. I will write to you personally as soon as possible, and in any case before your arrival, at {e}.', 'Please keep this confirmation. If you have not received my email within 72 hours, ', 'contact me', ': there may be a mistake in the contact details, or a spam filter may have stopped it.', 'Message me on WhatsApp'],
        fr: ['Partager la confirmation', 'Transférer par email', 'Enregistrer ou imprimer', 'Votre réservation est confirmée. Je vous écrirai personnellement dès que possible, et dans tous les cas avant votre arrivée, à {e}.', 'Conservez cette confirmation. Si vous ne recevez pas mon email dans les 72 heures, ', 'contactez-moi', ' : il peut y avoir une erreur dans vos coordonnées ou un filtre anti-spam.', 'Écrivez-moi sur WhatsApp'],
        de: ['Bestätigung teilen', 'Per E-Mail weiterleiten', 'Speichern oder drucken', 'Ihre Buchung ist bestätigt. Ich schreibe Ihnen so bald wie möglich, in jedem Fall vor Ihrer Anreise, persönlich an {e}.', 'Bitte bewahren Sie diese Bestätigung auf. Wenn Sie meine E-Mail nicht innerhalb von 72 Stunden erhalten, ', 'kontaktieren Sie mich', ': Möglicherweise sind die Kontaktdaten fehlerhaft oder ein Spam-Filter hat sie abgefangen.', 'Schreiben Sie mir auf WhatsApp'],
        es: ['Compartir confirmación', 'Reenviar por email', 'Guardar o imprimir', 'Tu reserva está confirmada. Te escribiré personalmente lo antes posible, y en todo caso antes de tu llegada, a {e}.', 'Guarda esta confirmación. Si no recibes mi email en 72 horas, ', 'contáctame', ': puede haber un error en los datos de contacto o un filtro de spam.', 'Escríbeme por WhatsApp']
    };
    var TE = { it: ['Termini e condizioni', '/ITA/termini-ita'], en: ['Terms and conditions', '/termini-en'], fr: ['Conditions générales', '/FR/termini-fr'], de: ['Geschäftsbedingungen', '/DE/termini-de'], es: ['Términos y condiciones', '/ES/termini-es'] };
    /* Date perse con due camere: ne basta una presa. */
    var DUE = {
        it: 'Mentre pagavi, una delle due camere è stata prenotata da un altro ospite. Non ti è stato addebitato nulla. Scrivimi e cerchiamo altre date.',
        en: 'While you were paying, another guest booked one of the two rooms. You have not been charged. Write to me and we will look for other dates.',
        fr: 'Pendant votre paiement, un autre client a réservé l\'une des deux chambres. Vous n\'avez pas été débité. Écrivez-moi et nous chercherons d\'autres dates.',
        de: 'Während Ihrer Zahlung hat ein anderer Gast eines der beiden Zimmer gebucht. Ihre Karte wurde nicht belastet. Schreiben Sie mir, dann suchen wir andere Daten.',
        es: 'Mientras pagabas, otro huésped reservó una de las dos habitaciones. No se te ha cobrado nada. Escríbeme y buscamos otras fechas.'
    };
    /* Il motore non risponde: non si sa ancora com'e' andata, quindi non si promette niente. */
    var LENTO = {
        it: ['La conferma sta tardando', 'Se hai completato il pagamento non rifarlo: continuo a controllare e la pagina si aggiorna da sola. Se preferisci, scrivimi su WhatsApp e verifico subito.'],
        en: ['The confirmation is taking longer', 'If you completed the payment, please do not pay again: I keep checking and this page updates by itself. If you prefer, message me on WhatsApp and I will check right away.'],
        fr: ['La confirmation prend plus de temps', 'Si vous avez effectué le paiement, ne le refaites pas : je continue à vérifier et la page se met à jour toute seule. Si vous préférez, écrivez-moi sur WhatsApp et je vérifie tout de suite.'],
        de: ['Die Bestätigung dauert etwas länger', 'Wenn Sie bereits bezahlt haben, zahlen Sie bitte nicht noch einmal: Ich prüfe weiter, und die Seite aktualisiert sich von selbst. Schreiben Sie mir gern auf WhatsApp, dann prüfe ich es sofort.'],
        es: ['La confirmación está tardando', 'Si has completado el pago, no lo repitas: sigo comprobando y la página se actualiza sola. Si lo prefieres, escríbeme por WhatsApp y lo compruebo enseguida.']
    };
    var WA = 'https://wa.me/393489617894', righe = [];
    var g = function (i) { return document.getElementById(i); };
    var s = new URLSearchParams(location.search).get('s') || '', giri = 0, inizio = Date.now();
    var nav = (navigator.language || 'en').slice(0, 2), t = T[nav] || T.en;
    try { sessionStorage.removeItem('cdv_prenotazione'); } catch (e) {}
    function di(i) { g('t').textContent = t[i]; g('d').textContent = t[i + 1]; g('h').href = t[17]; g('wa').textContent = n()[7]; }
    function n() { return N[Object.keys(T).filter(function (l) { return T[l] === t; })[0]] || N.en; }
    function lento() {
        if (Date.now() - inizio < 8000) return false;
        var x = LENTO[Object.keys(T).filter(function (l) { return T[l] === t; })[0]] || LENTO.en;
        di(0); g('t').textContent = x[0]; g('d').textContent = x[1];
        return false;
    }
    /* Solo a prenotazione confermata: negli altri casi resta WhatsApp. */
    function confermata(p) {
        var te = TE[p.lingua] || TE.en, f = n();
        g('cond2').textContent = (p.condizione || '') + ' ';
        var l = document.createElement('a'); l.href = te[1]; l.textContent = te[0] + '.'; g('cond2').appendChild(l); g('cond2').hidden = false;
        var testo = [t[2] + ' · Ca\' della Valletta', ''].concat(righe, '', p.condizione || '', te[0] + ': https://cadellavalletta.it' + te[1], '', 'Via Della Valletta 13, 19017 Riomaggiore (SP)', '+39 348 96 17 894 · info@cadellavalletta.it').join('\n');
        if (p.email) g('d').textContent = f[3].replace('{e}', p.email);
        g('wa').hidden = true; g('azioni').hidden = false; g('nota').hidden = false;
        g('salva').textContent = f[2];
        g('salva').onclick = function () { window.print(); };
        /* Telefono e tablet: la tendina di condivisione del sistema. Sul computer, l'email. */
        if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
            g('cond').textContent = f[0];
            g('cond').onclick = function (e) { e.preventDefault(); navigator.share({ title: t[2], text: testo }).catch(function () {}); };
        } else {
            g('cond').textContent = f[1];
            g('cond').href = 'mailto:?subject=' + encodeURIComponent(t[2] + ' · Ca\' della Valletta') + '&body=' + encodeURIComponent(testo.replace(/\n/g, '\r\n'));
        }
        g('nota').textContent = f[4];
        var a = document.createElement('a'); a.href = WA; a.textContent = f[5];
        g('nota').appendChild(a); g('nota').appendChild(document.createTextNode(f[6]));
    }
    function mostra(p) {
        t = T[p.lingua] || T.en; document.documentElement.lang = p.lingua;
        var e = function (n) { return new Intl.NumberFormat(t[18], { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n); };
        var d = function (x) { return new Intl.DateTimeFormat(t[18], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(x + 'T00:00:00Z')); };
        if (p.stato === 'pagata') {
            di(2); g('r').hidden = false; g('r').textContent = ''; righe = [];
            [[10, p.camera === 'due' ? t[19] + ' + ' + t[20] : p.camera === 'king' ? t[19] : t[20]], [11, d(p.arrivo)], [12, d(p.partenza)], [13, p.ospiti], [14, e(p.da_pagare)],
             [15, p.prezzo - p.da_pagare ? e(p.prezzo - p.da_pagare) : null], [16, p.tassa ? e(p.tassa) : null]].forEach(function (x) {
                if (x[1] === null) return;
                var a = document.createElement('dt'), b = document.createElement('dd');
                a.textContent = t[x[0]]; b.textContent = x[1]; g('r').appendChild(a); g('r').appendChild(b); righe.push(t[x[0]] + ': ' + x[1]);
            });
            confermata(p);
            return true;
        }
        if (p.stato === 'conflitto') { di(4); if (p.camera === 'due') g('d').textContent = DUE[p.lingua] || DUE.en; return true; }
        if (p.stato === 'attesa' || p.stato === 'verifica') { di(giri > 7 ? 6 : 0); return false; }
        di(8); return true;
    }
    function chiedi() {
        giri++;
        fetch(MOTORE + '/api/esito?s=' + encodeURIComponent(s), window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {}).then(function (r) { if (r.status === 404) { di(8); return true; } return r.json().then(function (j) { return r.ok ? mostra(j) : lento(); }); })
            .catch(lento)
            .then(function (fine) { if (!fine && giri < 200) setTimeout(chiedi, giri < 10 ? 2000 : giri < 60 ? 10000 : 60000); });
    }
    di(0);
    if (!s || !MOTORE) di(8); else chiedi();
})();
