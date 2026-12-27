/* ============================================================
   SCRIPT.JS - CA' DELLA VALLETTA
   Codice unificato per Navbar, Mappe, Slider, Lingue e Booking
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    /* --- 2. GESTIONE NAVBAR (Logica Scroll) --- */
    const navbar = document.getElementById('navbar');
    function handleScroll() {
        if (!navbar) return; 
        if (window.scrollY > 50 || document.body.classList.contains('senza-testata')) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }
    window.addEventListener('scroll', handleScroll);
    handleScroll();

    /* --- 3. MENU MOBILE --- */
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    const body = document.body;
    /* Alla chiusura l'overflow si svuota, non va messo su "auto": con
       "auto" la fascia delle date in home si sgancia dal fondo. */

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = hamburger.querySelector('i');
            body.classList.toggle('nav-open', navLinks.classList.contains('active'));
            hamburger.setAttribute('aria-expanded', String(navLinks.classList.contains('active')));
            if (icon) {
                if (navLinks.classList.contains('active')) {
                    icon.classList.remove('fa-bars');
                    icon.classList.add('fa-times');
                    body.style.overflow = 'hidden'; 
                } else {
                    icon.classList.remove('fa-times');
                    icon.classList.add('fa-bars');
                    body.style.overflow = ''; 
                }
            }
        });

        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                body.classList.remove('nav-open');
                hamburger.setAttribute('aria-expanded', 'false');
                body.style.overflow = '';
                const icon = hamburger.querySelector('i');
                if(icon) {
                    icon.classList.remove('fa-times');
                    icon.classList.add('fa-bars');
                }
            });
        });
    }

    /* --- 4. SLIDER HOME PAGE --- */
    const homeSliders = document.querySelectorAll('.slider-container');
    homeSliders.forEach(slider => {
        const slides = slider.querySelectorAll('.slide');
        const nextBtn = slider.querySelector('.next-btn');
        const prevBtn = slider.querySelector('.prev-btn');
        let currentSlideIdx = 0; 

        if (slides.length === 0) return;

        function showSlide(index) {
            slides.forEach(slide => slide.classList.remove('active'));
            if (index >= slides.length) currentSlideIdx = 0;
            else if (index < 0) currentSlideIdx = slides.length - 1;
            else currentSlideIdx = index;
            slides[currentSlideIdx].classList.add('active');
        }

        if(nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.preventDefault(); 
                showSlide(currentSlideIdx + 1);
            });
        }
        if(prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.preventDefault();
                showSlide(currentSlideIdx - 1);
            });
        }
    });

    /* --- 5. SLIDER DETTAGLIO CAMERA (Manuale e Senza onclick) --- */
    const roomSlider = document.getElementById('roomSlider');
    if (roomSlider) {
        const roomSlides = roomSlider.querySelectorAll('.room-slide');
        const prevBtn = roomSlider.querySelector('.slider-arrow.prev');
        const nextBtn = roomSlider.querySelector('.slider-arrow.next');
        let currentRoomSlide = 0;

        function updateRoomSlide(newIndex) {
            if (roomSlides.length === 0) return;
            roomSlides.forEach(slide => slide.classList.remove('active'));
            currentRoomSlide = (newIndex + roomSlides.length) % roomSlides.length;
            roomSlides[currentRoomSlide].classList.add('active');
        }

        // Ascoltatori bottoni (funzioneranno per tutte le lingue)
        if (prevBtn) prevBtn.addEventListener('click', (e) => { e.preventDefault(); updateRoomSlide(currentRoomSlide - 1); });
        if (nextBtn) nextBtn.addEventListener('click', (e) => { e.preventDefault(); updateRoomSlide(currentRoomSlide + 1); });

        // Col dito: scorrimento orizzontale netto, lo scroll della pagina resta libero
        let x0 = null, y0 = 0;
        roomSlider.addEventListener('touchstart', (e) => {
            x0 = e.touches.length === 1 ? e.touches[0].clientX : null;
            y0 = e.touches[0].clientY;
        }, { passive: true });
        roomSlider.addEventListener('touchend', (e) => {
            if (x0 === null) return;
            const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
            x0 = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) updateRoomSlide(currentRoomSlide + (dx < 0 ? 1 : -1));
        }, { passive: true });
    }

    /* --- 6. LAZY LOADING GOOGLE MAPS --- */
    const mapWrappers = document.querySelectorAll('.map-lazy-wrapper');
    if (mapWrappers.length > 0) {
        if (!('IntersectionObserver' in window)) {
            mapWrappers.forEach(loadMap);
        } else {
            const mapObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        loadMap(entry.target);
                        observer.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '0px 0px 200px 0px', threshold: 0 });

            mapWrappers.forEach(wrapper => mapObserver.observe(wrapper));
        }

        function loadMap(wrapper) {
            const src = wrapper.getAttribute('data-src');
            const title = wrapper.getAttribute('data-title') || 'Google Maps';
            if (!src) return;

            const iframe = document.createElement('iframe');
            iframe.src = src;
            iframe.title = title;
            iframe.allowFullscreen = true;
            iframe.loading = 'lazy';
            iframe.referrerPolicy = 'no-referrer-when-downgrade';
            iframe.setAttribute('style', 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;');

            const placeholder = wrapper.querySelector('.map-placeholder');
            if (placeholder) placeholder.remove();

            wrapper.appendChild(iframe);
            wrapper.removeAttribute('data-src');
            wrapper.removeAttribute('data-title');
        }
    }

    /* --- 7. LANGUAGE SELECTOR --- */
    const PAGE_URLS = {
        'index': {
            it: '/ITA/index-ita',
            en: '/',
            fr: '/FR/index-fr',
            de: '/DE/index-de',
            es: '/ES/index-es'
        },
        'camera-king': {
            it: '/ITA/camera-king-ita',
            en: '/camera-king-en',
            fr: '/FR/camera-king-fr',
            de: '/DE/camera-king-de',
            es: '/ES/camera-king-es'
        },
        'camera-deluxe': {
            it: '/ITA/camera-deluxe-ita',
            en: '/camera-deluxe-en',
            fr: '/FR/camera-deluxe-fr',
            de: '/DE/camera-deluxe-de',
            es: '/ES/camera-deluxe-es'
        },
        'galleria': {
            it: '/ITA/galleria-ita',
            en: '/galleria-en',
            fr: '/FR/galleria-fr',
            de: '/DE/galleria-de',
            es: '/ES/galleria-es'
        },
        'faq': {
            it: '/ITA/faq-ita',
            en: '/faq-en',
            fr: '/FR/faq-fr',
            de: '/DE/faq-de',
            es: '/ES/faq-es'
        },
        'privacy': {
            it: '/ITA/privacy-ita',
            en: '/privacy-en',
            fr: '/FR/privacy-fr',
            de: '/DE/privacy-de',
            es: '/ES/privacy-es'
        },
        'termini': {
            it: '/ITA/termini-ita',
            en: '/termini-en',
            fr: '/FR/termini-fr',
            de: '/DE/termini-de',
            es: '/ES/termini-es'
        },
        'cookie': {
            it: '/ITA/cookie-policy-ita',
            en: '/cookie-policy-en',
            fr: '/FR/cookie-policy-fr',
            de: '/DE/cookie-policy-de',
            es: '/ES/cookie-policy-es'
        }
    };

    const selector = document.getElementById('language-selector');
    if (selector) {
        selector.addEventListener('change', function () {
            const targetLang = this.value;
            const page = this.getAttribute('data-page') || 'index';
            const urls = PAGE_URLS[page];
            
           if (urls && urls[targetLang]) {
                // Cattura l'ancora attuale (es. "#territorio") e uniscila al nuovo URL
                const currentHash = window.location.hash;
                const date = window.cdvDateScelte ? window.cdvDateScelte() : '';
                window.location.href = urls[targetLang] + date + currentHash;
            }
        });
    }

    /* --- 8. BOOKING WIDGET ---
       La configurazione della camera la legge booking.js
       direttamente dagli attributi data-* di #preventivo-box. */

}); // Fine DOMContentLoaded

