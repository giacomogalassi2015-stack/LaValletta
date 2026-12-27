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

   Prezzi, promozioni, festività e regole di calcolo stanno tutti
   nel foglio Google qui sotto, che è l'unica fonte: niente di
   tutto questo è scritto nel codice, così si cambia da lì senza
   ripubblicare il sito. Se il foglio non risponde si usa l'ultima
   copia buona vista da quel browser; se non c'è nemmeno quella, il
   widget non inventa cifre e lascia comunque partire la richiesta.
   ============================================================ */
var CONFIG = {
    phone:      '393489617894',
    phonePretty:'+39 348 96 17 894',
    email:      'info@cadellavalletta.it',

    /* La caparra scritta nei Termini, punto 3.2. Se cambia là, va
       cambiata anche qui: è la cifra che si legge accanto al pulsante. */
    caparraPerc: 40,

    /* Le schede del listino. I numeri sono l'identificativo della
       scheda dentro il foglio: restano gli stessi anche se la
       scheda viene rinominata o spostata.
       Si legge con export?format=csv perché è l'unico indirizzo di
       Google che i browser possono leggere da un altro sito; gviz,
       l'altra strada possibile, non manda l'intestazione che serve. */
    sheetId:   '1wofzwEbKuvOG8T-o-ObywKQAWGnieR_RybeCmq4Zzs0',
    sheetTabs: {
        tariffe:       1453779250,
        promozioni:     376589316,
        festivita:     2086427023,
        impostazioni:    62946017,
        disponibilita: 1383489322,
        piani:          371461768
    },

    /* Volutamente vuoti: niente viene registrato sul server.
       Chi apre la pagina, tocca il calendario o sceglie le date non
       lascia traccia da nessuna parte; le richieste arrivano solo
       dove arrivavano prima, su WhatsApp, in posta o al telefono.
       Il percorso resta leggibile nel browser, in window.CDV_FUNNEL. */
    requestEndpoint:      '',
    trackEndpoint:        '',

    debug: false
};

/* Il motore di prenotazione con pagamento. Si accende e si spegne dal foglio,
   scheda impostazioni, riga pagamento_online. Spento, o se non risponde, il
   sito si comporta come sempre, con la richiesta su WhatsApp. */
var MOTORE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin
    : /^(www\.)?cadellavalletta\.it$/.test(location.hostname) ? 'https://valletta-prenotazioni.giacomogalassi2015.workers.dev' : '';

/* Usati solo quando la casella corrispondente nel foglio è vuota.
   Non sono prezzi: sono il significato di "weekend" e il minimo di
   notti, cioè le uniche cose che, mancando, cambierebbero i conti
   in silenzio invece di dare errore. */
var SE_VUOTO = {
    nottiWeekend:     [5, 6],   /* venerdì e sabato */
    minNottiDefault:  1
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
        errSeason:   'Siamo aperti dal {from} al {to}',
        errMin:      'Soggiorno minimo {n} {nights}',
        errSingleDays: '{days}: minimo {n} {nights}',
        errMinDate:  'Il {date} richiede minimo {n} {nights}',
        errBusyDay:   'Questa notte è già prenotata',
        errBusy:      'In queste date la camera è già prenotata',
        errClosedDay: 'Questa notte siamo chiusi',
        errClosed:    'In queste date siamo chiusi',
        legBusy:      'Già prenotato',
        legClosed:    'Chiuso',
        nowPickOut:   'Ora scegli la partenza',
        changeIn:     'Cambia arrivo',
        otherSameDates: 'stesse date',
        otherBusy:      'non disponibile in queste date',
        errOrder:    'La partenza deve venire dopo l\'arrivo',
        pickDates:   'Scegli le date',
        pickMonth:   'Scegli il mese',
        fatto:       'Fatto',
        annulla:     'Annulla',
        vediPrezzi:  'Vedi i prezzi',
        clearAll:    'Svuota',
        checkIn:     'Arrivo',
        checkOut:    'Partenza',
        guests:      'Ospiti',
        guest1:      '1 ospite',
        guest2:      '2 ospiti',
        guestN:      '{n} ospiti',
        grTitolo:    'Le due camere insieme, per {n} ospiti',
        grUna:       'In queste date è libera solo la {room}, per 2 persone. Scrivici lo stesso: vediamo insieme come sistemare anche gli altri.',
        grZero:      'In queste date non ci sono camere libere. Prova a cambiare date.',
        msgDue:      'Ciao, vorrei prenotare tutte e due le camere.',
        msgDueAsk:   'Potete confermarmi se sono disponibili? Grazie!',
        msgUna:      'Ciao, siamo in {n} e vorremmo dormire a Riomaggiore. Sul sito vedo libera solo la {room}. Potete aiutarci a trovare una soluzione? Grazie!',
        night:       'notte',
        nights:      'notti',
        total:       'Totale',
        cityTax:     'Tassa di soggiorno',
        taxLoco:     'si paga sul posto',
        prezzo:      'Prezzo camera',
        prezzoDue:   'Prezzo delle due camere',
        showDetail:  'Dettaglio per notte',
        hideDetail:  'Nascondi dettaglio',
        ctaWhatsapp: 'Invia richiesta su WhatsApp',
        ctaEmail:    'Invia per email',
        ctaCall:     'Chiama',
        ctaRisposta: 'Di solito rispondiamo subito',
        ctaNote:     'Il messaggio è già scritto: puoi modificarlo prima di inviarlo.',
        ctaVedi:     'Vedi la camera',
        cambiaDate:  'Cambia date',
        pattoPaga:   'Nessun pagamento ora, e il prezzo che vedi non cambia',
        pattoCaparra: 'Per confermare la prenotazione: caparra del {n}%, saldo all\'arrivo',
        pattoIntero:  'Per confermare la prenotazione: pagamento dell\'intero importo',
        pattoCancella: 'Cancellazione gratuita fino a {n} giorni prima dell\'arrivo',
        youSave:     'Risparmi {amount}',
        fullPrice:   'Prezzo pieno',
        emptyHint:   'Scegli le date per vedere il prezzo',
        priceAsk:    'Te lo confermiamo nella risposta',
        stickySend:  'Invia richiesta',
        sending:     'Apro…',
        msgGreet:    'Ciao, vorrei prenotare la',
        msgAsk:      'Potete confermarmi se è disponibile? Grazie!',
        msgOffer:    'Offerta',
        planGroup:   'Scegli la tariffa',
        msgPlan:     'Tariffa scelta',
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
        errMin:      'Minimum stay {n} {nights}',
        errSingleDays: '{days}: minimum {n} {nights}',
        errMinDate:  '{date} requires a minimum of {n} {nights}',
        errBusyDay:   'This night is already booked',
        errBusy:      'The room is already booked on these dates',
        errClosedDay: 'We are closed this night',
        errClosed:    'We are closed on these dates',
        legBusy:      'Already booked',
        legClosed:    'Closed',
        nowPickOut:   'Now pick your check-out',
        changeIn:     'Change check-in',
        otherSameDates: 'same dates',
        otherBusy:      'not available on these dates',
        errOrder:    'Check-out must be after check-in',
        pickDates:   'Choose your dates',
        pickMonth:   'Choose month',
        fatto:       'Done',
        annulla:     'Cancel',
        vediPrezzi:  'See prices',
        clearAll:    'Clear',
        checkIn:     'Check-in',
        checkOut:    'Check-out',
        guests:      'Guests',
        guest1:      '1 guest',
        guest2:      '2 guests',
        guestN:      '{n} guests',
        grTitolo:    'Both rooms together, for {n} guests',
        grUna:       'Only the {room} is free on these dates, and it sleeps 2. Write to us anyway: we\'ll see together what we can do for the others.',
        grZero:      'There are no free rooms on these dates. Try changing your dates.',
        msgDue:      'Hello, I would like to book both rooms.',
        msgDueAsk:   'Could you confirm they are available? Thank you!',
        msgUna:      'Hello, there are {n} of us and we would like to stay in Riomaggiore. Your website shows only the {room} free. Could you help us find a solution? Thank you!',
        night:       'night',
        nights:      'nights',
        total:       'Total',
        cityTax:     'City tax',
        taxLoco:     'paid on site',
        prezzo:      'Room price',
        prezzoDue:   'Price for both rooms',
        showDetail:  'Price per night',
        hideDetail:  'Hide details',
        ctaWhatsapp: 'Send request on WhatsApp',
        ctaEmail:    'Send by email',
        ctaCall:     'Call us',
        ctaRisposta: 'We usually reply right away',
        ctaNote:     'The message is already written: you can edit it before sending.',
        ctaVedi:     'View the room',
        cambiaDate:  'Change dates',
        pattoPaga:   'No payment now, and the price you see stays the same',
        pattoCaparra: 'To confirm the booking: {n}% deposit, balance on arrival',
        pattoIntero:  'To confirm the booking: full payment',
        pattoCancella: 'Free cancellation up to {n} days before arrival',
        youSave:     'You save {amount}',
        fullPrice:   'Full price',
        emptyHint:   'Choose your dates to see the price',
        priceAsk:    'We confirm it in our reply',
        stickySend:  'Send request',
        sending:     'Opening…',
        msgGreet:    'Hello, I would like to book the',
        msgAsk:      'Could you confirm whether it is available? Thank you!',
        msgOffer:    'Offer',
        planGroup:   'Choose your rate',
        msgPlan:     'Chosen rate',
        msgSubject:  'Booking request',
        noscript:    'To book, message us on WhatsApp, send an email or call us.'
    },
    fr: {
        tagline:     'Demande gratuite, aucun paiement maintenant',
        manualTitle: 'Ou saisissez vos dates',
        fmtLine:     'Format JJ/MM/AAAA',
        errInvalid:  'Date non valide',
        errPast:     'Cette date est déjà passée',
        errSeason:   'Nous sommes ouverts du {from} au {to}',
        errMin:      'Séjour minimum {n} {nights}',
        errSingleDays: '{days} : minimum {n} {nights}',
        errMinDate:  'Le {date} exige un minimum de {n} {nights}',
        errBusyDay:   'Cette nuit est déjà réservée',
        errBusy:      'La chambre est déjà réservée à ces dates',
        errClosedDay: 'Nous sommes fermés cette nuit-là',
        errClosed:    'Nous sommes fermés à ces dates',
        legBusy:      'Déjà réservé',
        legClosed:    'Fermé',
        nowPickOut:   'Choisissez maintenant le départ',
        changeIn:     'Changer l\'arrivée',
        otherSameDates: 'mêmes dates',
        otherBusy:      'non disponible à ces dates',
        errOrder:    'Le départ doit suivre l\'arrivée',
        pickDates:   'Choisissez vos dates',
        pickMonth:   'Choisir le mois',
        fatto:       'Valider',
        annulla:     'Annuler',
        vediPrezzi:  'Voir les prix',
        clearAll:    'Effacer',
        checkIn:     'Arrivée',
        checkOut:    'Départ',
        guests:      'Personnes',
        guest1:      '1 personne',
        guest2:      '2 personnes',
        guestN:      '{n} personnes',
        grTitolo:    'Les deux chambres ensemble, pour {n} personnes',
        grUna:       'À ces dates, une seule chambre est libre : {room}, pour 2 personnes. Écrivez-nous quand même : nous verrons ensemble comment loger les autres.',
        grZero:      'Aucune chambre n\'est libre à ces dates. Essayez d\'autres dates.',
        msgDue:      'Bonjour, je souhaite réserver les deux chambres.',
        msgDueAsk:   'Pouvez-vous me confirmer leur disponibilité ? Merci !',
        msgUna:      'Bonjour, nous sommes {n} et nous aimerions dormir à Riomaggiore. Sur votre site, une seule chambre est libre : {room}. Pouvez-vous nous aider à trouver une solution ? Merci !',
        night:       'nuit',
        nights:      'nuits',
        total:       'Total',
        cityTax:     'Taxe de séjour',
        taxLoco:     'à régler sur place',
        prezzo:      'Prix de la chambre',
        prezzoDue:   'Prix des deux chambres',
        showDetail:  'Détail par nuit',
        hideDetail:  'Masquer le détail',
        ctaWhatsapp: 'Envoyer la demande sur WhatsApp',
        ctaEmail:    'Envoyer par email',
        ctaCall:     'Appeler',
        ctaRisposta: 'Nous répondons généralement tout de suite',
        ctaNote:     'Le message est déjà rédigé : vous pouvez le modifier avant de l\'envoyer.',
        ctaVedi:     'Voir la chambre',
        cambiaDate:  'Changer les dates',
        pattoPaga:   'Aucun paiement maintenant, et le prix affiché ne change pas',
        pattoCaparra: 'Pour confirmer la réservation : {n} % d\'arrhes, le solde à l\'arrivée',
        pattoIntero:  'Pour confirmer la réservation : paiement du montant total',
        pattoCancella: 'Annulation gratuite jusqu\'à {n} jours avant l\'arrivée',
        youSave:     'Vous économisez {amount}',
        fullPrice:   'Prix plein',
        emptyHint:   'Choisissez vos dates pour voir le prix',
        priceAsk:    'Nous le confirmons dans notre réponse',
        stickySend:  'Envoyer la demande',
        sending:     'Ouverture…',
        msgGreet:    'Bonjour, je voudrais réserver la',
        msgAsk:      'Pouvez-vous me confirmer si elle est disponible ? Merci !',
        msgOffer:    'Offre',
        planGroup:   'Choisissez votre tarif',
        msgPlan:     'Tarif choisi',
        msgSubject:  'Demande de réservation',
        noscript:    'Pour réserver, écrivez-nous sur WhatsApp, par email ou appelez-nous.'
    },
    de: {
        tagline:     'Kostenlose Anfrage, jetzt keine Zahlung',
        manualTitle: 'Oder Daten eingeben',
        fmtLine:     'Format TT/MM/JJJJ',
        errInvalid:  'Kein gültiges Datum',
        errPast:     'Dieses Datum ist bereits vergangen',
        errSeason:   'Wir haben vom {from} bis {to} geöffnet',
        errMin:      'Mindestaufenthalt {n} {nights}',
        errSingleDays: '{days}: mindestens {n} {nights}',
        errMinDate:  'Der {date} erfordert mindestens {n} {nights}',
        errBusyDay:   'Diese Nacht ist bereits gebucht',
        errBusy:      'An diesen Daten ist das Zimmer bereits gebucht',
        errClosedDay: 'In dieser Nacht haben wir geschlossen',
        errClosed:    'An diesen Daten haben wir geschlossen',
        legBusy:      'Bereits gebucht',
        legClosed:    'Geschlossen',
        nowPickOut:   'Wählen Sie jetzt die Abreise',
        changeIn:     'Anreise ändern',
        otherSameDates: 'gleiche Daten',
        otherBusy:      'an diesen Daten nicht verfügbar',
        errOrder:    'Die Abreise muss nach der Anreise liegen',
        pickDates:   'Wählen Sie Ihre Daten',
        pickMonth:   'Monat wählen',
        fatto:       'Fertig',
        annulla:     'Abbrechen',
        vediPrezzi:  'Preise ansehen',
        clearAll:    'Löschen',
        checkIn:     'Anreise',
        checkOut:    'Abreise',
        guests:      'Gäste',
        guest1:      '1 Gast',
        guest2:      '2 Gäste',
        guestN:      '{n} Gäste',
        grTitolo:    'Beide Zimmer zusammen, für {n} Gäste',
        grUna:       'An diesen Daten ist nur ein Zimmer frei: {room}, für 2 Personen. Schreiben Sie uns trotzdem: Wir überlegen gemeinsam, wie wir die anderen unterbringen.',
        grZero:      'An diesen Daten ist kein Zimmer frei. Versuchen Sie es mit anderen Daten.',
        msgDue:      'Hallo, ich möchte gern beide Zimmer buchen.',
        msgDueAsk:   'Können Sie mir bestätigen, ob sie frei sind? Vielen Dank!',
        msgUna:      'Hallo, wir sind {n} Personen und möchten in Riomaggiore übernachten. Auf Ihrer Website ist nur ein Zimmer frei: {room}. Können Sie uns helfen, eine Lösung zu finden? Vielen Dank!',
        night:       'Nacht',
        nights:      'Nächte',
        total:       'Gesamt',
        cityTax:     'Kurtaxe',
        taxLoco:     'vor Ort zu zahlen',
        prezzo:      'Zimmerpreis',
        prezzoDue:   'Preis für beide Zimmer',
        showDetail:  'Preis pro Nacht',
        hideDetail:  'Details ausblenden',
        ctaWhatsapp: 'Anfrage über WhatsApp senden',
        ctaEmail:    'Per E-Mail senden',
        ctaCall:     'Anrufen',
        ctaRisposta: 'Wir antworten in der Regel sofort',
        ctaNote:     'Die Nachricht ist schon geschrieben: Sie können sie vor dem Senden ändern.',
        ctaVedi:     'Zimmer ansehen',
        cambiaDate:  'Daten ändern',
        pattoPaga:   'Jetzt keine Zahlung, und der angezeigte Preis bleibt gleich',
        pattoCaparra: 'Zur Bestätigung der Buchung: {n} % Anzahlung, Rest bei Anreise',
        pattoIntero:  'Zur Bestätigung der Buchung: Zahlung des Gesamtbetrags',
        pattoCancella: 'Kostenlose Stornierung bis {n} Tage vor Anreise',
        youSave:     'Sie sparen {amount}',
        fullPrice:   'Normalpreis',
        emptyHint:   'Wählen Sie Ihre Daten, um den Preis zu sehen',
        priceAsk:    'Wir bestätigen ihn in unserer Antwort',
        stickySend:  'Anfrage senden',
        sending:     'Wird geöffnet…',
        msgGreet:    'Hallo, ich möchte gerne buchen:',
        msgAsk:      'Können Sie mir bestätigen, ob es frei ist? Vielen Dank!',
        msgOffer:    'Angebot',
        planGroup:   'Tarif wählen',
        msgPlan:     'Gewählter Tarif',
        msgSubject:  'Buchungsanfrage',
        noscript:    'Schreiben Sie uns für eine Buchung auf WhatsApp, per E-Mail oder rufen Sie an.'
    },
    es: {
        tagline:     'Solicitud gratuita, sin pago ahora',
        manualTitle: 'O escribe las fechas',
        fmtLine:     'Formato DD/MM/AAAA',
        errInvalid:  'Fecha no válida',
        errPast:     'Esa fecha ya ha pasado',
        errSeason:   'Abrimos del {from} al {to}',
        errMin:      'Estancia mínima {n} {nights}',
        errSingleDays: '{days}: mínimo {n} {nights}',
        errMinDate:  'El {date} exige un mínimo de {n} {nights}',
        errBusyDay:   'Esta noche ya está reservada',
        errBusy:      'En estas fechas la habitación ya está reservada',
        errClosedDay: 'Esa noche estamos cerrados',
        errClosed:    'En estas fechas estamos cerrados',
        legBusy:      'Ya reservado',
        legClosed:    'Cerrado',
        nowPickOut:   'Ahora elige la salida',
        changeIn:     'Cambiar entrada',
        otherSameDates: 'mismas fechas',
        otherBusy:      'no disponible en estas fechas',
        errOrder:    'La salida debe ser posterior a la entrada',
        pickDates:   'Elige tus fechas',
        pickMonth:   'Elegir el mes',
        fatto:       'Listo',
        annulla:     'Cancelar',
        vediPrezzi:  'Ver precios',
        clearAll:    'Borrar',
        checkIn:     'Entrada',
        checkOut:    'Salida',
        guests:      'Huéspedes',
        guest1:      '1 huésped',
        guest2:      '2 huéspedes',
        guestN:      '{n} huéspedes',
        grTitolo:    'Las dos habitaciones juntas, para {n} huéspedes',
        grUna:       'En estas fechas solo está libre la {room}, para 2 personas. Escríbenos igualmente: vemos juntos cómo alojar a los demás.',
        grZero:      'En estas fechas no hay habitaciones libres. Prueba a cambiar las fechas.',
        msgDue:      'Hola, me gustaría reservar las dos habitaciones.',
        msgDueAsk:   '¿Podéis confirmarme si están disponibles? ¡Gracias!',
        msgUna:      'Hola, somos {n} y nos gustaría dormir en Riomaggiore. En la web veo libre solo la {room}. ¿Podéis ayudarnos a encontrar una solución? ¡Gracias!',
        night:       'noche',
        nights:      'noches',
        total:       'Total',
        cityTax:     'Tasa turística',
        taxLoco:     'se paga en el alojamiento',
        prezzo:      'Precio de la habitación',
        prezzoDue:   'Precio de las dos habitaciones',
        showDetail:  'Detalle por noche',
        hideDetail:  'Ocultar detalle',
        ctaWhatsapp: 'Enviar solicitud por WhatsApp',
        ctaEmail:    'Enviar por email',
        ctaCall:     'Llamar',
        ctaRisposta: 'Solemos responder enseguida',
        ctaNote:     'El mensaje ya está escrito: puedes modificarlo antes de enviarlo.',
        ctaVedi:     'Ver la habitación',
        cambiaDate:  'Cambiar fechas',
        pattoPaga:   'Sin pago ahora, y el precio que ves no cambia',
        pattoCaparra: 'Para confirmar la reserva: señal del {n} % y el resto a la llegada',
        pattoIntero:  'Para confirmar la reserva: pago del importe total',
        pattoCancella: 'Cancelación gratuita hasta {n} días antes de la llegada',
        youSave:     'Ahorras {amount}',
        fullPrice:   'Precio completo',
        emptyHint:   'Elige tus fechas para ver el precio',
        priceAsk:    'Te lo confirmamos en nuestra respuesta',
        stickySend:  'Enviar solicitud',
        sending:     'Abriendo…',
        msgGreet:    'Hola, me gustaría reservar la',
        msgAsk:      '¿Podéis confirmarme si está disponible? ¡Gracias!',
        msgOffer:    'Oferta',
        planGroup:   'Elige la tarifa',
        msgPlan:     'Tarifa elegida',
        msgSubject:  'Solicitud de reserva',
        noscript:    'Para reservar escríbenos por WhatsApp, por email o llámanos.'
    }
};

/* Le frasi del pagamento online. */
var PAGA = {
    it: {
        btn: 'Prenota e paga {n}',
        gratis: 'Cancellazione gratuita',
        forti: 'l\'intero prezzo|Non rimborsabile',
        caparra: 'Caparra del {p}%. {s} da saldare in struttura',
        inclusa: 'tassa di soggiorno inclusa',
        intero: 'Paghi ora l\'intero prezzo della camera.',
        intero2: 'Paghi ora l\'intero prezzo delle due camere.',
        tassa: 'In struttura paghi solo la tassa di soggiorno: {t}.',
        tassaCome: '{n} a persona a notte',
        tassaMax: 'solo per le prime {k} notti',
        acc1: 'Accetto i ',
        acc2: 'termini e condizioni',
        acc3: ' e la cancellazione della tariffa scelta',
        accErr: 'Per continuare, accetta i termini e condizioni.',
        oppure: 'Oppure',
        contatti: 'Contattaci direttamente',
        barra: 'Prenota',
        apro: 'Apro il pagamento…',
        occupata: 'Queste date sono appena state prenotate. Scegline altre.',
        prezzo: 'Il prezzo è cambiato. Ricarica la pagina per vedere quello aggiornato.',
        giu: 'Il pagamento online non è disponibile in questo momento. Scrivimi qui sotto e prenotiamo insieme.',
        troppi: 'Da questa connessione ci sono già altri pagamenti aperti. Completane uno, riprova fra mezz\'ora oppure scrivimi qui sotto.',
        url: '/ITA/termini-ita'
    },
    en: {
        btn: 'Book and pay {n}',
        gratis: 'Free cancellation',
        forti: 'full room price|full price|Non-refundable|no refund',
        caparra: '{p}% deposit. {s} to pay at the property',
        inclusa: 'city tax included',
        intero: 'You pay the full room price now.',
        intero2: 'You pay the full price of both rooms now.',
        tassa: 'On site you only pay the city tax: {t}.',
        tassaCome: '{n} per person per night',
        tassaMax: 'only for the first {k} nights',
        acc1: 'I accept the ',
        acc2: 'terms and conditions',
        acc3: ' and the cancellation policy of the chosen rate',
        accErr: 'To continue, please accept the terms and conditions.',
        oppure: 'Or',
        contatti: 'Contact us directly',
        barra: 'Book',
        apro: 'Opening payment…',
        occupata: 'These dates have just been booked. Please choose others.',
        prezzo: 'The price has changed. Reload the page to see the current one.',
        giu: 'Online payment is not available right now. Write to me below and we will arrange your booking.',
        troppi: 'There are already other payments open from this connection. Complete one of them, try again in half an hour or write to me below.',
        url: '/termini-en'
    },
    fr: {
        btn: 'Réserver et payer {n}',
        gratis: 'Annulation gratuite',
        forti: 'prix total|Non remboursable|aucun remboursement',
        caparra: 'Arrhes de {p} %. {s} à régler sur place',
        inclusa: 'taxe de séjour comprise',
        intero: 'Vous payez maintenant le prix total de la chambre.',
        intero2: 'Vous payez maintenant le prix total des deux chambres.',
        tassa: 'Sur place, vous réglez seulement la taxe de séjour : {t}.',
        tassaCome: '{n} par personne et par nuit',
        tassaMax: 'seulement les {k} premières nuits',
        acc1: 'J\'accepte les ',
        acc2: 'conditions générales',
        acc3: ' et les conditions d\'annulation du tarif choisi',
        accErr: 'Pour continuer, acceptez les conditions générales.',
        oppure: 'Ou',
        contatti: 'Contactez-nous directement',
        barra: 'Réserver',
        apro: 'Ouverture du paiement…',
        occupata: 'Ces dates viennent d\'être réservées. Choisissez-en d\'autres.',
        prezzo: 'Le prix a changé. Rechargez la page pour voir le prix actuel.',
        giu: 'Le paiement en ligne n\'est pas disponible pour le moment. Écrivez-moi ci-dessous pour réserver.',
        troppi: 'D\'autres paiements sont déjà ouverts depuis cette connexion. Terminez-en un, réessayez dans une demi-heure ou écrivez-moi ci-dessous.',
        url: '/FR/termini-fr'
    },
    de: {
        btn: 'Buchen und {n} zahlen',
        gratis: 'Kostenlose Stornierung',
        forti: 'gesamten Zimmerpreis|gesamten Preis|Nicht erstattbar|keine Erstattung',
        caparra: '{p} % Anzahlung. {s} vor Ort zu zahlen',
        inclusa: 'inklusive Kurtaxe',
        intero: 'Sie zahlen jetzt den gesamten Zimmerpreis.',
        intero2: 'Sie zahlen jetzt den gesamten Preis beider Zimmer.',
        tassa: 'Vor Ort zahlen Sie nur die Kurtaxe: {t}.',
        tassaCome: '{n} pro Person und Nacht',
        tassaMax: 'nur für die ersten {k} Nächte',
        acc1: 'Ich akzeptiere die ',
        acc2: 'Geschäftsbedingungen',
        acc3: ' und die Stornobedingungen des gewählten Tarifs',
        accErr: 'Bitte akzeptieren Sie die Geschäftsbedingungen, um fortzufahren.',
        oppure: 'Oder',
        contatti: 'Kontaktieren Sie uns direkt',
        barra: 'Buchen',
        apro: 'Zahlung wird geöffnet…',
        occupata: 'Diese Daten wurden gerade gebucht. Bitte wählen Sie andere.',
        prezzo: 'Der Preis hat sich geändert. Laden Sie die Seite neu, um den aktuellen Preis zu sehen.',
        giu: 'Die Online-Zahlung ist im Moment nicht verfügbar. Schreiben Sie mir unten, um zu buchen.',
        troppi: 'Über diese Verbindung sind bereits andere Zahlungen offen. Schließen Sie eine davon ab, versuchen Sie es in einer halben Stunde erneut oder schreiben Sie mir unten.',
        url: '/DE/termini-de'
    },
    es: {
        btn: 'Reservar y pagar {n}',
        gratis: 'Cancelación gratuita',
        forti: 'precio completo|No reembolsable|sin reembolso',
        caparra: 'Señal del {p} %. {s} a pagar en el alojamiento',
        inclusa: 'tasa turística incluida',
        intero: 'Pagas ahora el precio completo de la habitación.',
        intero2: 'Pagas ahora el precio completo de las dos habitaciones.',
        tassa: 'En el alojamiento pagas solo la tasa turística: {t}.',
        tassaCome: '{n} por persona y noche',
        tassaMax: 'solo las {k} primeras noches',
        acc1: 'Acepto los ',
        acc2: 'términos y condiciones',
        acc3: ' y la política de cancelación de la tarifa elegida',
        accErr: 'Para continuar, acepta los términos y condiciones.',
        oppure: 'O bien',
        contatti: 'Contáctanos directamente',
        barra: 'Reservar',
        apro: 'Abriendo el pago…',
        occupata: 'Estas fechas se acaban de reservar. Elige otras.',
        prezzo: 'El precio ha cambiado. Recarga la página para ver el actual.',
        giu: 'El pago online no está disponible en este momento. Escríbeme aquí abajo y reservamos.',
        troppi: 'Ya hay otros pagos abiertos desde esta conexión. Completa uno, inténtalo de nuevo en media hora o escríbeme aquí abajo.',
        url: '/ES/termini-es'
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
    listino: null,            /* tariffe, promo, festività, impostazioni, disponibilità */
    listinoVecchio: false,    /* true = copia salvata, foglio non raggiunto */
    guests: 2,
    fp: null,
    quote: null,
    dettagli: {},             /* quali dettagli per notte sono aperti */
    box: null, root: null, sticky: null,
    vedeAzioni: true,   /* cosa c'è sullo schermo, per la barra fissa */
    inIn: null, inOut: null, manualTouched: false, applying: false,
    primaScelta: null,        /* il giorno cliccato per primo sul calendario */
    piano: null,              /* id della tariffa scelta; null = quella predefinita */
    confronto: null          /* in home: le camere da mettere a confronto */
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
/* Oggi a Riomaggiore, non sul telefono dell'ospite: da New York o da Tokyo il giorno
   puo' essere un altro, e il prezzo non tornerebbe con quello del motore.
   Il server ha la sua copia (tools/estrai-prezzi.mjs). */
var oggiLetto = null;
function oggiARiomaggiore() {
    var ora = Date.now();
    if (oggiLetto && Math.abs(ora - oggiLetto.ora) < 30000) return new Date(oggiLetto.giorno);
    var p = null, g;
    try { p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ora)).match(/^(\d{4})-(\d{2})-(\d{2})$/); } catch (e) {}
    g = p ? new Date(+p[1], p[2] - 1, +p[3]) : midnight(new Date());
    oggiLetto = { ora: ora, giorno: g.getTime() };
    return g;
}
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