/* --- 9. FIX SCROLL ANCORE DOPO CAMBIO LINGUA O REFRESH --- */
window.addEventListener('load', function() {
    if (window.location.hash) {
        // Trova l'elemento che corrisponde al cancelletto (es. #camere)
        const targetSection = document.querySelector(window.location.hash);
        if (targetSection) {
            // Aspetta un decimo di secondo per far calcolare bene le altezze ad AOS e alle immagini
            setTimeout(() => {
                targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
        }
    }
});

// ============================================================
// LIGHTBOX — Vanilla JS
// ============================================================
(function () {
  'use strict';

  function initLightbox() {
    const lightbox    = document.getElementById('lightbox');
    if (!lightbox) return;

    const lbImg       = lightbox.querySelector('.lightbox__img');
    const lbClose     = lightbox.querySelector('.lightbox__close');
    const lbPrev      = lightbox.querySelector('.lightbox__prev');
    const lbNext      = lightbox.querySelector('.lightbox__next');
    const lbCounter   = lightbox.querySelector('.lightbox__counter');
    const galleryImgs = Array.from(document.querySelectorAll('.gallery-item img'));

    if (!galleryImgs.length) return;

    let currentIndex = 0;

    // Assegna data-index a ogni immagine della gallery
    galleryImgs.forEach(function (img, i) {
      img.closest('.gallery-item').setAttribute('data-index', i);
    });

    function openLightbox(index) {
      currentIndex = index;
      updateImage();
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    function updateImage() {
      var img = galleryImgs[currentIndex];
      // Usa src ad alta risoluzione rimuovendo trasformazioni Cloudinary riduttive
      var src = img.src.replace(/w_\d+,c_(?:limit|fill)[^/]*\//g, 'w_1600,c_limit,f_auto,q_auto/');
      lbImg.src = src;
      lbImg.alt = img.alt || '';
      if (lbCounter) {
        lbCounter.textContent = (currentIndex + 1) + ' / ' + galleryImgs.length;
      }
    }

    function showPrev() {
      currentIndex = (currentIndex - 1 + galleryImgs.length) % galleryImgs.length;
      updateImage();
    }

    function showNext() {
      currentIndex = (currentIndex + 1) % galleryImgs.length;
      updateImage();
    }

    // Click su gallery item
    document.querySelectorAll('.gallery-item').forEach(function (item) {
      item.addEventListener('click', function () {
        var index = parseInt(item.getAttribute('data-index'), 10);
        openLightbox(index);
      });
    });

    // Controlli lightbox
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function (e) { e.stopPropagation(); showPrev(); });
    lbNext.addEventListener('click', function (e) { e.stopPropagation(); showNext(); });

    // Chiudi cliccando fuori dall'immagine
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    // Tastiera: Esc, frecce
    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape')      closeLightbox();
      if (e.key === 'ArrowLeft')   showPrev();
      if (e.key === 'ArrowRight')  showNext();
    });
  }

  // Avvia dopo il DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLightbox);
  } else {
    initLightbox();
  }
})();