function money(n) {
    try {
        return new Intl.NumberFormat(S.locale, {
            style: 'currency', currency: 'EUR',
            minimumFractionDigits: 0, maximumFractionDigits: 0
        }).format(n).replace(/€(?=\d)/, '€\u202f');   /* in inglese il simbolo sta davanti, attaccato */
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
/* Per dire da quando a quando siamo aperti: niente giorno della
   settimana, che lì non serve a nessuno. */
function dateFull(d) {
    try {
        return new Intl.DateTimeFormat(S.locale, {
            day: 'numeric', month: 'long', year: 'numeric'
        }).format(d);
    } catch (e) { return d.toLocaleDateString(); }
}
function contaOspiti(n) {
    return n === 1 ? S.t.guest1 : n === 2 ? S.t.guest2 : S.t.guestN.replace('{n}', n);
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

/* Umami riceve molto meno di quanto gira qui dentro: solo il fatto che
   un passaggio è avvenuto. Due elenchi chiusi, e quello che non c'è
   non parte — nemmeno se domani qualcuno aggiunge un campo a track(). */
var UMAMI_EVENTI = [
    'dates', 'quote', 'piano', 'altra_camera',
    'home_camera', 'ricaduta_contatti', 'submit', 'paga'
];
var UMAMI_CAMPI = ['room', 'lang', 'channel', 'from', 'nights', 'guests', 'piano'];

function versoUmami(nome, payload) {
    if (UMAMI_EVENTI.indexOf(nome) === -1) return;
    try {
        if (!window.umami || typeof window.umami.track !== 'function') return;
        var dati = {}, i, c, v;
        for (i = 0; i < UMAMI_CAMPI.length; i++) {
            c = UMAMI_CAMPI[i];
            v = payload[c];
            if (v !== undefined && v !== null && v !== '') dati[c] = v;
        }
        window.umami.track('bw_' + nome, dati);
    } catch (e) {}
}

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
    versoUmami(name, payload);
    if (CONFIG.debug) console.log('[funnel]', payload.event, payload);
}

/* ============================================================
   6. DATI — il listino, letto dal foglio Google
   ------------------------------------------------------------
   Quattro schede: tariffe, promozioni, festivita, impostazioni.
   Qui si leggono, si ripuliscono e si controllano. Una riga
   scritta male viene scartata e segnalata nella console, mai
   lasciata passare: un errore nel foglio non deve diventare un
   prezzo sbagliato sul sito.
   ============================================================ */

/* Lettore CSV che rispetta le virgolette. Serve davvero: la
   colonna dei giorni contiene "dom,lun,mar,mer", e un lettore
   che spezza a ogni virgola sfarinerebbe la tabella. */
function parseCSV(text) {
    var s = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var righe = [], campo = '', riga = [], dentroVirgolette = false;

    for (var i = 0; i < s.length; i++) {
        var c = s[i];
        if (dentroVirgolette) {
            if (c === '"') {
                if (s[i + 1] === '"') { campo += '"'; i++; }   /* "" = una virgoletta */
                else dentroVirgolette = false;
            } else campo += c;
        } else if (c === '"') {
            dentroVirgolette = true;
        } else if (c === ',') {
            riga.push(campo); campo = '';
        } else if (c === '\n') {
            riga.push(campo); righe.push(riga); riga = []; campo = '';
        } else campo += c;
    }
    riga.push(campo);
    if (riga.length > 1 || riga[0] !== '') righe.push(riga);

    if (righe.length < 2) return [];
    var testa = righe[0].map(function (h) { return String(h).trim().toLowerCase(); });

    var out = [];
    for (var r = 1; r < righe.length; r++) {
        var o = {}, vuota = true;
        for (var j = 0; j < testa.length; j++) {
            var v = String(righe[r][j] == null ? '' : righe[r][j]).trim();
            if (v !== '') vuota = false;
            o[testa[j]] = v;
        }
        if (!vuota) out.push(o);
    }
    return out;
}

/* ---- conversioni, tutte tolleranti ----
   Il foglio è scritto a mano da una persona, non da un programma:
   accetta "€ 125", "125,50", "SI", "si", " ven , sab ". */

function num(v) {
    if (v == null) return null;
    var s = String(v)
        .replace(/\u00a0/g, ' ')            /* spazio unificatore */
        .replace(/[€$£\s]/g, '')
        .replace(/%/g, '');
    if (s === '') return null;
    /* 1.250,50 all'italiana -> 1250.50 */
    if (/,/.test(s) && /\./.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/,/.test(s)) s = s.replace(',', '.');
    var n = Number(s);
    return isFinite(n) ? n : null;
}

/* Interi positivi: min_notti, notte_gratis_ogni e simili. Uno zero
   o un numero con la virgola lì dentro è un errore di scrittura. */
function intPos(v) {
    var n = num(v);
    if (n === null) return null;
    n = Math.round(n);
    return n > 0 ? n : null;
}

function perc(v) {
    var n = num(v);
    return (n === null || n < 0) ? null : n;
}

/* Una variazione con il segno: -10 abbassa il prezzo, +5 lo alza.
   perc() qui non andrebbe bene, perché scarta i negativi — giusto
   per uno sconto, dove un meno è quasi sempre un errore di
   scrittura; sbagliato per una tariffa, dove il meno è il punto.

   Il meno tipografico (−) di solito arriva da un copia-incolla e
   Number() non lo riconosce: diventerebbe zero, cioè uno sconto
   sparito in silenzio. */
function percSegnata(v) {
    if (v == null) return null;
    return num(String(v).replace(/[−‒–—]/g, '-'));
}

function siNo(v, seVuoto) {
    var s = String(v == null ? '' : v).trim().toLowerCase();
    if (s === '') return seVuoto;
    if (s === 'si' || s === 'sì' || s === 'yes' || s === 'x' || s === 'vero' || s === 'true') return true;
    if (s === 'no' || s === 'n' || s === 'falso' || s === 'false') return false;
    return seVuoto;
}

var GIORNI_NOME = { dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 };

function listaGiorni(v) {
    var s = String(v == null ? '' : v).trim().toLowerCase();
    if (s === '') return null;                 /* vuoto = nessun vincolo */
    var out = [];
    s.split(/[,;]/).forEach(function (p) {
        var g = GIORNI_NOME[p.trim().slice(0, 3)];
        if (g !== undefined && out.indexOf(g) === -1) out.push(g);
    });
    return out.length ? out : null;
}

/* Date del foglio: gg/mm/aaaa. Si accettano anche gg-mm-aaaa e
   aaaa-mm-gg, perché prima o poi qualcuno le scriverà così. */
function dataFoglio(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return null;
    var m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    var a, me, g;
    if (m) { g = +m[1]; me = +m[2]; a = +m[3]; }
    else {
        m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
        if (!m) return null;
        a = +m[1]; me = +m[2]; g = +m[3];
    }
    if (me < 1 || me > 12 || g < 1 || g > 31) return null;
    var d = new Date(a, me - 1, g);
    /* Il 31 febbraio diventerebbe il 3 marzo: qui si scarta. */
    if (d.getFullYear() !== a || d.getMonth() !== me - 1 || d.getDate() !== g) return null;
    return d;
}

/* ---- registro degli scarti ---- */
var AVVISI = [];
function avvisa(scheda, riga, motivo) {
    AVVISI.push('[listino] ' + scheda + ', riga ' + riga + ': ' + motivo);
}
function stampaAvvisi() {
    if (!AVVISI.length) return;
    try {
        console.warn('Listino: ' + AVVISI.length + ' riga/righe ignorate nel foglio Google.');
        AVVISI.forEach(function (a) { console.warn('  ' + a); });
    } catch (e) {}
}

/* ---- da righe grezze a listino ---- */

function leggiTariffe(righe) {
    var out = [];
    righe.forEach(function (r, i) {
        var dal = dataFoglio(r.data_inizio), al = dataFoglio(r.data_fine);
        var king = num(r.prezzo_king), deluxe = num(r.prezzo_deluxe);
        if (!dal || !al)            return avvisa('tariffe', i + 2, 'date mancanti o non valide');
        if (key(al) < key(dal))     return avvisa('tariffe', i + 2, 'data_fine prima di data_inizio');
        if (king === null && deluxe === null) return avvisa('tariffe', i + 2, 'nessun prezzo');
        out.push({
            dal: dal, al: al,
            king: king, deluxe: deluxe,
            minNotti: intPos(r.min_notti),
            /* SI, NO oppure niente: solo un NO esplicito chiude la
               notte singola in questo periodo. Vuoto non vuol dire
               no, vuol dire "decidono le regole generali". */
            notteSingola: siNo(r.notte_singola, null),
            note: r.note || '',
            giorni: nightsBetween(dal, al) + 1      /* quanto è lungo il periodo */
        });
    });
    return out;
}

function leggiFestivita(righe) {
    var out = {};
    righe.forEach(function (r, i) {
        var d = dataFoglio(r.data);
        if (!d) return avvisa('festivita', i + 2, 'data mancante o non valida');
        out[key(d)] = {
            nome: r.nome || '',
            magg: perc(r.maggiorazione_perc) || 0,
            minNotti: intPos(r.min_notti),
            promoAmmesse: siNo(r.promo_ammesse, true)
        };
    });
    return out;
}

/* L'etichetta che il cliente legge, nella sua lingua. Il foglio ha
   una colonna per lingua più "etichetta_sito", che resta come rete:
   una colonna lasciata vuota non fa sparire l'offerta, la mostra
   nella lingua in cui è scritta. La scelta si fa qui, al momento
   della lettura, perché la lingua della pagina si sa già. */
function etichettaDi(r) {
    var mia = r['etichetta_' + S.lang];
    return String(mia || r.etichetta_sito || '').trim();
}

function leggiPromozioni(righe) {
    var out = [];
    righe.forEach(function (r, i) {
        if (!siNo(r.attiva, false)) return;          /* spenta: normale, non è un errore */
        var nome = (r.nome || '').trim();
        if (!nome) return avvisa('promozioni', i + 2, 'senza nome');

        var sconto = perc(r.sconto_perc);
        var gratis = intPos(r.notte_gratis_ogni);
        if (!sconto && !gratis) return avvisa('promozioni', i + 2, nome + ': né sconto_perc né notte_gratis_ogni');
        if (sconto && gratis)   return avvisa('promozioni', i + 2, nome + ': sconto_perc e notte_gratis_ogni insieme, non so quale usare');
        if (sconto && sconto >= 100) return avvisa('promozioni', i + 2, nome + ': sconto del ' + sconto + '%');

        var camera = String(r.camera || 'tutte').trim().toLowerCase();
        if (camera !== 'tutte' && camera !== 'king' && camera !== 'deluxe') {
            return avvisa('promozioni', i + 2, nome + ': camera "' + r.camera + '" non riconosciuta');
        }

        out.push({
            nome: nome,
            camera: camera,
            dal: dataFoglio(r.soggiorno_dal),
            al:  dataFoglio(r.soggiorno_al),
            sconto: sconto,
            gratisOgni: gratis,
            minNotti: intPos(r.min_notti_promo),
            /* I giorni della settimana che lo sconto tocca, notte per
               notte. La colonna si chiama ancora giorni_arrivo per
               non costringere a rifare il foglio, ma "giorni_notti"
               va bene lo stesso ed è il nome giusto. */
            giorniNotte: listaGiorni(r.giorni_notti) || listaGiorni(r.giorni_arrivo),
            arrivoEntro: intPos(r.arrivo_entro_giorni),
            anticipoMin: intPos(r.prenota_almeno_giorni_prima),
            prenotabileDal: dataFoglio(r.prenotabile_dal),
            prenotabileAl:  dataFoglio(r.prenotabile_al),
            icona: (r.icona || '').trim().toLowerCase(),
            etichetta: etichettaDi(r),
            inEvidenza: siNo(r.in_evidenza, false)
        });
    });
    return out;
}

function leggiImpostazioni(righe) {
    var v = {};
    righe.forEach(function (r) {
        var k = String(r.chiave || '').trim().toLowerCase();
        if (k) v[k] = r.valore;
    });
    var nottiWeekend = listaGiorni(v.notti_weekend);
    return {
        minNottiDefault:  intPos(v.min_notti_default) || SE_VUOTO.minNottiDefault,
        maggNotteSingola: perc(v.maggiorazione_notte_singola) || 0,
        scontoUsoSingolo: perc(v.sconto_uso_singolo) || 0,
        maggWeekend:      perc(v.maggiorazione_weekend) || 0,
        nottiWeekend:     nottiWeekend || SE_VUOTO.nottiWeekend,
        /* Le notti che si possono vendere da sole. Vuoto qui non
           vuol dire "tutte": vuol dire nessuna, perché la notte
           singola è un'eccezione al minimo, non la regola. */
        notteSingolaGiorni: listaGiorni(v.notte_singola_giorni) || [],
        tassaPersona:     num(v.tassa_soggiorno_persona_notte) || 0,
        tassaMaxNotti:    intPos(v.tassa_soggiorno_max_notti),
        nottiOrfane:      siNo(v.notti_orfane, false)
    };
}

/* Le notti già prese. Una riga vale dalla notte dell'arrivo fino
   alla notte prima della partenza: il giorno di partenza è quello
   in cui si esce, e la sera è di nuovo libero — come su Booking.

   Una riga appena abbozzata, con solo la camera o solo una data,
   è un promemoria, non un errore: si ignora in silenzio. Una riga
   compilata ma sbagliata invece si segnala, e le sue notti
   restano libere: meglio una richiesta in più da rifiutare che
   una camera chiusa per una virgola storta.

   Un "tipo" che non si riconosce vale PRENOTAZIONE: sbagliare
   chiudendo costa una richiesta, sbagliare aprendo costa un
   ospite davanti alla porta. */
function leggiDisponibilita(righe) {
    /* Una camera, una mappa: chiave della notte -> 'prenotazione'
       oppure 'chiusura'. Chiedere "questa notte è presa?" costa
       sempre uguale, con due righe come con duecento. */
    var out = { king: {}, deluxe: {} };

    righe.forEach(function (r, i) {
        var cam = String(r.camera || '').trim().toLowerCase();
        var ia = String(r.arrivo || '').trim();
        var ip = String(r.partenza || '').trim();

        /* Riga appena iniziata: nessun rumore. */
        if (!cam && !ia && !ip) return;
        if (!ia && !ip) return;

        if (cam !== 'tutte' && cam !== 'king' && cam !== 'deluxe') {
            return avvisa('disponibilita', i + 2, 'camera "' + (r.camera || '') + '" non riconosciuta');
        }
        var a = dataFoglio(ia), p = dataFoglio(ip);
        if (!a || !p) return avvisa('disponibilita', i + 2, 'date mancanti o non valide');
        if (key(p) <= key(a)) return avvisa('disponibilita', i + 2, 'partenza non dopo l\'arrivo');

        var t = String(r.tipo || '').trim().toLowerCase();
        var chiusura = (t === 'chiusura' || t === 'chiusa' || t === 'chiuso');
        var etichetta = chiusura ? 'chiusura' : 'prenotazione';

        var stanze = (cam === 'tutte') ? ['king', 'deluxe'] : [cam];
        var d = a;
        /* Il tetto evita che una partenza scritta nel 2099 blocchi
           il browser in un giro infinito. */
        for (var n = 0; n < 1000 && key(d) < key(p); n++) {
            stanze.forEach(function (s) { out[s][key(d)] = etichetta; });
            d = addDays(d, 1);
        }
    });

    return out;
}

/* Le tariffe fra cui si può scegliere: la flessibile di sempre e,
   quando le condizioni lo permettono, la non rimborsabile.

   Una tariffa che non si può davvero rispettare è peggio di una
   tariffa in meno, quindi una riga scritta male non diventa
   un'opzione: viene segnalata e scartata. Due righe predefinite
   sarebbero un'ambiguità su quale prezzo è "il prezzo": vince la
   prima e la seconda perde il segno.

   Qui non si legge il nome tradotto: la lingua è nota solo quando
   il widget parte, e lo stesso listino deve poter servire tutte e
   cinque. Si tiene il blocco intero e si sceglie al momento di
   scriverlo a schermo. */
function leggiPiani(righe) {
    var out = [], giaPredefinito = false;

    righe.forEach(function (r, i) {
        if (!siNo(r.attivo, false)) return;           /* spenta: normale */

        var id = String(r.id || '').trim().toLowerCase();
        if (!id) return avvisa('piani', i + 2, 'senza id');
        if (!String(r.nome_it || '').trim()) {
            return avvisa('piani', i + 2, id + ': senza nome_it');
        }

        /* Una variazione del -100% regalerebbe il soggiorno, una
           oltre il +100% raddoppierebbe: quasi sempre è uno zero
           di troppo, mai una scelta. */
        var variazione = percSegnata(r.variazione_perc) || 0;
        if (variazione <= -100 || variazione > 100) {
            return avvisa('piani', i + 2, id + ': variazione del ' + variazione + '%');
        }

        var predefinito = siNo(r.predefinito, false);
        if (predefinito && giaPredefinito) {
            avvisa('piani', i + 2, id + ': c\'è già una tariffa predefinita, questa non lo è');
            predefinito = false;
        }
        if (predefinito) giaPredefinito = true;

        out.push({
            id: id,
            predefinito: predefinito,
            variazione: variazione,
            supplSoggiorno:   num(r.supplemento_soggiorno) || 0,
            supplPersonaNotte: num(r.supplemento_persona_notte) || 0,
            /* Quanti giorni prima dell'arrivo si smette di poterla
               prenotare. È la regola che tiene la non rimborsabile
               fuori dal last minute. */
            anticipoGiorni: intPos(r.prenota_almeno_giorni_prima),
            minNotti:       intPos(r.min_notti),
            rimborsabile:   siNo(r.rimborsabile, true),
            giorniGratis:   intPos(r.cancellazione_gratuita_giorni),
            cumulabilePromo: siNo(r.cumulabile_promo, true),
            icona: (r.icona || '').trim().toLowerCase(),
            nome: {
                it: String(r.nome_it || '').trim(),
                en: String(r.nome_en || '').trim(),
                fr: String(r.nome_fr || '').trim(),
                de: String(r.nome_de || '').trim(),
                es: String(r.nome_es || '').trim()
            },
            condizioni: {
                it: String(r.condizioni_it || '').trim(),
                en: String(r.condizioni_en || '').trim(),
                fr: String(r.condizioni_fr || '').trim(),
                de: String(r.condizioni_de || '').trim(),
                es: String(r.condizioni_es || '').trim()
            }
        });
    });

    /* Nessuna riga marcata predefinita: vale la prima attiva, che
       è il prezzo che il widget mostrava anche prima di conoscere
       i piani. Senza questo il totale sparirebbe. */
    if (out.length && !giaPredefinito) out[0].predefinito = true;

    return out;
}

/* ---- caricamento ---- */

function urlScheda(nome) {
    return 'https://docs.google.com/spreadsheets/d/' + CONFIG.sheetId +
           '/export?format=csv&gid=' + CONFIG.sheetTabs[nome];
}

/* La copia di scorta cambia nome quando cambia forma. Chi era già
   passato di qui ha in memoria il foglio vecchio, a quattro
   schede: riusarlo adesso vorrebbe dire, il giorno che Google non
   risponde, non trovare la disponibilità e mostrare libere le
   notti prenotate. Un nome nuovo rende quella copia irraggiungibile. */
var CHIAVE_COPIA = 'cdv_listino_v2';

function salvaCopia(grezzo) {
    try {
        localStorage.setItem(CHIAVE_COPIA, JSON.stringify({ ts: Date.now(), schede: grezzo }));
        /* La copia della versione precedente non serve più a
           nessuno: lasciarla lì occuperebbe spazio nel browser di
           ogni visitatore di ritorno, per sempre. */
        localStorage.removeItem('cdv_listino_v1');
    } catch (e) {}
}
function leggiCopia() {
    try {
        var c = JSON.parse(localStorage.getItem(CHIAVE_COPIA) || 'null');
        return (c && c.schede) ? c : null;
    } catch (e) { return null; }
}

var SCHEDE = ['tariffe', 'promozioni', 'festivita', 'impostazioni', 'disponibilita'];

/* Schede che possono mancare senza fermare niente. I piani sono
   un'aggiunta: se la scheda non c'è, o non risponde, resta il
   prezzo di sempre e nessuna scelta di tariffa — esattamente il
   widget di prima. Chi era già passato di qui ha in memoria una
   copia senza questa scheda, e deve continuare a vedere i prezzi:
   per questo l'assenza non è un errore e la chiave della copia non
   cambia. */
var SCHEDE_IN_PIU = ['piani'];

function componi(grezzo) {
    /* Se manca anche una sola scheda non si tira a indovinare. In
       particolare, una disponibilità assente non vuol dire "tutto
       libero": vuol dire che non lo sappiamo, e allora è meglio
       niente prezzi che un calendario che promette una camera
       già occupata. */
    SCHEDE.forEach(function (n) {
        if (typeof grezzo[n] !== 'string') throw new Error('scheda ' + n + ' assente');
    });
    return {
        tariffe:      leggiTariffe(parseCSV(grezzo.tariffe)),
        promo:        leggiPromozioni(parseCSV(grezzo.promozioni)),
        festivita:    leggiFestivita(parseCSV(grezzo.festivita)),
        impostazioni: leggiImpostazioni(parseCSV(grezzo.impostazioni)),
        disponibilita: leggiDisponibilita(parseCSV(grezzo.disponibilita)),
        piani:        (typeof grezzo.piani === 'string' && grezzo.piani)
                        ? leggiPiani(parseCSV(grezzo.piani)) : []
    };
}

function loadPricing() {
    var nomi = SCHEDE.concat(SCHEDE_IN_PIU);

    return Promise.all(nomi.map(function (n) {
        var inPiu = SCHEDE_IN_PIU.indexOf(n) !== -1;
        /* La pagina chiede il listino già nella <head>, appena si
           apre, invece di aspettare questo file e flatpickr: sono
           circa 3 secondi in meno prima del calendario. Si usa solo
           se l'indirizzo è identico al nostro: se un giorno cambia
           una scheda qui e non nella pagina, si richiede da capo
           invece di leggere la scheda sbagliata. */
        var pre = window.CDV_PREFETCH && window.CDV_PREFETCH[n];
        var testo = (pre && pre.url === urlScheda(n) && pre.p)
            ? pre.p
            : fetch(urlScheda(n) + '&t=' + Date.now())
                .then(function (r) { if (!r.ok) throw new Error(n + ': HTTP ' + r.status); return r.text(); });
        return testo
            /* Una scheda in più che non risponde non può portarsi
               dietro il listino: si va avanti senza. */
            .catch(function (e) { if (!inPiu) throw e; console.warn('Listino: ' + e.message); return ''; });
    })).then(function (testi) {
        var grezzo = {};
        nomi.forEach(function (n, i) { grezzo[n] = testi[i]; });

        AVVISI = [];
        var listino = componi(grezzo);
        if (!listino.tariffe.length) throw new Error('nessuna tariffa valida');

        S.listino = listino;
        S.listinoVecchio = false;
        salvaCopia(grezzo);
        stampaAvvisi();
    }).catch(function (e) {
        /* Il foglio non risponde, o è scritto in modo da non dare
           nemmeno una tariffa buona: si riprende l'ultima copia che
           questo browser aveva già visto. */
        var c = leggiCopia();
        if (c) {
            try {
                AVVISI = [];
                S.listino = componi(c.schede);
                S.listinoVecchio = true;
                console.warn('Listino: foglio non raggiungibile (' + e.message +
                             '), uso la copia del ' + new Date(c.ts).toLocaleString());
                stampaAvvisi();
                return;
            } catch (e2) {}
        }
        S.listino = null;
        console.warn('Listino non disponibile: ' + e.message);
    });
}

/* ============================================================
   7. PREZZI — tutto dal foglio, niente nel codice
   ------------------------------------------------------------
   L'ordine dei conti, notte per notte:
     1. prezzo del periodo
     2. festivo, oppure weekend — mai tutti e due
     3. promozione (una sola, quella che fa risparmiare di più)
     4. sconto uso singolo, se l'ospite è uno
     5. maggiorazione notte singola, se il soggiorno è di una notte
     6. tariffa scelta (flessibile o non rimborsabile)
     7. arrotondamento, poi la tassa di soggiorno
   ============================================================ */

function haListino() { return !!(S.listino && S.listino.tariffe.length); }

function impo() {
    return (S.listino && S.listino.impostazioni) || {
        minNottiDefault: SE_VUOTO.minNottiDefault, maggNotteSingola: 0, scontoUsoSingolo: 0,
        maggWeekend: 0, nottiWeekend: SE_VUOTO.nottiWeekend,
        notteSingolaGiorni: [], tassaPersona: 0, tassaMaxNotti: null,
        nottiOrfane: false
    };
}

/* Fra due periodi che si accavallano vince il più corto: è quello
   scritto apposta per quelle date, non quello generico di stagione. */
function tariffaPer(d) {
    if (!haListino()) return null;
    var k = key(d), scelta = null;
    S.listino.tariffe.forEach(function (t) {
        if (k < key(t.dal) || k > key(t.al)) return;
        if (!scelta || t.giorni < scelta.giorni) scelta = t;
    });
    return scelta;
}

function prezzoBase(d, room) {
    var t = tariffaPer(d);
    if (!t) return null;
    var p = (room === 'king') ? t.king : t.deluxe;
    return (p === null || p === undefined) ? null : p;
}

function festivitaDi(d) {
    if (!haListino()) return null;
    return S.listino.festivita[key(d)] || null;
}

function isNotteWeekend(d) {
    return impo().nottiWeekend.indexOf(d.getDay()) > -1;
}

/* Una notte senza prezzo è fuori stagione: nessun periodo del
   foglio la copre. Ha sostituito la vecchia idea di "stagione". */
function fuoriStagione(d) {
    if (!haListino()) return false;      /* listino giù: non chiudo niente */
    var g = midnight(d);
    /* Come per le notti prese: in home siamo chiusi solo se non c'è
       un prezzo per nessuna delle due camere. Una riga del foglio
       con il prezzo di una sola camera non deve poter cancellare
       dal calendario la notte dell'altra. */
    if (S.confronto) {
        return S.confronto.every(function (c) { return prezzoBase(g, c.room) === null; });
    }
    return prezzoBase(g, S.room) === null;
}

/* Le notti già prese, dalla scheda disponibilita: Giacomo le copia
   a mano da Booking. Due stati, perché sul calendario si leggono
   diversi — "prenotazione" è un ospite, "chiusura" siamo noi che
   non apriamo — ma bloccano allo stesso modo. */
function statoDi(room, d) {
    if (!haListino()) return 'libera';
    var m = S.listino.disponibilita && S.listino.disponibilita[room];
    return (m && m[key(midnight(d))]) || 'libera';
}
function statoNotte(d) { return statoDi(S.room, d); }
/* In home è occupata solo la notte presa in tutte e due le camere:
   vale per il calendario e per le date che arrivano da un link. */
function occupata(d) {
    if (!S.confronto) return statoNotte(d) !== 'libera';
    return S.confronto.every(function (c) { return statoDi(c.room, d) !== 'libera'; });
}

/* Non prenotabile: o siamo chiusi, o quella notte è di qualcun
   altro. Per il calendario è la stessa cosa — lì non ci si dorme —
   e il motivo lo spiegano i messaggi, non questa funzione.

   In home il calendario non è di una camera sola. Una notte si
   spegne solo se è presa in tutte e due: con la regola di una
   camera sola, una King occupata cancellerebbe dal calendario una
   Deluxe libera, e si perderebbe la vendita senza che nessuno se
   ne accorga. Quale delle due sia libera lo dicono le schede qui
   sotto, che è il posto giusto per dirlo. */
function nonPrenotabile(d) {
    if (fuoriStagione(d)) return true;
    return occupata(d);
}

/* Prezzo di una notte dopo il punto 2: periodo più festivo o
   weekend. È la base su cui lavorano promo e sconti. */
function prezzoNotte(d, room) {
    var base = prezzoBase(d, room);
    if (base === null) return null;
    var f = festivitaDi(d);
    if (f && f.magg)                  return base * (1 + f.magg / 100);
    if (!f && impo().maggWeekend && isNotteWeekend(d)) return base * (1 + impo().maggWeekend / 100);
    return base;
}

/* Notti minime per un arrivo: comanda la festività, poi il
   periodo, poi il valore generale. */
/* Il minimo scritto nel foglio, senza l'eccezione della notte
   singola: festività, poi periodo, poi valore generale. */
function minScritto(checkIn) {
    var f = festivitaDi(checkIn);
    if (f && f.minNotti) return f.minNotti;
    var t = tariffaPer(checkIn);
    if (t && t.minNotti) return t.minNotti;
    return impo().minNottiDefault;
}

/* Una notte sola non si vende sempre. Tre cancelli, e basta che
   uno sia chiuso: il giorno della settimana (il fine settimana la
   camera vale di più e resterebbe spaiata), il periodo che dice
   notte_singola = NO — Pasqua, la settimana di Ferragosto — e le
   festività, dove una notte sola non ha senso.

   Vale solo quando il foglio chiede una notte: se Pasqua ne vuole
   tre, non c'è eccezione da discutere. */
function notteSingolaAmmessa(d) {
    if (!haListino()) return true;
    if (festivitaDi(d)) return false;
    var t = tariffaPer(d);
    if (t && t.notteSingola === false) return false;
    return impo().notteSingolaGiorni.indexOf(d.getDay()) > -1;
}

/* Quante notti pretende un soggiorno di questa lunghezza, guardando
   tutte le notti che occupa e non solo la prima. Una data con
   restrizione la impone anche a chi ci arriva da prima: chi entra
   il 25 marzo e dorme il 26, il 26 chiede tre notti e tre notti
   devono essere.

   Guardare solo l'arrivo era il buco: dal 25 marzo si prenotavano
   due notti, e la seconda era Pasqua. */
function minRichiesto(checkIn, notti) {
    var m = 1, d = checkIn;
    for (var i = 0; i < notti; i++) {
        var s = minScritto(d);
        if (s > m) m = s;
        d = addDays(d, 1);
    }
    /* L'eccezione della notte singola vale solo quando la notte è
       davvero una: a due notti non c'è niente da discutere. */
    if (notti === 1 && m <= 1 && !notteSingolaAmmessa(checkIn)) return 2;
    return m;
}

/* Il soggiorno più corto che si può fare da qui, partendo da una
   lunghezza e allungando finché le notti aggiunte non chiedono di
   più. Due o tre giri bastano sempre: ogni giro alza l'asticella,
   e l'asticella non può salire all'infinito. */
function minDaQui(checkIn, almeno) {
    var n = almeno > 0 ? almeno : 1;
    for (var giro = 0; giro < 12; giro++) {
        var r = minRichiesto(checkIn, n);
        if (r <= n) return n;
        n = r;
    }
    return n;
}

/* Il minimo che comanda il calendario: il soggiorno più corto
   possibile da questo arrivo. */
function minNottiPer(checkIn) { return minDaQui(checkIn, 1); }

/* ---- promozioni ---- */

function giorniTra(a, b) { return nightsBetween(midnight(a), midnight(b)); }

/* Le otto condizioni del foglio. Una sola che non torna, e la
   promo non si applica. */
function promoVale(p, checkIn, nights, room) {
    var oggi = oggiARiomaggiore();

    if (p.camera !== 'tutte' && p.camera !== room) return false;
    if (p.minNotti && nights < p.minNotti) return false;
    /* I giorni della settimana non si controllano qui: non sono una
       condizione sull'arrivo, sono il filtro di quali notti lo
       sconto tocca. Chi entra di giovedì e resta una settimana ha
       comunque le sue notti da domenica a mercoledì. */

    var attesa = giorniTra(oggi, checkIn);
    if (p.arrivoEntro !== null && attesa > p.arrivoEntro) return false;
    if (p.anticipoMin !== null && attesa < p.anticipoMin) return false;

    if (p.prenotabileDal && key(oggi) < key(p.prenotabileDal)) return false;
    if (p.prenotabileAl  && key(oggi) > key(p.prenotabileAl))  return false;

    return true;
}

/* Quali notti di questo soggiorno la promo può scontare. Si guarda
   notte per notte, non il soggiorno in blocco: dentro la finestra
   dell'offerta, del giorno giusto della settimana, e non di festa
   quando la festa non ammette promo.

   È il motivo per cui due settimane di fila, una dentro l'offerta
   e una fuori, pagano prezzi diversi — e giustamente. */
function nottiScontabili(p, notti) {
    var out = [];
    notti.forEach(function (n, i) {
        if (p.dal && key(n.date) < key(p.dal)) return;
        if (p.al  && key(n.date) > key(p.al))  return;
        if (p.giorniNotte && p.giorniNotte.indexOf(n.date.getDay()) === -1) return;
        var f = festivitaDi(n.date);
        if (f && !f.promoAmmesse) return;
        out.push(i);
    });
    return out;
}

/* Quanto fa risparmiare, e su quali notti. Due modi possibili:
   una percentuale su tutte le notti buone, oppure una notte in
   regalo ogni N — e in regalo va la più economica del blocco,
   così il conto non dipende dall'ordine in cui capitano. */
function effettoPromo(p, notti) {
    var idx = nottiScontabili(p, notti);
    if (!idx.length) return null;

    var tagli = {}, risparmio = 0;

    if (p.sconto) {
        idx.forEach(function (i) {
            var t = notti[i].prezzo * (p.sconto / 100);
            tagli[i] = t; risparmio += t;
        });
    } else if (p.gratisOgni) {
        for (var b = 0; b + p.gratisOgni <= idx.length; b += p.gratisOgni) {
            var blocco = idx.slice(b, b + p.gratisOgni);
            var piuBassa = blocco[0];
            blocco.forEach(function (i) { if (notti[i].prezzo < notti[piuBassa].prezzo) piuBassa = i; });
            tagli[piuBassa] = notti[piuBassa].prezzo;
            risparmio += notti[piuBassa].prezzo;
        }
    }

    if (risparmio <= 0) return null;
    return { promo: p, tagli: tagli, risparmio: risparmio, notti: Object.keys(tagli).length };
}

/* Le promo non si sommano: si sceglie quella che lascia più soldi
   in tasca al cliente. */
function migliorPromo(notti, checkIn, nights, room) {
    if (!haListino()) return null;
    var migliore = null;
    S.listino.promo.forEach(function (p) {
        if (!promoVale(p, checkIn, nights, room)) return;
        var e = effettoPromo(p, notti);
        if (e && (!migliore || e.risparmio > migliore.risparmio)) migliore = e;
    });
    return migliore;
}

/* I nomi che Giacomo può scrivere nella colonna "icona" del
   foglio, tradotti in Font Awesome una volta sola. Un nome che
   qui non c'è non è un errore: resta l'etichetta, senza icona. */
var ICONE = {
    percentuale: 'fa-percent',
    fulmine:     'fa-bolt',
    clessidra:   'fa-hourglass-half',
    calendario:  'fa-calendar-days',
    luna:        'fa-moon',
    foglia:      'fa-leaf',
    regalo:      'fa-gift',
    cuore:       'fa-heart',
    stella:      'fa-star'
};

/* Rifà un preventivo con un'altra partenza o un'altra tariffa,
   sapendo se è di una camera sola o di quelle della home. */
function rifai(q, checkOut, piano) {
    return q.camere ? quoteCamere(q.camere, q.checkIn, checkOut, piano)
                    : quoteFor(q.checkIn, checkOut, q.guests, piano);
}

/* Il preventivo di una o più camere della home. Una camera per
   volta, con lo stesso motore; poi si sommano le cifre già
   arrotondate, così il totale è la somma di quello che si legge
   nelle schede. null se in quelle date una camera è presa. */
function quoteCamere(camere, checkIn, checkOut, piano) {
    var mia = S.room, tutti = [], ok = true;
    camere.forEach(function (c) {
        S.room = c.room;
        for (var d = new Date(checkIn); key(d) < key(checkOut); d = addDays(d, 1)) {
            if (statoDi(c.room, d) !== 'libera') { ok = false; break; }
        }
        if (ok) tutti.push(quoteFor(checkIn, checkOut, ospitiIn(c), piano));
    });
    S.room = mia;
    if (!ok || !tutti.length || tutti.indexOf(null) !== -1) return null;

    var r = {}, k;
    for (k in tutti[0]) r[k] = tutti[0][k];
    r.camere = camere;
    r.singoli = tutti;
    if (tutti.length === 1) return r;

    r.guests = S.guests;
    if (tutti.some(function (x) { return x.total === null; })) {
        r.total = r.room = r.cityTax = null;
        r.promo = null; r.piano = null; r.perNight = [];
        return r;
    }
    function somma(f) { return tutti.reduce(function (a, x) { return a + f(x); }, 0); }
    r.room       = somma(function (x) { return x.room; });
    r.cityTax    = somma(function (x) { return x.cityTax; });
    r.total      = r.room + r.cityTax;
    r.risparmio  = somma(function (x) { return x.risparmio; });
    r.pianoExtra = somma(function (x) { return x.pianoExtra; });
    r.perNight = tutti[0].perNight.map(function (n, i) {
        return { date: n.date,
                 price: somma(function (x) { return x.perNight[i].price; }),
                 scontata: tutti.some(function (x) { return x.perNight[i].scontata; }) };
    });
    var nomi = [], conPromo = tutti.filter(function (x) { return x.promo; });
    conPromo.forEach(function (x) {
        var n = x.promo.etichetta || x.promo.nome;
        if (nomi.indexOf(n) === -1) nomi.push(n);
    });
    r.promo = conPromo.length ? { etichetta: nomi.join(' + '), icona: conPromo[0].promo.icona } : null;
    r.pienoSenzaPromo = r.promo ? r.room + r.risparmio : null;
    if (tutti.some(function (x) { return (x.piano && x.piano.id) !== (r.piano && r.piano.id); })) r.piano = null;
    return r;
}

/* ---- il preventivo ---- */

/* ---- le tariffe fra cui si sceglie ----

   Una sola regola conta davvero: la tariffa predefinita non si
   nasconde mai. È il prezzo del soggiorno, e un widget senza
   prezzo non riceve richieste. Tutte le altre devono guadagnarsi
   il posto, e se non lo fanno spariscono in silenzio — un'opzione
   che non si può onorare è peggio di un'opzione in meno. */

function piani() { return (S.listino && S.listino.piani) || []; }

function pianoPredefinito() {
    var l = piani();
    for (var i = 0; i < l.length; i++) if (l[i].predefinito) return l[i];
    return null;
}

/* Quanti giorni mancano all'arrivo, contati da oggi a mezzanotte:
   è così che si legge "prenotabile almeno 30 giorni prima". */
function giorniAllArrivo(checkIn) {
    return giorniTra(oggiARiomaggiore(), midnight(checkIn));
}

function pianoAmmesso(p, checkIn, nights, haPromo) {
    if (p.predefinito) return true;
    if (p.anticipoGiorni && giorniAllArrivo(checkIn) < p.anticipoGiorni) return false;
    if (p.minNotti && nights < p.minNotti) return false;
    if (haPromo && !p.cumulabilePromo) return false;
    return true;
}

function pianiPer(checkIn, nights, haPromo) {
    return piani().filter(function (p) {
        return pianoAmmesso(p, checkIn, nights, haPromo);
    });
}

/* La tariffa da applicare: quella scelta se su queste date vale
   ancora, altrimenti la predefinita. Chi sceglie la non
   rimborsabile e poi sposta l'arrivo a fra una settimana non resta
   con un prezzo che non gli spetta più. */
function pianoPer(checkIn, nights, haPromo) {
    var l = pianiPer(checkIn, nights, haPromo), i;
    for (i = 0; i < l.length; i++) if (l[i].id === S.piano) return l[i];
    for (i = 0; i < l.length; i++) if (l[i].predefinito) return l[i];
    return l[0] || null;
}

function nomePiano(p) { return (p && (p.nome[S.lang] || p.nome.it)) || ''; }
/* Il foglio apre la non rimborsabile con "Prezzo più basso;": lo dice
   già il −10% nel nome, quindi qui resta solo la condizione. */
function condizioniPiano(p) {
    var c = (p && (p.condizioni[S.lang] || p.condizioni.it)) || '';
    c = c.replace(/^\s*(prezzo più basso|lowest price|prix le plus bas|günstigster preis|precio más bajo)\s*[;,.]\s*/i, '');
    return c.charAt(0).toUpperCase() + c.slice(1);
}

function quoteFor(checkIn, checkOut, guests, pianoForzato) {
    var nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) return null;

    var senzaPrezzo = {
        checkIn: checkIn, checkOut: checkOut, nights: nights, guests: guests,
        room: null, cityTax: null, total: null, perNight: [],
        promo: null, risparmio: 0, pienoSenzaPromo: null,
        piano: null, pianoExtra: 0
    };

    /* 1 e 2 — prezzo del periodo, poi festivo oppure weekend */
    var notti = [], cur = new Date(checkIn);
    for (var i = 0; i < nights; i++) {
        var p = prezzoNotte(cur, S.room);
        if (p === null) return senzaPrezzo;         /* una notte senza listino basta */
        notti.push({ date: new Date(cur), prezzo: p });
        cur = addDays(cur, 1);
    }

    /* 3 — una promozione sola, la più conveniente */
    var eff = migliorPromo(notti, checkIn, nights, S.room);

    /* La tariffa viene dopo la promozione perché può dipenderne:
       una tariffa non cumulabile sparisce quando lo sconto c'è. */
    var piano = (pianoForzato !== undefined)
        ? pianoForzato
        : pianoPer(checkIn, nights, !!eff);

    var imp = impo();
    var orfana = imp.nottiOrfane && nights < minNottiPer(checkIn);

    var room = 0, pieno = 0, perNight = [];
    notti.forEach(function (n, i) {
        var pienoNotte = n.prezzo;
        var p = n.prezzo - (eff && eff.tagli[i] ? eff.tagli[i] : 0);

        /* 4 — uso singolo */
        if (guests === 1 && imp.scontoUsoSingolo) {
            var f = 1 - imp.scontoUsoSingolo / 100;
            p *= f; pienoNotte *= f;
        }
        /* 5 — notte singola */
        if (nights === 1 && !orfana && imp.maggNotteSingola) {
            var g = 1 + imp.maggNotteSingola / 100;
            p *= g; pienoNotte *= g;
        }

        /* 6 — la tariffa scelta, in percentuale sulla notte. Va
           prima dell'arrotondamento, o le righe del dettaglio non
           sommerebbero più il totale. Tocca anche il prezzo pieno
           barrato: le due cifre devono parlare della stessa
           tariffa, altrimenti il risparmio mostrato sarebbe un
           misto fra lo sconto dell'offerta e quello del piano. */
        if (piano && piano.variazione) {
            var k = 1 + piano.variazione / 100;
            p *= k; pienoNotte *= k;
        }

        /* 7 — all'euro notte per notte, così le righe del dettaglio
           sommate danno esattamente il totale mostrato. */
        p = Math.round(p);
        room += p;
        pieno += Math.round(pienoNotte);
        perNight.push({ date: n.date, price: p, scontata: !!(eff && eff.tagli[i]) });
    });

    /* Supplementi fissi della tariffa: non si possono spalmare
       sulle notti senza sporcare le righe, quindi restano una voce
       a sé — mostrata nel dettaglio, così il conto torna a vista. */
    var pianoExtra = 0;
    if (piano) {
        pianoExtra = Math.round(piano.supplSoggiorno) +
                     Math.round(piano.supplPersonaNotte * guests * nights);
        room  += pianoExtra;
        pieno += pianoExtra;
    }

    var taxNights = imp.tassaMaxNotti ? Math.min(nights, imp.tassaMaxNotti) : nights;
    var cityTax   = Math.round(imp.tassaPersona * guests * taxNights);

    return {
        checkIn: checkIn, checkOut: checkOut, nights: nights, guests: guests,
        room: room, cityTax: cityTax, total: room + cityTax, perNight: perNight,
        promo: eff ? eff.promo : null,
        risparmio: eff ? (pieno - room) : 0,
        piano: piano, pianoExtra: pianoExtra,
        /* Senza promo, la stessa camera quanto sarebbe costata.
           Tassa esclusa come il totale mostrato, altrimenti il
           barrato e la cifra accanto parlerebbero di due cose
           diverse e il risparmio non tornerebbe. */
        pienoSenzaPromo: eff ? pieno : null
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
        q.nights + ' ' + nightWord(q.nights) + ' · ' + contaOspiti(q.guests),
        '',
        /* Senza listino la riga del totale sparisce: meglio una riga
           in meno che una cifra campata in aria. */
        righeConto(q).join('\n') || null,
        /* L'offerta va scritta: Giacomo deve sapere quale prezzo
           ha visto il cliente, o risponderebbe con un altro. */
        q.promo ? (t.msgOffer + ': ' + (q.promo.etichetta || q.promo.nome)) : null,
        /* La tariffa si scrive solo quando non è quella di sempre.
           Una richiesta senza questa riga è alla flessibile: così
           la riga, quando c'è, vuol dire qualcosa, e Giacomo sa
           subito di avere davanti una non rimborsabile invece di
           leggere ogni volta la stessa frase. */
        (q.piano && !q.piano.predefinito) ? (t.msgPlan + ': ' + nomePiano(q.piano)) : null,
        q.total === null ? null : '',
        t.msgAsk
    ].filter(function (r) { return r !== null; }).join('\n');
}

function buildSubject(q) {
    return S.t.msgSubject + ' · ' + S.roomName + ' · ' +
           dateShort(q.checkIn) + ' – ' + dateShort(q.checkOut) + ' · ' +
           contaOspiti(q.guests);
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
    var d = oggiARiomaggiore();
    for (var i = 0; i < 800; i++) {
        if (!disableRule(d)) return d;
        d = addDays(d, 1);
    }
    return oggiARiomaggiore();
}

/* Il calendario non sa quali notti siano già prese: conferma
   Giacomo rispondendo. Qui si chiudono i giorni in cui la
   struttura non apre, dove un prezzo non esisterebbe, e quelli
   da cui non partirebbe nessun soggiorno valido: se il soggiorno
   minimo è di due notti e dopodomani siamo chiusi, oggi non è un
   arrivo, è un vicolo cieco. Meglio spegnerlo subito che farlo
   cliccare per poi dire di no. */
function disableRule(date) {
    var d = midnight(date);
    if (nonPrenotabile(d)) return true;
    var min = minNottiPer(d);
    for (var i = 1; i < min; i++) {
        if (nonPrenotabile(addDays(d, i))) return true;
    }
    return false;
}

var dueMesi = window.matchMedia('(min-width: 760px)');

function buildCalendar(host) {
    var input = el('input', 'bw-fp-input');
    input.type = 'text';
    input.setAttribute('aria-label', S.t.pickDates);
    input.setAttribute('tabindex', '-1');
    host.appendChild(input);

    var fpLocale = (S.lang === 'en') ? 'default'
                 : (window.flatpickr && flatpickr.l10ns && flatpickr.l10ns[S.lang]) ? S.lang : 'default';

    S.fp = flatpickr(input, {
        inline: true,
        mode: 'range',
        /* Il primo giorno prenotabile, non oggi: svuotando le date flatpickr torna al
           mese di minDate, e d'inverno si finiva a dicembre, tutto spento. */
        minDate: firstBookableDate(),
        /* Un mese solo, sempre, anche su schermo largo. Con due
           mesi affiancati la griglia di destra confonde — una data
           del mese dopo sembra appartenere a quello prima — e
           flatpickr vi applica regole diverse. Meglio un mese ben
           leggibile, più il salto rapido dal nome del mese. */
        /* In home il calendario sta in una finestra larga, con due
           mesi: lì flatpickr nasconde da solo i giorni del mese
           vicino e la confusione non c'è. Sul telefono resta uno. */
        showMonths: S.confronto && dueMesi.matches ? 2 : 1,
        monthSelectorType: 'static',
        /* Scelta la partenza, flatpickr "chiude" il calendario e
           per farlo rimette il fuoco sul suo campo nascosto, che
           sta in cima al widget: il browser ci salta sopra e la
           pagina torna indietro proprio nel momento in cui l'ospite
           sta leggendo il prezzo. Qui il calendario è sempre
           aperto, quindi non c'è niente da chiudere. */
        closeOnSelect: false,
        locale: fpLocale,
        disable: [disableRule],
        onDayCreate: function (sel, str, inst, dayElem) {
            var d = dayElem.dateObj;
            if (!d) return;
            if (nonPrenotabile(d)) {
                /* Tre modi di essere chiusi, tre segni diversi: non
                   apriamo affatto, la notte è di un altro ospite,
                   l'abbiamo chiusa noi. Chi guarda il calendario
                   capisce se vale la pena insistere con una mail. */
                if (fuoriStagione(d)) {
                    dayElem.classList.add('bw-offseason');
                } else {
                    var st = statoNotte(d);
                    dayElem.classList.add(st === 'chiusura' ? 'bw-chiusa' : 'bw-occupata');
                    dayElem.setAttribute('aria-label',
                        (st === 'chiusura' ? S.t.legClosed : S.t.legBusy) + ' — ' + dateShort(d));
                }
                /* La partenza può cadere sul primo giorno chiuso:
                   l'ultima notte si paga e la mattina dopo si esce.
                   flatpickr non segna i giorni spenti, nemmeno se
                   sono la partenza scelta, e il calendario farebbe
                   finire il soggiorno un giorno prima di quello
                   scritto nei campi. */
                if (sel.length === 2 && key(midnight(d)) === key(midnight(sel[1]))) {
                    dayElem.classList.add('bw-exit');
                }
                return;
            }

            /* Scelto l'arrivo, le partenze che non arrivano al
               soggiorno minimo si vedono smorzate. Restano
               cliccabili — spegnerle bloccherebbe tutto il
               calendario — ma si capisce in anticipo che da lì la
               partenza scivolerà avanti. */
            if (sel.length === 1) {
                var a0 = midnight(sel[0]), x0 = midnight(d);
                if (key(x0) > key(a0)) {
                    /* Non basta guardare le prime notti: una data con
                       restrizione più avanti allunga il minimo anche
                       da qui, e quella partenza non è valida pur
                       stando oltre il minimo dell'arrivo. */
                    var quante = nightsBetween(a0, x0);
                    if (quante < minDaQui(a0, quante)) dayElem.classList.add('bw-short');
                }
            }

        },
        onChange: onDatesChange,
        onMonthChange: segnaMese,
        onYearChange: segnaMese
    });

    /* flatpickr colora il periodo fino al giorno sotto il mouse. Ma se
       dopo il clic il calendario si sposta di una riga, o si tocca con
       il dito, quel giorno non l'ha indicato nessuno: sembrava già
       scelta una partenza a una settimana. Vale solo un mouse che si
       è mosso davvero. */
    var clic = null, colMouse = window.matchMedia('(hover: hover)');
    host.addEventListener('click', function (e) { clic = [e.clientX, e.clientY]; }, true);
    host.addEventListener('mouseover', function (e) {
        if (colMouse.matches && (!clic || Math.abs(e.clientX - clic[0]) + Math.abs(e.clientY - clic[1]) > 8)) {
            clic = null;
            return;
        }
        e.stopPropagation();
    }, true);

    /* Si apre sul primo mese con date prenotabili */
    S.fp.jumpToDate(firstBookableDate(), true);

    /* In home i mesi stanno già in fila sopra il calendario. */
    if (!S.confronto) buildMonthJump(host);

    host.addEventListener('click', function onFirst() {
        track('calendar_touch');
        host.removeEventListener('click', onFirst);
    }, { once: true });
}

/* ---- salto rapido da un mese all'altro ---- */

function monthLabel(d) {
    try {
        return new Intl.DateTimeFormat(S.locale, { month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return (d.getMonth() + 1) + '/' + d.getFullYear(); }
}

/* I mesi che hanno almeno un giorno prenotabile ancora davanti.
   Elencare dodici mesi qualsiasi sarebbe peggio di niente: chi
   sceglie febbraio trova un muro grigio. Senza listino non si sa
   niente, e allora si offrono i prossimi dodici. */
function mesiPrenotabili() {
    var oggi = oggiARiomaggiore(), out = [], visti = {}, i;
    if (!haListino()) {
        for (i = 0; i < 12; i++) out.push(new Date(oggi.getFullYear(), oggi.getMonth() + i, 1));
        return out;
    }
    S.listino.tariffe.forEach(function (t) {
        var d = new Date(t.dal.getFullYear(), t.dal.getMonth(), 1);
        var fine = new Date(t.al.getFullYear(), t.al.getMonth(), 1);
        while (d <= fine) {
            var k = d.getFullYear() + '-' + d.getMonth();
            var ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0);
            if (!visti[k] && key(ultimo) >= key(oggi)) { visti[k] = true; out.push(new Date(d)); }
            d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        }
    });
    out.sort(function (a, b) { return a - b; });
    return out;
}

/* Il nome del mese diventa un pulsante: aprendolo si vede tutta la
   stagione in un colpo e ci si sposta con un tocco, invece di
   premere la freccia sei volte. */
function buildMonthJump(host) {
    var testata = host.querySelector('.flatpickr-current-month');
    if (!testata) return;

    testata.setAttribute('role', 'button');
    testata.setAttribute('tabindex', '0');
    testata.setAttribute('aria-expanded', 'false');
    testata.setAttribute('aria-controls', 'bw-months');
    testata.setAttribute('aria-label', S.t.pickMonth);
    testata.classList.add('bw-month-button');

    var pannello = el('div', 'bw-months');
    pannello.id = 'bw-months';
    pannello.hidden = true;
    host.appendChild(pannello);

    function chiudi() {
        pannello.hidden = true;
        testata.setAttribute('aria-expanded', 'false');
    }
    function apri() {
        pannello.innerHTML = '';
        var mesi = mesiPrenotabili();
        if (!mesi.length) return;
        var corrente = new Date(S.fp.currentYear, S.fp.currentMonth, 1);
        mesi.forEach(function (m) {
            var b = el('button', 'bw-month-opt', monthLabel(m));
            b.type = 'button';
            if (m.getFullYear() === corrente.getFullYear() && m.getMonth() === corrente.getMonth()) {
                b.classList.add('is-on');
                b.setAttribute('aria-current', 'true');
            }
            b.addEventListener('click', function () {
                S.fp.jumpToDate(m, true);
                chiudi();
                testata.focus();
                track('month_jump');
            });
            pannello.appendChild(b);
        });
        /* Il pannello si apre sotto la barra del mese, non sopra:
           così il nome resta visibile e un secondo tocco lì lo
           richiude, che è il gesto che viene in mente per primo. */
        var barra = host.querySelector('.flatpickr-months');
        if (barra) {
            pannello.style.top = Math.round(
                barra.getBoundingClientRect().bottom - host.getBoundingClientRect().top) + 'px';
        }
        pannello.hidden = false;
        testata.setAttribute('aria-expanded', 'true');
        var primo = pannello.querySelector('.is-on') || pannello.firstChild;
        if (primo) primo.focus();
    }

    testata.addEventListener('click', function (e) {
        /* Dentro la testata flatpickr tiene anche le frecce
           dell'anno: un clic lì è suo, non mio. */
        if (e.target.closest && e.target.closest('.numInputWrapper')) return;
        e.preventDefault();
        e.stopPropagation();
        if (pannello.hidden) apri(); else chiudi();
    });
    testata.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (pannello.hidden) apri(); else chiudi(); }
    });
    host.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !pannello.hidden) { chiudi(); testata.focus(); }
    });
    /* Un tocco fuori lo richiude: su telefono è il gesto che
       viene naturale, più che cercare una X. */
    document.addEventListener('click', function (e) {
        if (pannello.hidden) return;
        if (!pannello.contains(e.target) && !testata.contains(e.target)) chiudi();
    });
}

/* Ogni volta che gli si tocca maxDate, flatpickr si riporta da solo
   sul mese dell'ultima data scelta. Da quando i giorni del mese
   vicino si vedono nella stessa griglia, questo fa un danno: scegli
   la partenza il 1° novembre guardando ottobre, e il calendario ti
   porta via ottobre da sotto gli occhi. Qui il mese resta quello che
   l'ospite stava guardando. */
function tenendoIlMese(fn) {
    if (!S.fp) return fn();
    var m = S.fp.currentMonth, y = S.fp.currentYear;
    fn();
    if (S.fp.currentMonth !== m || S.fp.currentYear !== y) {
        S.fp.jumpToDate(new Date(y, m, 1), true);
    }
}

/* Apre un periodo intero che la regola normale terrebbe chiuso.
   Serve quando le date arrivano dai campi scritti a mano: la
   regola degli arrivi scarterebbe una partenza legittima come
   l'ultimo giorno di stagione, e flatpickr rifiuterebbe il
   periodo senza dire niente. */
function allowRange(a, b) {
    var ka = key(a), kb = key(b);
    tenendoIlMese(function () { S.fp.set('maxDate', null); });
    S.fp.set('disable', [function (date) {
        var d = midnight(date);
        var k = key(d);
        if (k >= ka && k <= kb) return false;
        return disableRule(d);
    }]);
}