/* ============================================================
   PRENOTA — il pulsante nel menu e la barra in basso sul telefono
   ------------------------------------------------------------
   Dove porta:
   - in home al calendario "Controlla le tue date" (#prezzi);
   - nelle camere al riquadro di prenotazione (#preventivo-box);
   - altrove al calendario della home nella stessa lingua: lì è
     un link normale, scritto nell'HTML.
   La barra delle pagine camera la costruisce booking.js (dopo la
   scelta delle date mostra prezzo e richiesta); qui si costruisce
   quella di tutte le altre pagine, che porta al calendario e
   basta: non manda nessuna richiesta.
   Ogni clic su un elemento con data-cta va a Umami come bw_cta,
   con la posizione (menu o barra) e la pagina.
   ============================================================ */
(function () {
  var TESTO = {
    it: 'Prenota – scegli le date',
    en: 'Book – choose your dates',
    fr: 'Réserver – choisir les dates',
    de: 'Buchen – Daten wählen',
    es: 'Reservar – elige las fechas'
  };
  var SOTTO = {
    it: 'Vedi subito prezzo e disponibilità',
    en: 'See price and availability right away',
    fr: 'Prix et disponibilité tout de suite',
    de: 'Preis und Verfügbarkeit sofort sehen',
    es: 'Precio y disponibilidad al instante'
  };
  var HOME = { it: '/ITA/index-ita', en: '/', fr: '/FR/index-fr', de: '/DE/index-de', es: '/ES/index-es' };

  function contaClic(posizione) {
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track('bw_cta', { posizione: posizione, pagina: location.pathname });
      }
    } catch (e) {}
  }

  function avvia() {
    var lang = (document.documentElement.lang || 'it').slice(0, 2).toLowerCase();
    if (!TESTO[lang]) lang = 'it';
    var box = document.getElementById('preventivo-box');
    var inHome = !!(box && box.hasAttribute('data-confronto'));
    var meta = box ? (inHome ? (document.getElementById('prezzi') || box) : box) : null;
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    function vaiAlCalendario(e) {
      if (!meta) return;                 /* link verso la home: lo fa il browser */
      e.preventDefault();
      meta.scrollIntoView({ behavior: (calmo && calmo.matches) ? 'auto' : 'smooth', block: 'start' });
      /* Chi usa la tastiera riparte da lì, non dal menu. */
      if (!meta.hasAttribute('tabindex')) meta.setAttribute('tabindex', '-1');
      try { meta.focus({ preventScroll: true }); } catch (err) { meta.focus(); }
    }

    /* Un ascoltatore solo per tutti i pulsanti, anche quelli che
       booking.js crea dopo. */
    document.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('[data-cta]');
      if (c) contaClic(c.getAttribute('data-cta'));
    });

    document.querySelectorAll('a.nav-book').forEach(function (a) {
      a.addEventListener('click', vaiAlCalendario);
    });

    /* Nelle pagine camera la barra è di booking.js. */
    if (box && !inHome) return;

    var bar = document.createElement('div');
    bar.className = 'bw-sticky bw-sticky--cta';
    var btn = document.createElement('a');
    btn.className = 'bw-sticky-cta bw-sticky-cta--full';
    btn.href = meta ? '#' + meta.id : HOME[lang] + '#prezzi';
    btn.appendChild(document.createTextNode(TESTO[lang]));
    var sotto = document.createElement('small');
    sotto.textContent = SOTTO[lang];
    btn.appendChild(sotto);
    btn.setAttribute('data-cta', 'barra');
    btn.addEventListener('click', vaiAlCalendario);
    bar.appendChild(btn);
    document.body.appendChild(bar);
    document.body.classList.add('bw-has-sticky');

    /* In home sparisce quando il calendario è sullo schermo. */
    if (box && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        bar.hidden = en[0].isIntersecting;
      }, { threshold: 0 }).observe(box);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();

/* Recensioni della home chiuse a 3 righe. Il pulsante nasce solo
   dove il testo è tagliato davvero, e si misura dopo i font: prima
   le righe non sono quelle vere. Senza JavaScript restano aperte. */
(function () {
  function avvia() {
    var box = document.querySelector('.guest-reviews');
    if (!box) return;
    var piu = box.getAttribute('data-more') || 'Read more';
    var meno = box.getAttribute('data-less') || 'Show less';
    var testi = box.querySelectorAll('.guest-review blockquote');
    Array.prototype.forEach.call(testi, function (q) {
      q.classList.add('is-clamped');
      if (q.scrollHeight <= q.clientHeight + 2) { q.classList.remove('is-clamped'); return; }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'guest-review-more';
      b.textContent = piu;
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () {
        var aperta = q.classList.toggle('is-clamped') === false;
        b.textContent = aperta ? meno : piu;
        b.setAttribute('aria-expanded', aperta ? 'true' : 'false');
      });
      q.parentNode.insertBefore(b, q.nextSibling);
    });
  }
  var pronto = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { pronto.then(avvia); });
  } else {
    pronto.then(avvia);
  }
})();