/* Dopo l'arrivo il calendario cambia mestiere: non sceglie più
   un arrivo ma una partenza. Si ferma alla prima notte non
   prenotabile e lascia aperti tutti i giorni fino a lì — fine
   stagione compresa, perché l'ultima notte si paga e la mattina
   dopo si esce. I giorni prima dell'arrivo restano cliccabili,
   altrimenti non si potrebbe ricominciare da capo.

   Fra l'arrivo e la partenza non ci può essere nemmeno un giorno
   spento. flatpickr, quando passi col mouse, guarda se nel tratto
   c'è un giorno disabilitato: se lo trova marca "notAllowed"
   tutto quello che viene dopo, e il clic non arriva più. Spegnere
   le notti sotto il minimo bloccava quindi l'intero calendario.
   Il minimo si fa rispettare spostando la partenza, in
   onDatesChange, non chiudendo giorni qui in mezzo. */
function capRangeAfter(start) {
    var limite = null;
    var d = addDays(start, 1);
    for (var i = 0; i < 400; i++) {
        if (nonPrenotabile(d)) { limite = d; break; }
        d = addDays(d, 1);
    }
    S.limite = limite;
    var kStart = key(start);
    var kLim = limite ? key(limite) : null;

    tenendoIlMese(function () { S.fp.set('maxDate', limite ? limite : null); });
    S.fp.set('disable', [function (date) {
        var x = midnight(date);
        var k = key(x);
        if (k <= kStart) return disableRule(x);
        if (kLim !== null && k > kLim) return true;
        return false;
    }]);
}
function uncapRange() {
    S.limite = null;
    tenendoIlMese(function () { S.fp.set('maxDate', null); });
    S.fp.set('disable', [disableRule]);
}

/* Ricomincia la scelta da questo arrivo, senza far rimbalzare un
   altro onChange addosso a quello in corso. */
function ricominciaDa(d) {
    S.applying = true;
    S.fp.setDate([d], false);
    S.applying = false;
    S.primaScelta = d;
    capRangeAfter(d);
    S.quote = null;
    renderQuote();
    syncManualFields(true);
    renderPasso();
}

function onDatesChange(selected) {
    if (selected.length === 0) {
        uncapRange();
        S.primaScelta = null;
        S.quote = null;
        renderQuote();
        syncManualFields(true);
        renderPasso();
        return;
    }
    if (selected.length === 1) {
        var primo = midnight(selected[0]);
        S.primaScelta = primo;
        capRangeAfter(primo);
        S.quote = null;
        renderQuote();
        syncManualFields(true);
        renderPasso();
        track('checkin', { date: primo.toISOString().slice(0, 10) });
        return;
    }

    var a = midnight(selected[0]);
    var b = midnight(selected[1]);

    /* Stesso giorno: estendo al soggiorno minimo, che per
       costruzione è prenotabile — la regola degli arrivi non
       avrebbe lasciato cliccare questo giorno, altrimenti. */
    if (key(a) === key(b)) {
        b = addDays(a, minNottiPer(a));
        S.fp.setDate([a, b], false);
    }

    /* Secondo clic prima del primo: il soggiorno non si gira al
       contrario. Chi torna indietro sta cambiando idea sull'arrivo,
       non scegliendo la partenza — e lasciando fare al calendario
       si scavalcherebbe anche il soggiorno minimo, perché il
       controllo guarda solo in avanti. Quindi si riparte da qui. */
    else if (!S.applying && S.primaScelta && key(a) !== key(S.primaScelta)) {
        track('checkin', { date: a.toISOString().slice(0, 10) });
        ricominciaDa(a);
        return;
    }

    /* Partenza troppo vicina: si sposta in avanti invece di essere
       rifiutata. Un calendario che non reagisce al clic sembra
       rotto. La correzione non si commenta più: la riga sotto i
       campi era la frase di troppo, su un telefono dove ogni riga
       si paga in scorrimento. Il calendario mostra le notti prese,
       i campi si riempiono e il totale dice quante sono — chi
       guarda vede cos'è successo, senza doverlo leggere. */
    var minNotti = minDaQui(a, nightsBetween(a, b));
    if (nightsBetween(a, b) < minNotti) {
        b = addDays(a, minNotti);
        S.applying = true;
        S.fp.setDate([a, b], false);
        S.applying = false;
    }

    uncapRange();
    S.quote = quoteFor(a, b, S.guests);
    renderQuote();
    syncManualFields(true);
    renderPasso();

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
/* Per i link fra le due camere. Costruita a mano e non con
   toISOString, che passa per il fuso di Greenwich e in Italia
   d'estate sposta la data al giorno prima. */
function fmtISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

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
        var today = oggiARiomaggiore();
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

/* Il periodo prenotabile non sono più dei mesi, ma la prima e
   l'ultima data che il foglio copre. */
function seasonText() {
    if (!haListino()) return S.t.errSeason.replace('{from}', '—').replace('{to}', '—');
    var dal = null, al = null;
    S.listino.tariffe.forEach(function (t) {
        if (!dal || key(t.dal) < key(dal)) dal = t.dal;
        if (!al  || key(t.al)  > key(al))  al  = t.al;
    });
    return S.t.errSeason.replace('{from}', dateFull(dal)).replace('{to}', dateFull(al));
}

/* Il soggiorno minimo detto nella lingua giusta, al singolare o
   al plurale come si deve. */
function minText(n) {
    return S.t.errMin.replace('{n}', String(n)).replace('{nights}', nightWord(n));
}

/* Il 3 gennaio 2027 è una domenica: da lì i sette nomi escono
   nella lingua della pagina senza tabelle da tradurre a mano. */
var DOMENICA = new Date(2027, 0, 3);

/* Senza ritoccare le maiuscole: in italiano, francese e spagnolo
   i giorni vanno minuscoli dentro la frase, in tedesco e inglese
   no. Ogni lingua sa già come si scrive il proprio venerdì. */
function nomeGiorno(g) {
    return new Intl.DateTimeFormat(S.locale, { weekday: 'long' }).format(addDays(DOMENICA, g));
}

/* I giorni in cui una notte sola non si vende, scritti per esteso.
   Vengono dal foglio: cambiando notte_singola_giorni cambia anche
   la frase, senza toccare il codice. */
function giorniSenzaSingola() {
    var ammessi = impo().notteSingolaGiorni, nomi = [];
    [1, 2, 3, 4, 5, 6, 0].forEach(function (g) {        /* lunedì -> domenica */
        if (ammessi.indexOf(g) === -1) nomi.push(nomeGiorno(g));
    });
    if (!nomi.length) return '';
    var s;
    try {
        s = new Intl.ListFormat(S.locale, { type: 'conjunction' }).format(nomi);
    } catch (e) { s = nomi.join(', '); }
    /* La maiuscola la prende solo la frase, non ogni nome. */
    return s.charAt(0).toUpperCase() + s.slice(1);
}

/* Perché da qui non si parte per una notte sola. Quando il motivo
   è il giorno della settimana lo si dice — "Venerdì e sabato:
   minimo 2 notti" si capisce e si ricorda. Quando è una festività
   o un periodo chiuso resta il minimo nudo: spiegare che è Pasqua
   a chi ha appena scelto Pasqua non aggiunge niente. */
/* Quale notte del soggiorno pretende questo minimo. Se è l'arrivo
   non serve dirlo — chi ha scelto Pasqua sa di aver scelto Pasqua
   — ma se è una notte più avanti sì: altrimenti "minimo 3 notti"
   su un 25 marzo che ne chiederebbe una sembra un errore. */
function notteChePretende(checkIn, n) {
    var d = checkIn;
    for (var i = 0; i < n; i++) {
        if (minScritto(d) >= n) return d;
        d = addDays(d, 1);
    }
    return null;
}

function minMessage(checkIn, n) {
    var pretende = notteChePretende(checkIn, n);
    if (pretende && key(pretende) !== key(checkIn)) {
        return S.t.errMinDate.replace('{date}', dateShort(pretende))
                             .replace('{n}', String(n))
                             .replace('{nights}', nightWord(n));
    }
    if (n === 2 && minScritto(checkIn) <= 1 &&
        !festivitaDi(checkIn) && impo().notteSingolaGiorni.indexOf(checkIn.getDay()) === -1) {
        var g = giorniSenzaSingola();
        if (g) return S.t.errSingleDays.replace('{days}', g)
                                       .replace('{n}', String(n))
                                       .replace('{nights}', nightWord(n));
    }
    return minText(n);
}

/* Perché un singolo giorno non va bene come arrivo */
function dayProblem(d) {
    if (key(d) < key(oggiARiomaggiore())) return S.t.errPast;
    if (fuoriStagione(d)) return seasonText();
    if (occupata(d)) {
        return statoNotte(d) === 'chiusura' ? S.t.errClosedDay : S.t.errBusyDay;
    }
    /* Prenotabile ma senza spazio davanti: da qui il soggiorno
       minimo finirebbe oltre la chiusura. */
    if (disableRule(d)) return minMessage(d, minNottiPer(d));
    return null;
}

/* Perché un soggiorno intero non va bene: ogni notte, dall'arrivo
   alla sera prima della partenza, dev'essere in stagione, e le
   notti devono essere almeno quelle chieste dal listino. */
function rangeProblem(a, b) {
    var notti = nightsBetween(a, b);
    if (notti < 1) return S.t.errOrder;
    var cur = new Date(a);
    while (key(cur) < key(b)) {
        if (fuoriStagione(cur)) return seasonText();
        if (occupata(cur)) {
            return statoNotte(cur) === 'chiusura' ? S.t.errClosed : S.t.errBusy;
        }
        cur = addDays(cur, 1);
    }
    var min = minDaQui(a, notti);
    if (notti < min) return minMessage(a, min);
    return null;
}

function manualHint() { return document.getElementById('bw-manual-hint'); }

/* "Svuota" compare solo quando c'è qualcosa da svuotare */
function aggiornaSvuota() {
    var b = document.getElementById('bw-manual-clear');
    if (!b) return;
    b.hidden = !((S.inIn && S.inIn.value) || (S.inOut && S.inOut.value));
}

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

/* Sotto i campi resta una riga sola: il formato della data. Le
   spiegazioni che comparivano lì — il minimo di notti, il giorno
   che ne pretende tre — erano giuste ma non servivano a decidere,
   e su un telefono ogni riga in più allontana il pulsante.

   Quello che resta sono gli errori veri, e solo quando l'ospite ha
   scritto una data a mano: lì il campo diventa rosso e senza una
   frase non si capirebbe perché. Una data impossibile, un periodo
   fuori stagione o un soggiorno sotto il minimo si dicono ancora,
   perché l'alternativa è un campo che rifiuta in silenzio. */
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
        if (b) allowRange(a, b);
        else uncapRange();
        S.primaScelta = a;
        S.fp.setDate(b ? [a, b] : [a], true);
    }
    /* Una data fuori stagione o passata non porta in un mese tutto spento. */
    S.fp.jumpToDate(key(a) < key(oggiARiomaggiore()) || fuoriStagione(a) ? firstBookableDate() : a, true);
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
    aggiornaSvuota();
}

/* Compare solo con l'arrivo scelto e la partenza ancora no: è
   l'unico momento in cui serve. Dice cosa manca, fin dove si può
   andare quando c'è un limite, e offre la via d'uscita. */
function renderPasso() {
    renderFinestraConto();
    var box = document.getElementById('bw-passo');
    if (!box) return;
    var sel = (S.fp && S.fp.selectedDates) || [];
    box.innerHTML = '';
    if (sel.length !== 1) { box.hidden = true; return; }

    var t = S.t;
    var testo = el('span', 'bw-passo-testo', t.nowPickOut);
    /* I giorni smorzati subito dopo l'arrivo hanno un motivo: lo si
       dice qui, prima che qualcuno li tocchi e veda le notti
       allungarsi da sole. */
    var arrivo = midnight(sel[0]), minimo = minNottiPer(arrivo);
    box.appendChild(testo);

    var b = el('button', 'bw-passo-undo', t.changeIn);
    b.type = 'button';
    b.addEventListener('click', function () {
        track('cambia_arrivo');
        /* Svuotare riporta flatpickr sul mese di oggi: chi stava
           guardando maggio si ritroverebbe a dicembre, con il
           calendario che sembra essersi rotto. Il mese resta quello
           che aveva sotto gli occhi. */
        tenendoIlMese(function () { S.fp.clear(); });
        focusCalendar();
    });
    box.appendChild(b);
    if (minimo > 1) box.appendChild(el('span', 'bw-passo-min', minMessage(arrivo, minimo)));
    box.hidden = false;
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

    S.inIn = field('in', t.checkIn, 'next');

    /* Una freccia fra i due campi: si legge come un viaggio, non
       come due caselle da riempire a caso. */
    var freccia = el('span', 'bw-manual-arrow', '→');
    freccia.setAttribute('aria-hidden', 'true');
    row.appendChild(freccia);

    S.inOut = field('out', t.checkOut, 'done');
    wrap.appendChild(row);

    /* La riga sotto i campi fa due mestieri: ricorda il formato (o
       spiega un errore) e, quando c'è qualcosa da cancellare, offre
       il modo di ricominciare senza cancellare a mano cifra per
       cifra sul telefono. */
    var sotto = el('div', 'bw-manual-foot');

    var hint = el('p', 'bw-manual-hint');
    hint.id = 'bw-manual-hint';
    hint.setAttribute('role', 'status');
    hint.textContent = t.fmtLine;
    sotto.appendChild(hint);

    var svuota = el('button', 'bw-manual-clear', t.clearAll);
    svuota.type = 'button';
    svuota.id = 'bw-manual-clear';
    svuota.hidden = true;
    svuota.addEventListener('click', function () {
        S.applying = true;
        S.fp.clear();
        uncapRange();
        S.applying = false;
        S.primaScelta = null;
        S.inIn.value = '';
        S.inOut.value = '';
        S.quote = null;
        renderQuote();
        clearManualMarks();
        aggiornaSvuota();
        S.fp.jumpToDate(firstBookableDate(), true);
        S.inIn.focus();
        track('manual_clear');
    });
    sotto.appendChild(svuota);
    wrap.appendChild(sotto);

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
            aggiornaSvuota();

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
            /* Campo già pieno: toccandolo si seleziona tutto, così
               la prima cifra riscrive invece di non fare niente —
               il campo è lungo dieci caratteri e dieci ci sono
               già. Era il modo più facile per restare bloccati. */
            if (digitCount(inp.value) === 8) {
                setTimeout(function () { try { inp.select(); } catch (e) {} }, 0);
            }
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
    /* In home il titolo della pagina sta sopra le camere:
       è scritto nell'HTML e si conserva. */
    var titolo = S.confronto && root.querySelector('.apertura-testa');
    root.innerHTML = '';
    if (S.confronto) { buildShellHome(titolo); return; }

    /* La rassicurazione resta solo in fondo, attaccata al pulsante:
       lì serve, in cima era un cartello da saltare. */

    /* Calendario */
    var calWrap = el('div', 'bw-calendar');
    calWrap.setAttribute('role', 'group');
    calWrap.setAttribute('aria-label', t.pickDates);
    root.appendChild(calWrap);
    buildCalendar(calWrap);

    /* Scelto l'arrivo, il calendario cambia mestiere senza dirlo:
       sotto resta una riga che dice a che punto siamo e come
       tornare indietro. Senza, chi vuole spostare l'arrivo più
       avanti non ha strada — i giorni dopo il limite sono spenti,
       e cliccare prima dell'arrivo è un gesto che nessuno indovina. */
    var passo = el('div', 'bw-passo');
    passo.id = 'bw-passo';
    passo.hidden = true;
    root.appendChild(passo);

    /* Scrittura diretta delle date, per chi le sa già */
    buildManualEntry(root);

    root.appendChild(buildGuests());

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

function buildGuests() {
    var t = S.t;
    /* In home una tendina ferma su due: chi è in tre o quattro la
       apre e trova la richiesta per tutte e due le camere. */
    if (S.confronto) {
        var riga = el('label', 'bw-guests');
        riga.appendChild(el('span', 'bw-guests-label', t.guests));
        var tendina = el('select', 'bw-tendina');
        for (var k = 1; k <= 2 * S.confronto.length; k++) {
            var o = el('option', null, contaOspiti(k));
            o.value = k;
            tendina.appendChild(o);
        }
        tendina.value = S.guests;
        tendina.addEventListener('change', function () { setGuests(+tendina.value); });
        riga.appendChild(tendina);
        return riga;
    }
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
    return guestsRow;
}

/* ---- la home: una fascia, e il calendario in una finestra ----

   Nella fascia ci sono le date in grande, gli ospiti e un pulsante.
   Appena si arriva la fascia propone il primo soggiorno possibile:
   è solo una proposta, il prezzo compare quando l'ospite preme
   "Vedi i prezzi" o sceglie date sue. Il calendario è lo stesso
   delle pagine camera, con le stesse regole. */
function propostaDate() {
    var a = firstBookableDate();
    return [a, addDays(a, minNottiPer(a))];
}

function buildShellHome(titolo) {
    var t = S.t, root = S.root;

    var fascia = el('div', 'bw-fascia');
    /* La cornice del fuoco si vede solo se si sta usando la tastiera. */
    document.addEventListener('keydown', function () { document.documentElement.classList.add('con-tasti'); }, true);
    document.addEventListener('pointerdown', function () { document.documentElement.classList.remove('con-tasti'); }, true);

    var date = el('button', 'bw-fascia-date');
    date.type = 'button';
    date.id = 'bw-fascia-date';
    date.setAttribute('aria-haspopup', 'dialog');
    date.addEventListener('click', apriFinestra);
    fascia.appendChild(date);
    fascia.appendChild(buildGuests());

    var vai = el('button', 'bw-fascia-vai', t.vediPrezzi);
    vai.type = 'button';
    vai.addEventListener('click', function () {
        if (!S.quote) {
            var p = propostaDate();
            mettiDate(p[0], p[1]);
            onDatesChange([p[0], p[1]]);
        }
        mostraCamere();
    });
    fascia.appendChild(vai);
    if (titolo) root.appendChild(titolo);

    var quote = el('div', 'bw-quote');
    quote.id = 'bw-quote';
    quote.setAttribute('aria-live', 'polite');
    root.appendChild(quote);
    /* Sotto le camere; sul telefono il CSS la tiene in fondo allo
       schermo finché le camere non sono passate. */
    root.appendChild(fascia);

    buildFinestra();
    renderQuote();
}

/* Una data come su un foglio di calendario: numero grande, mese e
   giorno della settimana accanto. */
function pezzoData(d, etichetta) {
    function parte(o) {
        return new Intl.DateTimeFormat(S.locale, o).format(d).replace('.', '');
    }
    var box = el('span', 'bw-fd');
    box.appendChild(el('span', 'bw-fd-lab', etichetta));
    box.appendChild(el('span', 'bw-fd-num', String(d.getDate())));
    var lato = el('span', 'bw-fd-lato');
    lato.appendChild(el('strong', null, parte({ month: 'short' })));
    lato.appendChild(el('span', null, parte({ weekday: 'short' })));
    box.appendChild(lato);
    return box;
}

function renderFascia() {
    var b = document.getElementById('bw-fascia-date');
    if (!b) return;
    var p = S.quote ? [S.quote.checkIn, S.quote.checkOut] : propostaDate();
    b.innerHTML = '';
    b.appendChild(pezzoData(p[0], S.t.checkIn));
    b.appendChild(pezzoData(p[1], S.t.checkOut));
    b.setAttribute('aria-label', S.t.pickDates + ': ' + dateLong(p[0]) + ' – ' + dateLong(p[1]));
}

/* Porta sul calendario un periodo già controllato, senza far
   partire il conto. */
function mettiDate(a, b) {
    S.applying = true;
    allowRange(a, b);
    S.primaScelta = a;
    S.fp.setDate([a, b], false);
    S.fp.jumpToDate(a, true);
    uncapRange();
    S.applying = false;
}

function mostraCamere() {
    var c = document.getElementById('bw-quote');
    if (!c) return;
    var r = c.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= window.innerHeight) return;
    var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    S.box.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
}

function buildFinestra() {
    var t = S.t;
    var f = el('dialog', 'bw-finestra');
    f.setAttribute('aria-labelledby', 'bw-finestra-titolo');

    var testa = el('div', 'bw-finestra-testa');
    var h = el('strong', null, t.pickDates);
    h.id = 'bw-finestra-titolo';
    testa.appendChild(h);
    var x = el('button', 'bw-finestra-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', t.annulla);
    x.addEventListener('click', annullaFinestra);
    testa.appendChild(x);
    f.appendChild(testa);

    var corpo = el('div', 'bw-finestra-corpo');
    var mesi = el('div', 'bw-mesi');
    mesi.setAttribute('role', 'group');
    mesi.setAttribute('aria-label', t.pickMonth);
    mesiPrenotabili().forEach(function (m) {
        var b = el('button', 'bw-mese');
        b.type = 'button';
        b.setAttribute('data-mese', m.getFullYear() + '-' + m.getMonth());
        b.appendChild(el('span', null,
            new Intl.DateTimeFormat(S.locale, { month: 'short' }).format(m).replace('.', '')));
        b.appendChild(el('span', null, String(m.getFullYear())));
        b.addEventListener('click', function () {
            S.fp.jumpToDate(m, true);
            segnaMese();
            track('month_jump');
        });
        mesi.appendChild(b);
    });
    corpo.appendChild(mesi);

    var cal = el('div', 'bw-calendar');
    cal.setAttribute('role', 'group');
    cal.setAttribute('aria-label', t.pickDates);
    corpo.appendChild(cal);
    var passo = el('div', 'bw-passo');
    passo.id = 'bw-passo';
    passo.hidden = true;
    corpo.appendChild(passo);
    f.appendChild(corpo);

    var piede = el('div', 'bw-finestra-piede');
    var conto = el('span', 'bw-finestra-conto');
    conto.setAttribute('aria-live', 'polite');
    piede.appendChild(conto);
    var no = el('button', 'bw-finestra-no', t.annulla);
    no.type = 'button';
    no.addEventListener('click', annullaFinestra);
    piede.appendChild(no);
    var ok = el('button', 'bw-finestra-ok', t.fatto);
    ok.type = 'button';
    ok.addEventListener('click', function () {
        var sel = S.fp.selectedDates;
        if (sel.length !== 2) return;
        /* Confermata la proposta così com'era: il conto parte ora. */
        if (!S.quote) onDatesChange([sel[0], sel[1]]);
        chiudiFinestra();
        mostraCamere();
    });
    piede.appendChild(ok);
    f.appendChild(piede);

    /* Esc e il tocco fuori valgono "Annulla". */
    f.addEventListener('cancel', function (e) { e.preventDefault(); annullaFinestra(); });
    f.addEventListener('mousedown', function (e) { if (e.target === f) annullaFinestra(); });

    S.box.appendChild(f);
    S.finestra = f;
    S.finestraConto = conto;
    S.finestraOk = ok;
    buildCalendar(cal);

    var cambia = function () {
        tenendoIlMese(function () { S.fp.set('showMonths', dueMesi.matches ? 2 : 1); });
    };
    if (dueMesi.addEventListener) dueMesi.addEventListener('change', cambia);
}

function apriFinestra() {
    var f = S.finestra, q = S.quote;
    S.dateDiPrima = q ? [q.checkIn, q.checkOut] : null;
    var p = S.dateDiPrima || propostaDate();
    mettiDate(p[0], p[1]);
    renderPasso();
    /* I browser più vecchi non hanno showModal: si apre lo stesso,
       lo stile la tiene ferma al centro. */
    if (f.showModal) f.showModal(); else f.setAttribute('open', '');
    document.documentElement.classList.add('bw-finestra-aperta');
    segnaMese();
    track('finestra_date');
}

function chiudiFinestra() {
    var f = S.finestra;
    if (f.close) f.close(); else f.removeAttribute('open');
    document.documentElement.classList.remove('bw-finestra-aperta');
    var b = document.getElementById('bw-fascia-date');
    if (b) b.focus({ preventScroll: true });
}

/* Annullare rimette le date che c'erano prima di aprire. */
function annullaFinestra() {
    var p = S.dateDiPrima;
    if (p) {
        mettiDate(p[0], p[1]);
        S.quote = quoteFor(p[0], p[1], S.guests);
    } else {
        S.quote = null;
    }
    renderQuote();
    chiudiFinestra();
}

/* La fila dei mesi segue il calendario, frecce comprese. */
function segnaMese() {
    if (!S.finestra || !S.fp) return;
    var k = S.fp.currentYear + '-' + S.fp.currentMonth;
    var fila = S.finestra.querySelector('.bw-mesi');
    Array.prototype.forEach.call(fila.children, function (b) {
        var on = b.getAttribute('data-mese') === k;
        b.classList.toggle('is-on', on);
        if (on) {
            b.setAttribute('aria-current', 'true');
            fila.scrollLeft = b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2;
        } else {
            b.removeAttribute('aria-current');
        }
    });
}

function renderFinestraConto() {
    if (!S.finestra) return;
    var sel = (S.fp && S.fp.selectedDates) || [];
    S.finestraOk.disabled = sel.length !== 2;
    var n = sel.length === 2 ? nightsBetween(midnight(sel[0]), midnight(sel[1])) : 0;
    S.finestraConto.textContent = n
        ? dateShort(sel[0]) + ' – ' + dateShort(sel[1]) + ' · ' + n + ' ' + nightWord(n) : '';
}

function setGuests(n) {
    if (S.guests === n) return;
    S.guests = n;
    var tendina = S.root.querySelector('.bw-tendina');
    if (tendina) tendina.value = n;
    var btns = S.root.querySelectorAll('.bw-seg-btn');
    for (var i = 0; i < btns.length; i++) {
        var on = (i === n - 1);
        btns[i].classList.toggle('is-on', on);
        btns[i].setAttribute('aria-checked', String(on));
    }
    if (S.quote) {
        S.quote = quoteFor(S.quote.checkIn, S.quote.checkOut, n);
        renderQuote();
    } else if (S.confronto) renderQuote();
    track('guests', { guests: n });
}

function renderQuote() {
    var box = document.getElementById('bw-quote');
    if (!box) return;
    var t = S.t, q = S.quote;
    box.innerHTML = '';

    /* In home il preventivo non esiste: esistono due camere con due
       prezzi. Strada diversa a schermo, stesso motore sotto. */
    if (S.confronto) { renderConfronto(box); return; }

    if (!q) {
        /* Nessun doppione: il riquadro sparisce e resta solo
           l'invito a scegliere le date, nell'area azioni. */
        box.className = 'bw-quote is-empty';
        renderActions();
        renderSticky();
        return;
    }
    box.className = 'bw-quote';

    /* Le date non si ripetono qui. Erano già scritte due volte —
       nel calendario e nei due campi, a mezzo dito di distanza — e
       la terza copia costava quattro righe di scorrimento fra la
       scelta e il prezzo, che è l'unica cosa per cui si arriva fin
       qui. Anche "Cambia date" se ne va con loro: faceva esattamente
       quello che fa "Svuota" accanto ai campi, due centimetri
       sopra. */

    corpoPreventivo(box, q, 'camera');
    renderActions();
    renderSticky();
}

/* Il preventivo com'è scritto ovunque: nella pagina della camera,
   nelle schede della home e per le due camere insieme. Un codice
   solo, così le cifre non possono raccontare due storie. "chiave"
   distingue i preventivi che stanno nella stessa pagina. */
function etichettaPrezzo(q) {
    return q.camere && q.camere.length > 1 ? S.t.prezzoDue : S.t.prezzo;
}

/* Il conto: prezzo, tassa di soggiorno, totale. La tassa non è della
   struttura e si paga sul posto: ha la sua riga e lo dice, ma il
   totale la comprende, così nessuno la scopre all'arrivo. */
var tassaN = 0;
/* "Tassa di soggiorno" con la spiegazione: col mouse basta passarci
   sopra, sul telefono si tocca. Cifre dal foglio. */
function spiegaTassa() {
    var t = PAGA[S.lang], imp = (S.listino && S.listino.impostazioni) || {};
    if (!(imp.tassaPersona > 0)) return S.t.cityTax;
    var cifra = new Intl.NumberFormat(S.locale, { style: 'currency', currency: 'EUR',
        minimumFractionDigits: imp.tassaPersona % 1 ? 2 : 0 }).format(imp.tassaPersona);
    var box = el('span', 'bw-spiega'), b = el('button', 'bw-spiega-nome', S.t.cityTax);
    b.type = 'button';
    var nota = el('span', 'bw-spiega-testo', t.tassaCome.replace('{n}', cifra) +
        (imp.tassaMaxNotti ? ', ' + t.tassaMax.replace('{k}', imp.tassaMaxNotti) : '') + '.');
    nota.id = 'bw-tassa-' + (++tassaN);
    nota.setAttribute('role', 'tooltip');
    b.setAttribute('aria-describedby', nota.id);
    function apri(si) { box.classList.toggle('is-aperta', si); }
    b.addEventListener('click', function () { apri(!box.classList.contains('is-aperta')); });
    b.addEventListener('blur', function () { apri(false); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Escape') apri(false); });
    box.appendChild(b);
    box.appendChild(nota);
    return box;
}

function renderConto(box, q) {
    var t = S.t, conto = el('div', 'bw-conto');
    function riga(classe, nome, cifra, nota) {
        var x = el('div', classe), sx = el('span', classe === 'bw-total' ? 'bw-total-label' : null, nome.nodeType ? null : nome);
        if (nome.nodeType) sx.appendChild(nome);
        if (nota) sx.appendChild(el('span', 'bw-conto-nota', ' (' + nota + ')'));
        x.appendChild(sx);
        x.appendChild(cifra);
        conto.appendChild(x);
    }
    if (q.total === null) {
        riga('bw-total', t.total, el('span', 'bw-total-ask', t.priceAsk));
        box.appendChild(conto);
        return;
    }
    /* Il prezzo pieno barrato sta accanto al prezzo che ha scontato. */
    function conPieno(classe, n) {
        var dx = el('span', 'bw-conto-cifra');
        if (q.promo && q.pienoSenzaPromo > q.room) {
            var pieno = el('s', 'bw-total-full', money(q.pienoSenzaPromo));
            pieno.setAttribute('aria-label', t.fullPrice + ' ' + money(q.pienoSenzaPromo));
            dx.appendChild(pieno);
        }
        dx.appendChild(el('span', classe, money(n)));
        return dx;
    }
    if (q.cityTax > 0) {
        riga('bw-conto-riga', etichettaPrezzo(q), conPieno('bw-conto-prezzo', q.room));
        riga('bw-conto-riga', spiegaTassa(), el('span', 'bw-conto-cifra', money(q.cityTax)));
        riga('bw-total', t.total, el('span', 'bw-total-value', money(q.total)));
    } else {
        riga('bw-total', t.total, conPieno('bw-total-value', q.total));
    }
    box.appendChild(conto);
}

/* Le stesse righe, per i messaggi: Giacomo deve leggere le cifre che
   ha visto l'ospite. */
function righeConto(q) {
    var t = S.t;
    if (q.total === null) return [];
    var r = [t.total + ': ' + money(q.total)];
    if (q.cityTax) r.unshift(etichettaPrezzo(q) + ': ' + money(q.room),
                             t.cityTax + ' (' + t.taxLoco + '): ' + money(q.cityTax));
    return r;
}

function corpoPreventivo(box, q, chiave) {
    var t = S.t;

    /* Prima la tariffa, poi il conto: il prezzo della tariffa scelta
       è la prima riga del conto, e il totale lo chiude. Con il totale
       sopra, due cifre diverse una sull'altra sembravano un errore. */
    renderPiani(box, q, chiave);

    /* L'offerta che si è applicata, con il risparmio in euro: la
       percentuale non dice niente, i soldi sì. Sta sopra il prezzo
       della camera, che è già scontato. */
    if (q.promo && q.risparmio > 0) {
        var pr = el('div', 'bw-promo-hit');
        var ic = ICONE[q.promo.icona];
        if (ic) {
            var pi = el('i', 'fas ' + ic);
            pi.setAttribute('aria-hidden', 'true');
            pr.appendChild(pi);
        }
        pr.appendChild(el('span', 'bw-promo-name', q.promo.etichetta || q.promo.nome));
        pr.appendChild(el('strong', 'bw-promo-save',
            t.youSave.replace('{amount}', money(q.risparmio))));
        box.appendChild(pr);
    }

    renderConto(box, q);

    /* Sotto il totale, sulla stessa riga: per quanto e per quanti, e il dettaglio. */
    var sotto = el('div', 'bw-sotto');
    sotto.appendChild(el('span', 'bw-total-meta',
        q.nights + ' ' + nightWord(q.nights) + ' · ' + contaOspiti(q.guests)));
    box.appendChild(sotto);

    /* Senza listino non c'è niente da dettagliare: restano le date
       e i pulsanti, che bastano a far partire la richiesta. */
    if (q.total === null) {
        return;
    }

    /* Una notte in una camera sola: il dettaglio ripeterebbe il prezzo appena scritto. */
    if (q.nights === 1 && !(q.singoli && q.singoli.length > 1) && !(q.pianoExtra > 0)) return;

    /* Dettaglio apribile */
    var toggle = el('button', 'bw-detail-toggle', S.dettagli[chiave] ? t.hideDetail : t.showDetail);
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', String(S.dettagli[chiave]));
    toggle.setAttribute('aria-controls', 'bw-detail-' + chiave);
    sotto.appendChild(toggle);

    var detail = el('div', 'bw-detail');
    detail.id = 'bw-detail-' + chiave;
    if (!S.dettagli[chiave]) detail.hidden = true;
    q.perNight.forEach(function (n) {
        /* Solo la data e il prezzo finale: maggiorazioni e feste
           restano nei conti, non in faccia al cliente. */
        var row = el('div', 'bw-night' + (n.scontata ? ' is-promo' : ''));
        row.appendChild(el('span', null, dateShort(n.date)));
        row.appendChild(el('span', null, money(n.price)));
        detail.appendChild(row);
    });
    /* Il supplemento fisso di una tariffa non sta dentro le notti:
       se c'è, va scritto, o le righe sommate non farebbero il
       totale. Oggi nessuna tariffa ne ha uno, ma la colonna nel
       foglio c'è e il giorno che si riempie deve vedersi. */
    if (q.pianoExtra > 0) {
        var ex = el('div', 'bw-night');
        ex.appendChild(el('span', null, nomePiano(q.piano)));
        ex.appendChild(el('span', null, money(q.pianoExtra)));
        detail.appendChild(ex);
    }
    /* Le righe sommate fanno il prezzo della camera: la tassa è nel conto. */
    box.appendChild(detail);

    toggle.addEventListener('click', function () {
        S.dettagli[chiave] = !S.dettagli[chiave];
        detail.hidden = !S.dettagli[chiave];
        toggle.textContent = S.dettagli[chiave] ? t.hideDetail : t.showDetail;
        toggle.setAttribute('aria-expanded', String(S.dettagli[chiave]));
        if (S.dettagli[chiave]) track('detail_open');
    });

}

/* Più di due ospiti: due nella camera più grande, che nell'HTML è
   l'ultima, gli altri nella prima. */
function ospitiIn(c) {
    if (S.guests <= 2) return S.guests;
    return c === S.confronto[S.confronto.length - 1] ? 2 : S.guests - 2;
}

/* I contatti, uguali in home e nelle pagine camera. WhatsApp, email e SMS partono con il
   messaggio già scritto; su iPhone il link sms: apre Messaggi, che
   usa iMessage da sé. "?&body=" è la forma che capiscono sia iPhone
   sia Android. */
function pulsantiInvio(msg, oggetto, alTocco) {
    var t = S.t, azioni = el('div', 'bw-gruppo-azioni');
    var riga = el('div', 'bw-cta-row');
    [['whatsapp', 'bw-cta-primary', 'fab fa-whatsapp', t.ctaWhatsapp,
      'https://wa.me/' + CONFIG.phone + '?text=' + encodeURIComponent(msg), azioni],
     ['email', 'bw-cta-email', 'fas fa-envelope', t.ctaEmail,
      'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(oggetto) + '&body=' + encodeURIComponent(msg), azioni],
     ['phone', 'bw-cta-second', 'fas fa-phone', t.ctaCall, 'tel:+' + CONFIG.phone, riga],
     ['sms', 'bw-cta-second', 'bw-ico-sms', 'iMessage / SMS',
      'sms:+' + CONFIG.phone + '?&body=' + encodeURIComponent(msg), riga]
    ].forEach(function (x) {
        var a = el('a', 'bw-cta ' + x[1]);
        a.href = x[4];
        a.rel = 'noopener';
        a.appendChild(el('i', x[2]));
        a.appendChild(el('span', 'bw-cta-text', x[3]));
        a.addEventListener('click', function () {
            alTocco(x[0]);
            ricadutaContatti();
        });
        x[5].appendChild(a);
    });
    azioni.appendChild(riga);
    return azioni;
}

/* ============================================================
   PRENOTA E PAGA
   ------------------------------------------------------------
   Il motore dice se il pagamento è acceso e quali notti sono prese
   davvero (Booking, Airbnb, prenotazioni dirette). Se non risponde
   in fretta il sito resta quello di sempre: solo richiesta.
   ============================================================ */
var CHIAVE_PREN = 'cdv_prenotazione';

function chiediMotore(percorso, dati, attesa) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, attesa);
    return fetch(MOTORE + percorso, dati === null ? { signal: c.signal } : {
        method: 'POST', signal: c.signal,
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(dati)
    }).then(function (r) {
        return r.json().then(function (j) { clearTimeout(t); return { ok: r.ok, dati: j }; });
    }, function (e) { clearTimeout(t); throw e; });
}
function prenInSospeso() {
    try { return JSON.parse(sessionStorage.getItem(CHIAVE_PREN) || 'null'); } catch (e) { return null; }
}
function segnaPren(p) {
    try { if (p) sessionStorage.setItem(CHIAVE_PREN, JSON.stringify(p)); else sessionStorage.removeItem(CHIAVE_PREN); } catch (e) {}
}
function segnaOccupate(st) {
    ['king', 'deluxe'].forEach(function (room) {
        (st[room] || []).forEach(function (n) {
            var k = Number(n.replace(/-/g, ''));
            if (!S.listino.disponibilita[room][k]) S.listino.disponibilita[room][k] = 'prenotazione';
        });
    });
}
/* Si chiede insieme al listino, non dopo: il calendario non aspetta due volte. */
var statoAnticipato = null;
function anticipaMotore() {
    if (!MOTORE || prenInSospeso()) return;
    statoAnticipato = chiediMotore('/api/stato', null, 4000);
    statoAnticipato.catch(function () {});
}
function loadMotore() {
    S.paga = false;
    if (!MOTORE || !haListino() || S.listinoVecchio) return Promise.resolve();
    /* Chi torna indietro dalla pagina di pagamento la chiude: non deve poter pagare due volte. */
    var vecchia = prenInSospeso();
    var prima = vecchia ? chiediMotore('/api/libera', vecchia, 4000).then(function () { segnaPren(null); }, function () {}) : Promise.resolve();
    return prima.then(function () { return statoAnticipato || chiediMotore('/api/stato', null, 4000); }).then(function (r) {
        if (!r.ok) return;
        segnaOccupate(r.dati);
        S.paga = r.dati.attivo;
    }).catch(function () {});
}

function daPagare(q) {
    /* Due camere: la somma delle due caparre, arrotondate una per una come fa il motore. */
    if (q.singoli && q.singoli.length > 1) return q.singoli.reduce(function (n, x) { return n + daPagare(x); }, 0);
    return (q.piano && !q.piano.rimborsabile) ? q.room : Math.round(q.room * CONFIG.caparraPerc / 100);
}
function siPaga(q) { return !!(S.paga && q.total !== null && q.piano && (q.guests <= 2 || (q.singoli && q.singoli.length === 2))); }

/* Col pagamento acceso i contatti stanno chiusi in una riga sola. */
function contattiChiusi(contatti) {
    var t = PAGA[S.lang], d = el('details', 'bw-contatti'), corpo = el('div', 'bw-contatti-corpo');
    d.open = !!S.contattiAperti;
    d.addEventListener('toggle', function () { S.contattiAperti = d.open; });
    d.appendChild(el('summary', null, t.contatti));
    [['.fa-whatsapp', 'WhatsApp'], ['.fa-envelope', S.lang === 'de' ? 'E-Mail' : 'Email'], ['.bw-ico-sms', 'SMS']].forEach(function (x) {
        var i = contatti.querySelector(x[0]);
        if (i) i.parentNode.querySelector('.bw-cta-text').textContent = x[1];
    });
    while (contatti.firstChild) corpo.appendChild(contatti.firstChild);
    corpo.appendChild(el('p', 'bw-cta-note', S.t.ctaRisposta + '. ' + S.t.ctaNote));
    d.appendChild(corpo);
    return d;
}

function buildPaga(room, q) {
    if (!siPaga(q)) return null;
    var t = PAGA[S.lang], ora = daPagare(q), box = el('div', 'bw-paga');

    var note = [(q.piano.rimborsabile
        ? t.caparra.replace('{p}', CONFIG.caparraPerc).replace('{s}', money(q.total - ora)) +
          (q.cityTax ? ', ' + t.inclusa : '') + '.'
        : room === 'due' ? t.intero2 : t.intero)];
    if (q.cityTax && !q.piano.rimborsabile) note.push(t.tassa.replace('{t}', money(q.cityTax)));
    /* Quanto si paga e come si cancella: un testo solo, sopra la casella dei termini. */
    var p = q.piano, valeAncora = p.rimborsabile && p.giorniGratis && giorniAllArrivo(q.checkIn) >= p.giorniGratis;
    if (condizioniPiano(p) && (!p.rimborsabile || !p.giorniGratis || valeAncora)) note.push(condizioniPiano(p));
    else if (valeAncora) note.push(S.t.pattoCancella.replace('{n}', String(p.giorniGratis)));
    note = note.map(function (x) { return /[.!?]$/.test(x) ? x : x + '.'; });

    /* In grassetto quello che si cerca: caparra e cancellazione gratuita, oppure intero prezzo
       e non rimborsabile. Le condizioni arrivano dal foglio: se cambiano parole, restano normali. */
    var nota = el('p', 'bw-paga-nota'), forti = (p.rimborsabile ? t.gratis : t.forti).split('|');
    note.forEach(function (x, i) {
        var da = -1, forte = '';
        if (p.rimborsabile && i === 0) { da = 0; forte = x.slice(0, x.indexOf('.')); }
        else forti.forEach(function (f) {
            var k = forte ? -1 : x.toLowerCase().indexOf(f.toLowerCase());
            if (k >= 0) { da = k; forte = x.slice(k, k + f.length); }
        });
        if (forte) {
            nota.appendChild(document.createTextNode(x.slice(0, da)));
            nota.appendChild(el('strong', null, forte));
            x = x.slice(da + forte.length);
        }
        nota.appendChild(document.createTextNode(x + ' '));
    });

    var riga = el('label', 'bw-paga-ok'), ok = el('input');
    ok.type = 'checkbox';
    ok.checked = !!S.termini;
    riga.appendChild(ok);
    var testo = el('span'), link = el('a', null, t.acc2);
    link.href = t.url; link.target = '_blank'; link.rel = 'noopener';
    testo.appendChild(document.createTextNode(t.acc1));
    testo.appendChild(link);
    testo.appendChild(document.createTextNode(t.acc3 + '.'));
    riga.appendChild(testo);

    var errore = el('p', 'bw-paga-errore');
    errore.setAttribute('role', 'alert');
    ok.addEventListener('change', function () { S.termini = ok.checked; errore.textContent = ''; });

    var btn = el('button', 'bw-cta bw-cta-primary');
    btn.type = 'button';
    var scritta = el('span', 'bw-cta-text', t.btn.replace('{n}', money(ora)));
    btn.appendChild(scritta);

    btn.addEventListener('click', function () {
        if (!ok.checked) { errore.textContent = t.accErr; ok.focus(); return; }
        if (S.pagando) return;
        S.pagando = true; btn.disabled = true; errore.textContent = '';
        scritta.textContent = t.apro;
        track('paga', { room: room, nights: q.nights, guests: q.guests, piano: q.piano.id, from: S.confronto ? 'home' : 'camera' });
        function fermo(msg) {
            /* La frase manda ai contatti: si aprono da soli. */
            var d = (msg === t.giu || msg === t.troppi) && box.parentNode && box.parentNode.querySelector('.bw-contatti');
            if (d) d.open = true;
            S.pagando = false; btn.disabled = false;
            scritta.textContent = t.btn.replace('{n}', money(ora));
            errore.textContent = msg;
        }
        var link = S.confronto
            ? location.pathname + '?in=' + fmtISO(q.checkIn) + '&out=' + fmtISO(q.checkOut) + '&g=' + q.guests
            : location.pathname + '?in=' + fmtISO(q.checkIn) + '&out=' + fmtISO(q.checkOut) + '&g=' + q.guests +
              (q.piano.predefinito ? '' : '&p=' + encodeURIComponent(q.piano.id));
        chiediMotore('/api/prenota', {
            camera: room, arrivo: fmtISO(q.checkIn), partenza: fmtISO(q.checkOut), ospiti: q.guests,
            piano: q.piano.id, prezzo: q.room, lingua: S.lang, termini: true, ritorno: link,
            precedente: prenInSospeso()
        }, 25000).then(function (r) {
            if (r.ok && r.dati.url) {
                segnaPren({ id: r.dati.id, token: r.dati.token });
                location.href = r.dati.url;
                return;
            }
            var c = r.dati.errore;
            fermo(c === 'occupata' ? t.occupata : c === 'prezzo_cambiato' ? t.prezzo : c === 'troppi_tentativi' ? t.troppi : t.giu);
        }).catch(function () { fermo(t.giu); });
    });

    [nota, riga, btn, errore, el('p', 'bw-paga-oppure', t.oppure)].forEach(function (x) { if (x) box.appendChild(x); });
    return box;
}
/* Tornando con la freccia del browser la pagina riappare com'era, con il
   pulsante fermo su "Apro": la si ricarica e le date tornano libere. */
window.addEventListener('pageshow', function (e) { if (e.persisted && prenInSospeso()) location.reload(); });

function dallaHome(nights, guests, room) {
    return function (canale) {
        track('submit', { channel: canale, from: 'home', nights: nights, guests: guests, room: room });
    };
}

/* In fondo alla scheda si scrive o si chiama subito, con lo stesso
   messaggio e le stesse condizioni della pagina camera. */
function buildInvio(c, q) {
    var t = S.t;
    /* Il messaggio prende il nome della camera da S.roomName. */
    var nome = S.roomName;
    S.roomName = c.name;
    var msg = buildMessage(q), oggetto = buildSubject(q);
    S.roomName = nome;

    var box = pulsantiInvio(msg, oggetto, dallaHome(q.nights, q.guests, c.room));
    box.className += ' bw-invio';
    box.id = 'bw-invio-' + c.room;
    var paga = buildPaga(c.room, q);
    if (paga) {
        var chiusi = contattiChiusi(box);
        box.appendChild(paga);
        box.appendChild(chiusi);
        return box;
    }
    box.appendChild(el('p', 'bw-cta-note', t.ctaRisposta + '. ' + t.ctaNote));
    box.appendChild(buildPatti(q));
    return box;
}

/* Tre o quattro ospiti: servono tutte e due le camere. Se ci sono,
   un totale solo e una richiesta sola. Se ne è rimasta una non si
   lascia andare nessuno: lo si dice e si offre di scrivere. */
function buildGruppo(q, libere) {
    var t = S.t, n = S.guests;
    function riempi(s, room) { return s.replace('{n}', n).replace('{room}', room || ''); }
    var box = el('div', 'bw-gruppo');
    if (!libere.length) { box.appendChild(el('p', 'bw-gruppo-testo', t.grZero)); return box; }

    var date = [t.checkIn + ': ' + dateLong(q.checkIn), t.checkOut + ': ' + dateLong(q.checkOut),
                q.nights + ' ' + nightWord(q.nights) + ' · ' + contaOspiti(n)];
    var msg, tutte = libere.length === S.confronto.length;

    if (tutte) {
        var due = quoteCamere(libere, q.checkIn, q.checkOut);
        var conto = el('div', 'bw-gruppo-conto');
        conto.appendChild(el('strong', 'bw-gruppo-titolo', riempi(t.grTitolo)));
        corpoPreventivo(conto, due, 'due');
        box.appendChild(conto);

        msg = [t.msgDue, ''].concat(date, '', libere.map(function (c, i) {
            var x = due.singoli[i];
            return c.name + ': ' + contaOspiti(x.guests) + (x.total === null ? '' : ', ' + money(x.room));
        }));
        if (due.total !== null) {
            msg = msg.concat(righeConto(due));
            if (due.promo) msg.push(t.msgOffer + ': ' + due.promo.etichetta);
            if (due.piano && !due.piano.predefinito) msg.push(t.msgPlan + ': ' + nomePiano(due.piano));
        }
        msg.push('', t.msgDueAsk);
    } else {
        box.className += ' is-una';
        box.appendChild(el('p', 'bw-gruppo-testo', riempi(t.grUna, libere[0].name)));
        msg = [riempi(t.msgUna, libere[0].name), ''].concat(date);
    }
    msg = msg.join('\n');
    var oggetto = t.msgSubject + ' · ' + dateShort(q.checkIn) + ' – ' + dateShort(q.checkOut) + ' · ' + contaOspiti(n);

    var azioni = pulsantiInvio(msg, oggetto,
        dallaHome(q.nights, n, tutte ? 'entrambe' : 'solo_' + libere[0].room));
    var paga = tutte ? buildPaga('due', due) : null;
    if (paga) {
        var chiusi = contattiChiusi(azioni);
        azioni.appendChild(paga);
        azioni.appendChild(chiusi);
    } else if (tutte) {
        azioni.appendChild(el('p', 'bw-cta-note', t.ctaRisposta + '. ' + t.ctaNote));
        azioni.appendChild(buildPatti(due));
    }
    box.appendChild(azioni);
    return box;
}

/* ---- la home: un calendario, due camere ----

   Il pericolo qui ha un nome solo: che un prezzo finisca sotto la
   camera sbagliata. Si evita in un modo, e si tiene quel modo fino
   in fondo — un conto per volta, con la camera impostata prima e
   rimessa subito dopo, e il prezzo scritto dentro la scheda che
   porta il nome di quella camera. Mai due conti aperti insieme,
   mai un prezzo che viaggia da solo senza il suo nome accanto.

   Le schede ci sono sempre, anche senza date: chi arriva in home e
   vuole solo vedere la camera deve poterci entrare con un tocco.
   Il prezzo si aggiunge quando le date ci sono, e si porta dietro
   anche gli ospiti e la tariffa scelta. */
function renderConfronto(box) {
    var t = S.t, q = S.quote;
    var gruppo = S.guests > 2;
    var lista = el('div', 'bw-camere' + (q ? ' con-date' : ''));

    var libere = q ? S.confronto.filter(function (c) {
        return quoteCamere([c], q.checkIn, q.checkOut);
    }) : [];
    var tutte = gruppo && libere.length === S.confronto.length;

    S.confronto.forEach(function (c) {
        var suo = libere.indexOf(c) !== -1 ? quoteCamere([c], q.checkIn, q.checkOut) : null;
        var url = linkCamera(c, suo || q, !!suo);
        function conta() { track('home_camera', { room: c.room, nights: q ? q.nights : 0 }); }

        /* Senza preventivo la scheda intera è un link. Con il
           preventivo dentro ci sono pulsanti (tariffa, dettaglio), e
           un pulsante in un link non ci può stare: è link la testa
           della scheda, che porta scritto "Vedi la camera". */
        var card = el(suo ? 'div' : 'a', 'bw-camera' + (q && !suo ? ' is-presa' : '') + (suo ? ' is-conto' : ''));
        var testa = card;
        if (suo) {
            testa = el('a', 'bw-camera-testa');
            card.appendChild(testa);
        }
        testa.href = url;
        testa.addEventListener('click', conta);

        if (c.foto) {
            var foto = el('img', 'bw-camera-foto');
            foto.width = 1000; foto.height = 563;
            foto.alt = c.name;
            foto.src = c.foto;
            testa.appendChild(foto);
        }

        var sx = el('span', 'bw-camera-testo');
        sx.appendChild(el('span', 'bw-camera-nome', c.name));
        /* Cosa cambia fra le due, dove si confrontano i prezzi. */
        if (c.nota) sx.appendChild(el('span', 'bw-camera-diff', c.nota));
        if (q && !suo) sx.appendChild(el('span', 'bw-camera-nota', t.otherBusy));
        if (suo) sx.appendChild(el('span', 'bw-camera-vedi', t.ctaVedi));
        testa.appendChild(sx);

        if (suo && tutte) {
            /* Il conto completo è quello delle due camere, qui sopra:
               nella scheda basta quanto pesa questa. */
            var riga = el('div', 'bw-total');
            riga.appendChild(el('span', 'bw-total-meta', t.prezzo + ' · ' + contaOspiti(suo.guests)));
            riga.appendChild(el('strong', 'bw-camera-parte', suo.total === null ? '' : money(suo.room)));
            card.appendChild(riga);
        } else if (suo) {
            corpoPreventivo(card, suo, c.room);
            card.appendChild(buildInvio(c, suo));
        }
        lista.appendChild(card);
    });

    if (gruppo && q) box.appendChild(buildGruppo(q, libere));
    box.appendChild(lista);
    renderFascia();
    box.className = 'bw-quote bw-quote-home';
}

/* Lo stesso passaggio di date del link fra le due camere, con la
   stessa regola: se in quelle date la camera è presa, le date non
   si passano — arrivarci per sentirsi dire di no sarebbe peggio
   che arrivarci e basta. */
function linkCamera(c, q, libera) {
    if (!q || !libera) return c.url;
    var piano = (q.piano && !q.piano.predefinito) ? ('&p=' + encodeURIComponent(q.piano.id)) : '';
    return c.url + '?in=' + fmtISO(q.checkIn) + '&out=' + fmtISO(q.checkOut) +
           '&g=' + ospitiIn(c) + piano;
}

/* ---- la scelta della tariffa ----

   Compare solo quando c'è davvero qualcosa da scegliere. Con una
   tariffa sola non si mostra niente: un gruppo di opzioni con
   un'opzione dentro è finto, e la frase sulla cancellazione
   gratuita, letta a cinque giorni dall'arrivo, prometterebbe una
   cosa che non si può più avere.

   Ogni riga porta il suo prezzo, calcolato dallo stesso motore
   della cifra grande: nessun conto a parte, nessuna percentuale
   applicata a mano. Il prezzo è quello della camera, tassa esclusa,
   come la prima riga del conto lì sotto. Le condizioni si leggono
   solo nella non rimborsabile, quando e' scelta. */
function renderPiani(box, q, chiave) {
    if (q.total === null) return;

    var ammessi = pianiPer(q.checkIn, q.nights, !!q.promo);
    if (ammessi.length < 2) return;

    var scelto = q.piano;
    var gruppo = el('div', 'bw-piani');
    gruppo.setAttribute('role', 'radiogroup');
    gruppo.setAttribute('aria-label', S.t.planGroup);
    gruppo.setAttribute('data-chiave', chiave);

    ammessi.forEach(function (p) {
        var suo = rifai(q, q.checkOut, p);
        if (!suo || suo.total === null) return;

        var on = !!(scelto && p.id === scelto.id);
        var b = el('button', 'bw-piano' + (on ? ' is-on' : ''));
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(on));
        b.setAttribute('data-piano', p.id);

        var testo = el('span', 'bw-piano-testo');
        var riga = el('span', 'bw-piano-riga');
        var ic = ICONE[p.icona];
        if (ic) {
            var i = el('i', 'fas ' + ic);
            i.setAttribute('aria-hidden', 'true');
            riga.appendChild(i);
        }
        riga.appendChild(el('span', 'bw-piano-nome', nomePiano(p)));
        testo.appendChild(riga);

        var cond = condizioniPiano(p);
        /* La cancellazione gratuita si legge gia' accanto al pagamento, o nei patti. */
        if (cond && on && !p.rimborsabile) testo.appendChild(el('span', 'bw-piano-cond', cond));
        b.appendChild(testo);

        b.appendChild(el('span', 'bw-piano-prezzo', money(suo.room)));

        b.addEventListener('click', function () {
            if (on) return;
            S.piano = p.id;
            S.quote = quoteFor(q.checkIn, q.checkOut, S.guests);
            renderQuote();
            /* "piano" è lo stesso id, con il nome che Umami si aspetta:
               l'unica tariffa che esce da qui è quella scelta. */
            track('piano', { id: p.id, piano: p.id });
            /* Il riquadro viene ricostruito da capo: senza questo,
               chi naviga da tastiera si ritroverebbe il fuoco
               all'inizio della pagina dopo ogni scelta. */
            var nuovo = document.querySelector('[data-chiave="' + chiave + '"] .is-on');
            if (nuovo) { try { nuovo.focus({ preventScroll: true }); } catch (e) { nuovo.focus(); } }
        });

        gruppo.appendChild(b);
    });

    if (gruppo.children.length >= 2) box.appendChild(gruppo);
}

/* ---- l'altra camera, sulle stesse date ----

   Il conto lo fa lo stesso motore, con lo stesso foglio: si
   scambia la camera per il tempo del calcolo e la si rimette
   subito. Nessuna strada separata per i prezzi — era proprio da
   due strade diverse che nasceva la confusione fra King e Deluxe,
   e non deve ricapitare. */
function preventivoAltraCamera(q) {
    if (!S.altra || !haListino()) return null;

    var mia = S.room;
    S.room = S.altra.room;
    var libera = true, cur = new Date(q.checkIn);
    while (key(cur) < key(q.checkOut)) {
        if (nonPrenotabile(cur)) { libera = false; break; }
        cur = addDays(cur, 1);
    }
    var altroQ = libera ? quoteFor(q.checkIn, q.checkOut, q.guests) : null;
    S.room = mia;

    if (libera && (!altroQ || altroQ.total === null)) return null;
    return { libera: libera, quote: altroQ };
}

/* Le date scelte, pronte per il link: le usa script.js quando si
   cambia lingua, o si ricomincerebbe da un calendario vuoto. */
window.cdvDateScelte = function () {
    var q = S.quote;
    if (!q) return '';
    var piano = (q.piano && !q.piano.predefinito) ? ('&p=' + encodeURIComponent(q.piano.id)) : '';
    return '?in=' + fmtISO(q.checkIn) + '&out=' + fmtISO(q.checkOut) + '&g=' + q.guests + piano;
};

/* Il link si porta dietro le date: chi va a vedere l'altra camera
   non deve riscriverle, e chi non le riscrive non si perde. Se
   l'altra camera in quelle date è presa, le date non si passano:
   arrivarci per vedersi dire di no sarebbe una porta in faccia. */
function linkAltraCamera(q, libera) {
    if (!libera) return S.altra.url;
    /* Anche la tariffa scelta viaggia con le date: chi ha scelto la
       non rimborsabile e passa all'altra camera si ritroverebbe il
       prezzo flessibile e penserebbe a un rincaro. Solo se non è
       quella predefinita, per non allungare il link per niente. */
    var piano = (q.piano && !q.piano.predefinito) ? ('&p=' + encodeURIComponent(q.piano.id)) : '';
    return S.altra.url + '?in=' + fmtISO(q.checkIn) +
           '&out=' + fmtISO(q.checkOut) + '&g=' + q.guests + piano;
}

/* L'altra metà del passaggio: qui si raccolgono le date che il
   link porta. Se non reggono — periodo chiuso, camera presa, link
   vecchio — si ignorano in silenzio: meglio un calendario vuoto
   che un errore rosso a chi ha appena aperto la pagina. */
function dateDaLink() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var ia = p.get('in'), ip = p.get('out');
    if (!ia || !ip) return;

    function leggi(s) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
        if (!m) return null;
        var d = new Date(+m[1], +m[2] - 1, +m[3]);
        return (d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 &&
                d.getDate() === +m[3]) ? d : null;
    }
    var a = leggi(ia), b = leggi(ip);
    if (!a || !b) return;
    if (dayProblem(a) || rangeProblem(a, b)) return;

    var g = parseInt(p.get('g'), 10);
    if (g >= 1) setGuests(Math.min(g, S.confronto ? 2 * S.confronto.length : 2));

    /* La tariffa si accetta solo se esiste ed è davvero ammessa su
       queste date: un link vecchio, o ritoccato a mano, non deve
       poter comprare un prezzo che oggi non spetta. */
    var idPiano = String(p.get('p') || '').trim().toLowerCase();
    if (idPiano) {
        var candidati = pianiPer(a, nightsBetween(a, b), false);
        for (var i = 0; i < candidati.length; i++) {
            if (candidati[i].id === idPiano) { S.piano = idPiano; break; }
        }
    }

    S.applying = true;
    allowRange(a, b);
    S.primaScelta = a;
    S.fp.setDate([a, b], true);
    S.fp.jumpToDate(a, true);
    S.applying = false;
    syncManualFields(true);
    track('date_dal_link', { nights: nightsBetween(a, b) });
    apriSulPreventivo();
}

function renderAltraCamera(box, q) {
    var alt = preventivoAltraCamera(q);
    if (!alt) return;

    var t = S.t;
    var riga = el('a', 'bw-altra');
    riga.href = linkAltraCamera(q, alt.libera);
    riga.addEventListener('click', function () {
        track('altra_camera', { room: S.altra.room, nights: q.nights });
    });

    var sx = el('span', 'bw-altra-testo');
    sx.appendChild(el('span', 'bw-altra-nome', S.altra.name));
    sx.appendChild(el('span', 'bw-altra-nota',
        alt.libera ? t.otherSameDates : t.otherBusy));
    riga.appendChild(sx);

    if (alt.libera) {
        var dx = el('span', 'bw-altra-prezzo');
        dx.appendChild(el('strong', null, money(alt.quote.total)));
        var diff = alt.quote.room - q.room;
        if (diff !== 0) {
            dx.appendChild(el('span', 'bw-altra-diff',
                (diff > 0 ? '+' : '−') + money(Math.abs(diff))));
        }
        riga.appendChild(dx);
    }

    box.appendChild(riga);
}

function waHref(q) {
    return 'https://wa.me/' + CONFIG.phone + '?text=' + encodeURIComponent(buildMessage(q));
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

    var paga = buildPaga(S.room, q);
    if (paga) box.appendChild(paga);

    /* Canali reali: elementi <a>, non window.open. Funzionano
       anche nei browser interni di Instagram e Facebook. */
    var contatti = pulsantiInvio(buildMessage(q), buildSubject(q), function (canale) {
        recordRequest(canale, q);
        track('submit', { channel: canale, value: q.total, nights: q.nights });
    });
    if (paga) box.appendChild(contattiChiusi(contatti));
    else {
        while (contatti.firstChild) box.appendChild(contatti.firstChild);
        box.appendChild(el('p', 'bw-cta-note', t.ctaRisposta + '. ' + t.ctaNote));
        box.appendChild(buildPatti(q));
    }

    /* L'altra camera viene dopo l'invio: sopra, spingeva pulsante e
       condizioni fuori dallo schermo del telefono. */
    if (q.total !== null) renderAltraCamera(box, q);
}

/* Cosa succede dopo l'invio, detto prima dell'invio: niente si paga
   ora, poi c'è la caparra, e come si cancella. L'ultima riga segue la
   tariffa scelta, e la cancellazione gratuita si scrive solo se a
   quelle date si può ancora avere. */
function buildPatti(q) {
    var t = S.t, p = q.piano;
    /* Il prezzo si promette solo se è quello del foglio di oggi: senza
       listino, o con la copia vecchia, resta la frase neutra. */
    var righe = [(q.total === null || S.listinoVecchio) ? t.tagline : t.pattoPaga];
    /* La non rimborsabile si paga tutta alla conferma (Termini, 2.2). */
    righe.push((p && !p.rimborsabile) ? t.pattoIntero
        : t.pattoCaparra.replace('{n}', String(CONFIG.caparraPerc)));
    if (p && !p.rimborsabile) {
        if (condizioniPiano(p)) righe.push(condizioniPiano(p));
    } else if (p && p.giorniGratis && giorniAllArrivo(q.checkIn) >= p.giorniGratis) {
        righe.push(t.pattoCancella.replace('{n}', String(p.giorniGratis)));
    }
    var ul = el('ul', 'bw-patti');
    righe.forEach(function (r) { ul.appendChild(el('li', null, r)); });
    return ul;
}

/* ---- arrivo con le date già scelte ----

   Chi viene dalla home, o dall'altra camera, le date le ha già
   toccate: rivedere la foto e un calendario da capo sembra un
   ricominciare. Il calendario si ripiega in una riga e la pagina si
   apre sul prezzo; "Cambia date" rimette tutto com'era. */
function apriSulPreventivo() {
    var q = S.quote;
    if (S.confronto || !q) return;

    var riga = el('div', 'bw-riepilogo');
    var testo = el('div', 'bw-riepilogo-testo');
    testo.appendChild(el('strong', null, S.roomName));
    testo.appendChild(el('span', null, dateShort(q.checkIn) + ' – ' + dateShort(q.checkOut)));
    riga.appendChild(testo);

    var b = el('button', 'bw-passo-undo', S.t.cambiaDate);
    b.type = 'button';
    b.addEventListener('click', function () {
        S.box.classList.remove('is-ripiegato');
        riga.remove();
        track('cambia_date');
        focusCalendar();
    });
    riga.appendChild(b);
    S.root.insertBefore(riga, S.root.firstChild);
    S.box.classList.add('is-ripiegato');

    /* Chi ha già cominciato a scorrere, o torna indietro da un'altra
       pagina, resta dov'era. */
    if (window.scrollY < 50) S.box.scrollIntoView({ behavior: 'auto', block: 'start' });
}

function focusCalendar() {
    var cal = S.root.querySelector('.bw-calendar');
    if (!cal) return;
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cal.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'center' });
    cal.classList.add('is-pulsing');
    setTimeout(function () { cal.classList.remove('is-pulsing'); }, 1400);
}

/* ---- quando il canale non si apre ----

   WhatsApp, la mail e il telefono a volte non partono: nei
   browser dentro Instagram o Facebook, su un computer senza
   client di posta, dove un blocco interviene. La pagina resta
   ferma, e la richiesta muore lì senza che nessuno se ne accorga.

   Come si capisce: se il canale parte, il browser lascia la
   pagina o la manda in secondo piano. Se dopo un secondo e mezzo
   siamo ancora qui, davanti, non è partito niente — e allora si
   scende ai recapiti, che si possono copiare a mano. */
var ATTESA_CANALE = 1500;

function ricadutaContatti() {
    var chiuso = false, timer = null;

    function basta() {
        if (chiuso) return;
        chiuso = true;
        if (timer) clearTimeout(timer);
        stacca();
    }
    function seNascosta() {
        if (document.visibilityState === 'hidden') basta();
    }
    function stacca() {
        window.removeEventListener('blur', basta);
        window.removeEventListener('pagehide', basta);
        document.removeEventListener('visibilitychange', seNascosta);
    }

    window.addEventListener('blur', basta);
    window.addEventListener('pagehide', basta);
    document.addEventListener('visibilitychange', seNascosta);

    timer = setTimeout(function () {
        if (chiuso) return;
        chiuso = true;
        stacca();
        if (document.visibilityState === 'hidden') return;
        portaAiContatti();
    }, ATTESA_CANALE);
}

/* I recapiti stanno nel piè di pagina, uguale su tutte le pagine.
   Se un giorno non ci fossero, meglio non fare niente che far
   saltare la pagina in un punto a caso. */
function portaAiContatti() {
    var c = document.getElementById('contatti');
    if (!c) return;
    c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    c.classList.add('bw-evidenza');
    setTimeout(function () { c.classList.remove('bw-evidenza'); }, 3400);
    track('ricaduta_contatti');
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

    /* La barra porta prezzo e invio, e serve quando i pulsanti veri
       non si vedono. Il riquadro si guarda solo per contare chi ci
       arriva. */
    new IntersectionObserver(function (e) {
        if (e[e.length - 1].isIntersecting) track('view');
    }, { threshold: 0 }).observe(S.box);

    /* Il margine è l'altezza della barra: un pulsante che ci sta
       sotto non è un pulsante che si vede. */
    var azioni = document.getElementById('bw-actions');
    if (azioni) new IntersectionObserver(function (e) {
        S.vedeAzioni = e[e.length - 1].isIntersecting;
        aggiornaBarra();
    }, { threshold: 0, rootMargin: '0px 0px -110px 0px' }).observe(azioni);
}

function aggiornaBarra() {
    if (!S.sticky) return;
    if (!('IntersectionObserver' in window)) { S.sticky.hidden = !S.quote; return; }
    S.sticky.hidden = !S.quote || S.vedeAzioni;
}

function renderSticky() {
    var bar = S.sticky;
    if (!bar) return;
    var t = S.t, q = S.quote;
    bar.innerHTML = '';
    aggiornaBarra();

    /* Prima delle date la barra non c'è: il calendario è già nella
       pagina e un pulsante che insegue chi legge dà fastidio. */
    document.body.classList.toggle('bw-has-sticky', !!q);
    if (!q) return;

    /* Senza prezzo restano solo le notti. La frase per esteso sta
       nel riquadro sopra: qui verrebbe tagliata a metà, e un
       messaggio troncato sembra un guasto. */
    var info = el('span', 'bw-sticky-info');
    var nights = q.nights + ' ' + nightWord(q.nights);
    if (q.total === null) {
        info.appendChild(el('strong', null, nights));
    } else {
        /* Lo stesso totale del riquadro sopra, tassa compresa: due
           numeri diversi sulla stessa pagina sembrano un trucco. */
        info.appendChild(el('strong', null, money(q.total)));
        info.appendChild(el('span', null, nights));
    }
    bar.appendChild(info);

    /* Col pagamento acceso la barra porta al riquadro, non a WhatsApp. */
    if (siPaga(q)) {
        var va = el('button', 'bw-sticky-cta', PAGA[S.lang].barra);
        va.type = 'button';
        va.addEventListener('click', function () {
            var meta = document.querySelector('#bw-actions .bw-paga');
            if (meta) meta.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        bar.appendChild(va);
        return;
    }

    var wa = el('a', 'bw-sticky-cta');
    wa.href = waHref(q);
    wa.rel = 'noopener';
    wa.appendChild(el('i', 'fab fa-whatsapp'));
    wa.appendChild(document.createTextNode(' ' + t.stickySend));
    wa.addEventListener('click', function () {
        recordRequest('whatsapp', q);
        track('submit', { channel: 'whatsapp', from: 'sticky', value: q.total, nights: q.nights });
        ricadutaContatti();
    });
    bar.appendChild(wa);
}

/* ============================================================
   12. AVVIO
   ============================================================ */
/* Le camere del confronto, lette dall'HTML: data-camera-1,
   data-camera-1-nome, data-camera-1-url e così via. Ne servono
   almeno due, o non è un confronto e si torna al widget normale —
   meglio il comportamento di sempre che una home a metà. */
function leggiCamereConfronto(box) {
    if (!box.hasAttribute('data-confronto')) return null;
    var out = [];
    for (var i = 1; i <= 4; i++) {
        var room = box.getAttribute('data-camera-' + i);
        var nome = box.getAttribute('data-camera-' + i + '-nome');
        var url  = box.getAttribute('data-camera-' + i + '-url');
        if (!room || !nome || !url) continue;
        out.push({ room: String(room).trim().toLowerCase(), name: nome, url: url,
                   nota: box.getAttribute('data-camera-' + i + '-nota') || '',
                   foto: box.getAttribute('data-camera-' + i + '-foto') || '' });
    }
    return out.length >= 2 ? out : null;
}

function boot() {
    var box = document.getElementById('preventivo-box');
    if (!box) return;
    S.box = box;

    var lang = (document.documentElement.lang || 'it').slice(0, 2).toLowerCase();
    S.lang   = I18N[lang] ? lang : 'it';
    S.t      = I18N[S.lang];
    S.locale = LOCALES[S.lang];

    /* In home il widget mette a confronto le due camere invece di
       preparare la richiesta per una sola. Nomi e indirizzi stanno
       nell'HTML, uno per lingua: qui dentro non ci finisce né un
       nome di camera né un indirizzo di pagina. */
    S.confronto = leggiCamereConfronto(box);

    S.room     = box.getAttribute('data-room') ||
                 (S.confronto ? S.confronto[0].room : 'king');
    S.roomName = box.getAttribute('data-room-name') || 'Camera';

    /* L'altra camera: nome e indirizzo stanno nell'HTML, uno per
       lingua, così non finiscono scritti qui dentro. Senza questi
       due attributi il confronto semplicemente non compare. */
    var altroNome = box.getAttribute('data-other-name');
    var altroUrl  = box.getAttribute('data-other-url');
    S.altra = (altroNome && altroUrl)
        ? { room: (S.room === 'king') ? 'deluxe' : 'king', name: altroNome, url: altroUrl }
        : null;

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
        /* In home le schede delle camere sono già nella pagina. */
        if (S.confronto) {
            var f0 = root.querySelector('.bw-fascia');
            if (f0) f0.remove();
            return;
        }
        root.innerHTML = '';
        root.appendChild(el('p', 'bw-noscript', S.t.noscript));
        return;
    }

    /* Solo con data-debug: il motore diventa interrogabile da
       fuori. Serve ai test dei conti, che devono poter chiedere
       un preventivo senza passare dal calendario, e provare un
       listino finto con le promozioni accese. In produzione
       l'attributo non c'è e qui non succede niente. */
    if (CONFIG.debug) {
        window.CDV_TEST = {
            quoteFor: quoteFor, prezzoNotte: prezzoNotte, prezzoBase: prezzoBase,
            tariffaPer: tariffaPer, festivitaDi: festivitaDi, isNotteWeekend: isNotteWeekend,
            nonPrenotabile: nonPrenotabile, disableRule: disableRule,
            fuoriStagione: fuoriStagione, occupata: occupata, statoNotte: statoNotte,
            minNottiPer: minNottiPer, minScritto: minScritto, impo: impo,
            minRichiesto: minRichiesto, minDaQui: minDaQui,
            notteChePretende: notteChePretende,
            notteSingolaAmmessa: notteSingolaAmmessa, minMessage: minMessage,
            i18n: I18N, locales: LOCALES,
            promoVale: promoVale, migliorPromo: migliorPromo,
            piani: piani, pianoPredefinito: pianoPredefinito,
            pianoAmmesso: pianoAmmesso, pianiPer: pianiPer, pianoPer: pianoPer,
            giorniAllArrivo: giorniAllArrivo,
            nomePiano: nomePiano, condizioniPiano: condizioniPiano,
            leggiPiani: leggiPiani, buildMessage: buildMessage,
            renderConfronto: renderConfronto, linkCamera: linkCamera,
            leggiCamereConfronto: leggiCamereConfronto, statoDi: statoDi,
            dayProblem: dayProblem, rangeProblem: rangeProblem,
            componi: componi, avvisi: function () { return AVVISI; },
            buildShell: buildShell, renderQuote: renderQuote,
            stato: S, config: CONFIG,
            track: track, umamiEventi: UMAMI_EVENTI, umamiCampi: UMAMI_CAMPI,
            setListino: function (l) { S.listino = l; }
        };
    }

    /* Il listino viene prima perché dice quali mesi sono in
       stagione, e quindi su quale mese aprire il calendario. */
    anticipaMotore();
    loadPricing().then(loadMotore).then(function () {
        buildShell();
        /* Niente barra fissa in home: manderebbe una richiesta senza
           sapere per quale camera. */
        if (!S.confronto) buildSticky();
        dateDaLink();
    }).catch(function (e) {
        if (CONFIG.debug) console.error(e);
    });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
