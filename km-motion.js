/* ==========================================================================
   KM.dev — Motion System
   Loads on every page. Progressive enhancement only: if this file fails,
   the site still renders and works exactly as before.

   1. Nav pod        — the pill morphs while you scroll
   2. Live widgets   — signature micro-visuals per capability
   3. Section accents— sparklines, process thread, staggered reveals
   ========================================================================== */
(function () {
    'use strict';

    var REDUCED = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function el(tag, cls, html) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }
    function lang() {
        try { return (window.kmLang && window.kmLang.get()) || document.documentElement.lang || 'en'; }
        catch (e) { return 'en'; }
    }
    /* Re-runs i18n over the whole document so freshly injected
       data-en / data-nl nodes pick up the active language. */
    function refreshI18n() {
        try { if (window.kmLang) window.kmLang.set(window.kmLang.get()); } catch (e) {}
    }

    /* ======================================================================
       Shared "in view" observer — everything switches on when it's visible
       and switches off again when it isn't, so nothing animates off-screen.
       ====================================================================== */
    var liveObserver = null;
    function observeLive(node, opts) {
        opts = opts || {};
        if (!('IntersectionObserver' in window)) { node.classList.add('is-live'); return; }
        if (!liveObserver) {
            liveObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) {
                        e.target.classList.add('is-live');
                        if (e.target.__kmOnce) liveObserver.unobserve(e.target);
                    } else if (!e.target.__kmOnce) {
                        e.target.classList.remove('is-live');
                    }
                });
            }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
        }
        node.__kmOnce = !!opts.once;
        liveObserver.observe(node);
    }

    /* ======================================================================
       0a. GLYPH SWEEP
       Arrows, ticks and dots written as characters can fall back to the colour
       emoji font on some systems. Every one of them is swapped for inline SVG
       so they always render as flat type, on desktop and on mobile alike.
       ====================================================================== */
    var SVG_HEAD = '<svg class="km-g" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var GLYPHS = {
        '↗': SVG_HEAD + '<path d="M4.5 11.5 11.5 4.5M5.6 4.5h5.9v5.9"/></svg>',      /* ↗ */
        '→': SVG_HEAD + '<path d="M2.5 8h11M9.5 4l4 4-4 4"/></svg>',                  /* → */
        '←': SVG_HEAD + '<path d="M13.5 8h-11M6.5 4l-4 4 4 4"/></svg>',               /* ← */
        '✓': SVG_HEAD + '<path d="M3.2 8.4 6.4 11.6 12.8 4.8"/></svg>',               /* ✓ */
        '✔': SVG_HEAD + '<path d="M3.2 8.4 6.4 11.6 12.8 4.8"/></svg>',               /* ✔ */
        '✕': SVG_HEAD + '<path d="M4 4l8 8M12 4l-8 8"/></svg>',                       /* ✕ */
        '×': SVG_HEAD + '<path d="M4 4l8 8M12 4l-8 8"/></svg>',                       /* × */
        '●': '<span class="km-g km-g-dot" aria-hidden="true"></span>',                /* ● */
        '•': '<span class="km-g km-g-dot" aria-hidden="true"></span>'                 /* • */
    };

    /* characters that a system may decide to draw with the colour emoji font */
    var RISKY = /[←-⇿☀-➿⬀-⯿✓✔✖●•]/g;
    var VS15 = '︎'; /* text presentation selector */

    function stripGlyphs(root) {
        var scope = root || document.body;
        if (!scope) return;

        /* 1. an element that is nothing but one of these characters becomes a
              crisp inline SVG instead */
        $$('span, b, i, em, u, div, button, a', scope).forEach(function (n) {
            if (n.childElementCount) return;
            var t = (n.textContent || '').trim();
            if (t.length !== 1 || !GLYPHS[t]) return;
            if (n.dataset.en || n.dataset.nl) return;
            n.innerHTML = GLYPHS[t];
        });

        /* 2. characters sitting inside a sentence ("Skip →") stay as text, but
              get the text-presentation selector appended so no system can
              promote them to an emoji. Runs again after a language switch,
              since i18n rewrites those strings. */
        var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                var p = node.parentNode;
                if (!p || /SCRIPT|STYLE|TEXTAREA/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
                return RISKY.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        var hits = [], n;
        while ((n = walker.nextNode())) hits.push(n);
        hits.forEach(function (node) {
            node.nodeValue = node.nodeValue.replace(RISKY, function (ch, i, s) {
                return s.charAt(i + 1) === VS15 ? ch : ch + VS15;
            });
        });
    }

    /* ======================================================================
       0. PRELOADER
       Full play once per session, a clipped version on every page after that,
       so moving between pages never costs the visitor a second.
       ====================================================================== */
    function initPreloader() {
        if (REDUCED) return;
        if (document.querySelector('.km-pre')) return;

        var seen = false;
        try { seen = sessionStorage.getItem('kmPre') === '1'; } catch (e) {}
        var hold = seen ? 420 : 1080;

        var pre = el('div', 'km-pre' + (seen ? ' is-quick' : ''),
            '<div class="km-pre-inner">' +
            '<div class="km-pre-mark">KM<span class="dot"></span>dev</div>' +
            '<div class="km-pre-rail"><i></i><i></i><i></i></div>' +
            '</div>');
        pre.setAttribute('aria-hidden', 'true');
        (document.body || document.documentElement).appendChild(pre);
        try { sessionStorage.setItem('kmPre', '1'); } catch (e) {}

        var done = false;
        function dismiss() {
            if (done) return;
            done = true;
            pre.classList.add('is-out');
            setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 900);
        }
        /* leave when the hold has passed AND the page has actually loaded */
        var timer = setTimeout(function () {
            if (document.readyState === 'complete') dismiss();
            else window.addEventListener('load', dismiss);
        }, hold);
        /* hard stop so a stalled image can never trap the visitor */
        setTimeout(function () { clearTimeout(timer); dismiss(); }, hold + 2600);
    }

    /* ======================================================================
       1. NAV POD
       ====================================================================== */
    function initNav() {
        var nav = $('.pill-nav');
        if (!nav || nav.classList.contains('km-premium-nav')) return;
        nav.classList.add('km-premium-nav');
        var style=document.createElement('style'); style.textContent=":root{--accent:#8ca9ff!important;--accent-ink:#132550!important;--bg:#101217!important;--gray:#a3adbd!important;--muted:#9aa7ba!important;--line:#303744!important}body{background:#101217!important;color:#f4f6fb!important}.pill-nav.km-premium-nav{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;max-width:none!important;margin:0!important;padding:14px clamp(20px,5vw,76px)!important;border-radius:0!important;box-shadow:none!important;border:0!important;border-bottom:1px solid #303744!important;background:#101217f5!important;backdrop-filter:blur(16px);display:flex!important;gap:24px!important;align-items:center!important;transform:none!important;translate:none!important;scale:1!important;z-index:1100!important}.km-premium-nav .pill-logo{color:#fff!important;flex-shrink:0;font-size:26px!important}.km-premium-links{display:flex;gap:clamp(12px,2vw,30px);margin-left:auto;align-items:center}.km-premium-links a{font-size:13px;font-weight:600;text-decoration:none;color:#b9c3d2;white-space:nowrap}.km-premium-links a:hover,.km-premium-links a.active{color:#fff}.km-premium-links a:last-child{padding:10px 15px;border-radius:8px;background:#dce5ff;color:#152344}.km-premium-nav .lang-toggle{margin-left:0!important}.km-premium-nav .hamburger{display:none!important}.km-premium-nav .lang-btn.active{background:#dce5ff!important;color:#152344!important}.km-premium-nav .lang-btn{color:#c3ccda!important}.hero{padding-top:145px!important}.hero h1,.section-head h2,.reveal-text,.process-item h4,.hero-meta-num{color:#f4f6fb!important}.hero h1{letter-spacing:-.055em!important}.hero-desc,.section-sub,.process-item p,.hero-meta-label{color:#aab5c5!important}.hero-meta{border-top:1px solid #303744;padding-top:24px}.btn-primary{background:#dce5ff!important;color:#152344!important;border-color:#dce5ff!important;border-radius:9px!important}.btn-secondary{color:#f4f6fb!important;border-color:#536175!important;border-radius:9px!important}.btn-secondary:hover{background:#2c3545!important}.btn-primary .chev{background:#152344!important;color:#fff!important}.cap-item,.stat-card,.process-item{background:#191f29!important;color:#f1f5fb!important;border-color:#303744!important;border-radius:14px!important}.cap-note,.cap-label{color:#d7deeb!important}.cap-widget,.km-widget{display:none!important}.project-card{border-radius:14px!important;box-shadow:none!important;border:1px solid #303744!important}.project-badge{background:#dce5ff!important;color:#152344!important}.cta-band{background:#191f29!important;border:1px solid #303744!important;border-radius:18px!important}.footer{background:#0b0d12!important}.quick-actions,.km-nav-ctx,.km-menu-bg,.km-menu-mark,.km-menu-hl,.km-mi,.km-ma,.km-ring,.km-slide-nav,.km-slides-nav{display:none!important}.menu-overlay{inset:72px 16px auto auto!important;width:min(360px,calc(100% - 32px))!important;height:auto!important;max-height:calc(100dvh - 90px)!important;overflow:auto!important;padding:18px!important;background:#191f29!important;border:1px solid #303744!important;border-radius:14px!important;box-shadow:0 12px 35px #0006!important}.menu-inner{display:block!important;padding:0!important}.menu-links{display:flex!important;flex-direction:column!important;gap:5px!important}.menu-links a{font-size:17px!important;line-height:1.4!important;padding:10px 12px!important;color:#e5eaf4!important;transform:none!important;opacity:1!important;display:block!important}.menu-links a:hover,.menu-links a.active{background:#293344!important;border-radius:8px!important}.menu-side{display:none!important}.menu-private{margin:12px 0 0!important;position:static!important}.pricing-content,.calendar-container,.calendar-content,.booking-form{color:#151c27!important}.pricing-content .btn-secondary,.calendar-content .btn-secondary{color:#151c27!important}.project-body,.folder-card,.value-card,.contact-card,.pricing-card{color:#151c27}.eyebrow-badge,.section-label{color:#aab5c5!important}.eyebrow-badge .dot{background:#8ca9ff!important}#automation>div{background:#191f29!important;border:1px solid #303744!important;border-radius:18px!important}#automation>div>div>p:first-child{color:#a9bcff!important}@media(max-width:850px){.km-premium-links{display:none!important}.km-premium-nav .hamburger{display:flex!important;margin-left:0!important;background:#252e3d!important}.km-premium-nav .lang-toggle{margin-left:auto!important}.pill-nav.km-premium-nav{gap:12px!important;padding:12px 18px!important}.hero{padding-top:110px!important}}"; document.head.appendChild(style);
        var links=el('nav','km-premium-links'); links.setAttribute('aria-label','Main navigation');
        $('.menu-overlay .menu-links a').forEach(function(a){var copy=a.cloneNode(true); links.appendChild(copy);});
        var toggle=$('.lang-toggle',nav); nav.insertBefore(links,toggle||nav.lastChild);
        refreshI18n();
    }

    /* --- section labels feeding the nav context chip --- */
    function initNavContext(ctx) {
        var textNode = $('.km-ctx-text', ctx);
        if (!textNode) return;

        var all = $$('section, .cta-band, .footer');
        var sections = all.filter(function (s) { return s.offsetHeight > 120; });
        if (!sections.length) sections = all;
        if (!sections.length) return;

        function labelFor(sec) {
            if (sec.dataset && sec.dataset.kmLabel) return sec.dataset.kmLabel;
            var h = sec.querySelector('.section-head h2 .strong') ||
                sec.querySelector('.section-head h2') ||
                sec.querySelector('h2') || sec.querySelector('h1');
            var t = h ? (h.textContent || '').replace(/\s+/g, ' ').trim() : '';
            if (!t) {
                if (sec.classList.contains('hero')) return lang() === 'nl' ? 'Intro' : 'Intro';
                if (sec.classList.contains('footer')) return lang() === 'nl' ? 'Contact' : 'Contact';
                return '';
            }
            t = t.replace(/[.,–—]+$/, '');
            /* Headings are often two clauses ("One system. One fixed price") —
               the second one is the real label. */
            var clauses = t.split(/\.\s+/);
            if (clauses.length > 1) t = clauses[clauses.length - 1].replace(/[.,]+$/, '');
            var words = t.split(' ');
            if (words.length > 3) t = words.slice(0, 3).join(' ');
            return t.length > 26 ? t.slice(0, 24) + '…' : t;
        }

        var current = '';
        function setLabel(v) {
            if (!v || v === current) return;
            current = v;
            ctx.classList.add('is-swap');
            setTimeout(function () {
                textNode.textContent = v;
                ctx.classList.remove('is-swap');
            }, 200);
        }

        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) setLabel(labelFor(e.target));
                });
            }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
            sections.forEach(function (s) { io.observe(s); });
        }
        textNode.textContent = labelFor(sections[0]);
        current = textNode.textContent;

        document.addEventListener('km:langchange', function () {
            current = '';
        });
    }

    /* ======================================================================
       1b. FULLSCREEN MENU
       ====================================================================== */
    function initMenu() {
        var overlay = $('.menu-overlay');
        if (!overlay || overlay.classList.contains('km-menu')) return;
        overlay.classList.add('km-menu');

        overlay.insertAdjacentHTML('afterbegin',
            '<div class="km-menu-bg"><span class="km-glow-2"></span></div>' +
            '<div class="km-menu-mark" aria-hidden="true">KM<span class="dot">.</span>dev</div>');

        $$('.menu-links a', overlay).forEach(function (a, i) {
            if ($('.km-ml', a)) return;
            var label = a.textContent.trim();
            var num = ('0' + (i + 1)).slice(-2);
            /* the label keeps the data-en/data-nl attrs, so i18n still works */
            var wrap = el('span', 'km-ml');
            wrap.setAttribute('data-en', a.getAttribute('data-en') || label);
            wrap.setAttribute('data-nl', a.getAttribute('data-nl') || label);
            wrap.textContent = label;
            a.removeAttribute('data-en');
            a.removeAttribute('data-nl');
            a.textContent = '';
            a.appendChild(el('span', 'km-mi', num));
            a.appendChild(wrap);
            a.appendChild(el('span', 'km-ma',
                a.classList.contains('active') ? GLYPHS['●'] : GLYPHS['↗']));
        });

        /* --- the magnetic highlight: one lime block that glides between rows.
               It parks on the current page's row and follows the pointer. --- */
        var linksWrap = $('.menu-links', overlay);
        if (linksWrap && !$('.km-menu-hl', linksWrap)) {
            var rows = $$('a', linksWrap);
            var hl = el('span', 'km-menu-hl');
            hl.setAttribute('aria-hidden', 'true');
            linksWrap.insertBefore(hl, linksWrap.firstChild);

            var moveTo = function (row, instant) {
                if (!row || !row.offsetHeight) return;
                if (instant) hl.style.transition = 'none';
                hl.style.height = row.offsetHeight + 'px';
                hl.style.transform = 'translateY(' + row.offsetTop + 'px)';
                if (instant) { void hl.offsetWidth; hl.style.transition = ''; }
            };
            var park = function (instant) {
                moveTo($('a.active', linksWrap) || rows[0], instant);
                linksWrap.classList.add('is-live');
            };

            rows.forEach(function (a) {
                a.addEventListener('mouseenter', function () {
                    moveTo(a, false);
                    linksWrap.classList.add('is-live');
                });
            });
            linksWrap.addEventListener('mouseleave', function () { park(false); });

            /* hold the highlight back until the rows have finished their
               entrance, otherwise it sits under type that is still moving */
            var ham = document.getElementById('hamburgerBtn');
            if (ham) {
                ham.addEventListener('click', function () {
                    linksWrap.classList.remove('is-live');
                    if (overlay.classList.contains('open')) {
                        setTimeout(function () { park(true); }, 820);
                    }
                });
            }
            window.addEventListener('resize', function () { park(true); });
            park(true);
            linksWrap.classList.remove('is-live');
        }

        /* small labels above the blocks in the side column */
        var side = $('.menu-side', overlay);
        if (side) {
            var badge = $('.menu-badge', side);
            var cta = $('.menu-cta', side);
            if (badge && !$('.km-side-label', badge.parentNode)) {
                var l1 = el('span', 'km-side-label');
                l1.setAttribute('data-en', 'Availability');
                l1.setAttribute('data-nl', 'Beschikbaarheid');
                l1.textContent = lang() === 'nl' ? 'Beschikbaarheid' : 'Availability';
                badge.parentNode.insertBefore(l1, badge);
            }
            if (cta && !$('.km-side-label', cta)) {
                var l2 = el('span', 'km-side-label');
                l2.setAttribute('data-en', 'Start here');
                l2.setAttribute('data-nl', 'Begin hier');
                l2.textContent = lang() === 'nl' ? 'Begin hier' : 'Start here';
                cta.insertBefore(l2, cta.firstChild);
            }
        }
        refreshI18n();
    }

    /* ======================================================================
       2. SIGNATURE WIDGETS
       ====================================================================== */

    var WIDGETS = {
        strategy: function () {
            return '<div class="kw-grid"></div>' +
                '<div class="kw-axis x"></div><div class="kw-axis y"></div>' +
                '<div class="kw-ghost" style="--x:18%;--y:24%"></div>' +
                '<div class="kw-ghost" style="--x:44%;--y:74%"></div>' +
                '<div class="kw-ghost" style="--x:78%;--y:58%"></div>' +
                '<div class="kw-ghost" style="--x:62%;--y:80%"></div>' +
                '<div class="kw-scan"></div>' +
                '<div class="kw-you"></div>' +
                '<div class="kw-tag">positioning</div>' +
                '<div class="kw-live"><i></i>plot</div>';
        },
        identity: function () {
            return '<div class="kw-mark">' +
                '<span>KM<em>.</em>dev</span><span>KM<em>.</em>dev</span><span>KM<em>.</em>dev</span>' +
                '</div>' +
                '<div class="kw-pal"><i></i><i></i><i></i><i></i><i></i></div>' +
                '<div class="kw-tag">system</div>';
        },
        build: function () {
            return '<div class="kw-browser"><div class="kw-bar"><i></i><i></i><i></i></div>' +
                '<div class="kw-blocks"><b></b><b></b><b></b><b></b><b></b></div></div>' +
                '<div class="kw-tag">ship</div>';
        },
        copy: function () {
            return '<div class="kw-copy"><span class="kw-copy-text"></span><span class="kw-caret"></span></div>' +
                '<div class="kw-meter"><i></i></div>' +
                '<div class="kw-tag">rewrite</div>';
        },
        assets: function () {
            return '<div class="kw-deck"><i>LOGO</i><i>SOCIAL</i><i>DECK</i><i>ICON</i></div>' +
                '<div class="kw-tag">assets</div>';
        }
    };

    function buildWidget(kind) {
        if (!WIDGETS[kind]) return null;
        var w = el('div', 'km-w', WIDGETS[kind]());
        w.setAttribute('data-km-w', kind);
        w.setAttribute('aria-hidden', 'true');
        observeLive(w);
        if (kind === 'copy') initCopyWidget(w);
        return w;
    }

    /* --- the rewriting headline --- */
    var COPY_PHRASES = {
        en: ['We do design.', 'Design that sells.', 'Design that lifts your price.'],
        nl: ['Wij doen design.', 'Design dat verkoopt.', 'Design dat je prijs verhoogt.']
    };
    function initCopyWidget(w) {
        var out = $('.kw-copy-text', w);
        var meter = $('.kw-meter i', w);
        if (!out) return;
        if (REDUCED) {
            out.textContent = COPY_PHRASES[lang() === 'nl' ? 'nl' : 'en'][2];
            if (meter) meter.style.width = '100%';
            return;
        }
        var i = 0, c = 0, erasing = false, timer = null;
        function list() { return COPY_PHRASES[lang() === 'nl' ? 'nl' : 'en']; }
        function step() {
            var phrases = list();
            i = i % phrases.length;
            var full = phrases[i];
            if (!erasing) {
                c++;
                out.textContent = full.slice(0, c);
                if (meter) meter.style.width = (22 + (i * 39)) + '%';
                if (c >= full.length) { erasing = true; timer = setTimeout(step, 1500); return; }
                timer = setTimeout(step, 42);
            } else {
                c--;
                out.textContent = full.slice(0, Math.max(0, c));
                if (c <= 0) { erasing = false; i++; timer = setTimeout(step, 320); return; }
                timer = setTimeout(step, 20);
            }
        }
        step();
        var seenLang = lang();
        document.addEventListener('km:langchange', function () {
            if (lang() === seenLang) return;   /* refreshI18n fires this too */
            seenLang = lang();
            clearTimeout(timer); c = 0; erasing = false; out.textContent = '';
            timer = setTimeout(step, 200);
        });
    }

    /* --- attach widgets to the capability grid --- */
    var CAP_ORDER = ['strategy', 'identity', 'build', 'copy', 'assets'];
    var CAP_NOTES = {
        strategy: { en: 'Architecture aligned with your business processes.', nl: 'Architectuur afgestemd op jouw bedrijfsprocessen.' },
        identity: { en: 'Connect AI models and assistants to your workflows.', nl: 'Koppel AI-modellen en assistenten aan je workflows.' },
        build: { en: 'Build responsive applications and business dashboards.', nl: 'Bouw responsive applicaties en bedrijfsdashboards.' },
        copy: { en: 'Automate repetitive tasks and recurring workflows.', nl: 'Automatiseer herhaaltaken en terugkerende workflows.' },
        assets: { en: 'Connect tools, data and APIs into one system.', nl: 'Verbind tools, data en API’s in één systeem.' }
    };

    function initCapabilities() {
        var items = $$('.cap-grid .cap-item');
        if (!items.length) return;
        items.forEach(function (item, idx) {
            if (item.dataset.kmDone) return;
            item.dataset.kmDone = '1';

            var kind = item.dataset.kmWidget || CAP_ORDER[idx % CAP_ORDER.length];
            var icon = $('.cap-icon', item);
            var label = $('.cap-label', item);

            /* icon + label sit on one line so the widget owns the card */
            if (icon && label) {
                var head = el('div', 'cap-head');
                item.insertBefore(head, icon);
                head.appendChild(icon);
                head.appendChild(label);
            }

            var note = CAP_NOTES[kind];
            if (note) {
                var n = el('span', 'cap-note');
                n.setAttribute('data-en', note.en);
                n.setAttribute('data-nl', note.nl);
                n.textContent = note[lang() === 'nl' ? 'nl' : 'en'];
                item.appendChild(n);
            }

            var w = null; // Service cards use concise copy rather than decorative brand widgets.
            if (w) item.appendChild(w);
        });
        refreshI18n();
    }

    /* ======================================================================
       3. SECTION ACCENTS
       ====================================================================== */

    /* --- the ridge chart under every stat number ---
       Bar heights follow a rising profile with a little seeded wobble, so the
       four cards each get their own shape instead of the same sparkline. */
    var RIDGE_BARS = 22;
    function initStats() {
        var cards = $$('.stat-card');
        if (!cards.length) return;

        cards.forEach(function (card, ci) {
            if (card.dataset.kmDone) return;
            card.dataset.kmDone = '1';

            var numEl = $('.stat-number', card);
            var pct = numEl ? parseInt(numEl.getAttribute('data-target'), 10) : 0;
            if (!pct || isNaN(pct)) pct = 60;
            var filled = Math.max(1, Math.round(RIDGE_BARS * pct / 100));

            var bars = '', pts = [];
            for (var i = 0; i < RIDGE_BARS; i++) {
                var t = i / (RIDGE_BARS - 1);
                /* a rising curve plus a repeatable wobble unique to each card */
                var wobble = Math.sin((i + ci * 2.7) * 1.15) * 7 + Math.sin((i + ci) * 0.47) * 4;
                var h = Math.round(Math.max(10, Math.min(100, 26 + t * t * 58 + t * 12 + wobble)));
                var cls = i < filled ? (i === filled - 1 ? 'is-on is-edge' : 'is-on') : '';
                bars += '<i class="' + cls + '" style="--h:' + h + '%;--i:' + i + '"></i>';
                /* the hairline runs across the bar tops in a 0–100 box */
                pts.push(((i + 0.5) / RIDGE_BARS * 100).toFixed(2) + ',' + (100 - h).toFixed(2));
            }

            card.insertAdjacentHTML('beforeend',
                '<div class="km-ridge" aria-hidden="true">' +
                '<div class="km-ridge-bars">' + bars + '</div>' +
                '<svg class="km-ridge-line" viewBox="0 0 100 100" preserveAspectRatio="none">' +
                '<polyline points="' + pts.join(' ') + '"></polyline>' +
                '</svg></div>');
            observeLive(card, { once: true });
        });
    }

    /* --- the thread that draws through the process steps ---
       Left/right are measured from the real icon positions rather than
       hardcoded, because the grid is 3 columns on one page and 4 on
       another (and collapses on mobile). --- */
    function initProcess() {
        var grid = $('.process-grid');
        if (!grid || grid.dataset.kmDone) return;
        grid.dataset.kmDone = '1';

        /* number badges need a span so the lime fill can sit behind the text */
        var icons = $$('.process-item .process-icon', grid);
        icons.forEach(function (icon) {
            if ($('span', icon)) return;
            icon.innerHTML = '<span>' + icon.textContent.trim() + '</span>';
        });
        if (icons.length < 2) return;

        var thread = el('div', 'km-thread', '<i></i>');
        thread.style.display = 'none';
        grid.insertBefore(thread, grid.firstChild);

        /* offsetLeft/offsetTop ignore CSS transforms, so the thread lands in the
           right place even while the reveal tweens are still running. */
        function offsetIn(node, ancestor) {
            var x = 0, y = 0, n = node;
            while (n && n !== ancestor) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
            return { x: x, y: y };
        }

        function place() {
            var first = icons[0], last = icons[icons.length - 1];
            var a = offsetIn(first, grid);
            var b = offsetIn(last, grid);
            /* single column (mobile) — the icons stack, so no thread */
            if (Math.abs(a.y - b.y) > 4) { thread.style.display = 'none'; return; }
            thread.style.display = '';
            thread.style.left = (a.x + first.offsetWidth / 2) + 'px';
            thread.style.right = (grid.offsetWidth - b.x - last.offsetWidth / 2) + 'px';
            thread.style.top = (a.y + first.offsetHeight / 2 - 1) + 'px';
        }
        place();
        window.addEventListener('resize', place, { passive: true });
        window.addEventListener('load', function () { setTimeout(place, 300); });
        observeLive(thread, { once: true });
    }

    /* --- eyebrow labels above section headings --- */
    var EYEBROWS = [
        { sel: '.projects .section-head', en: 'Selected work', nl: 'Geselecteerd werk' },
        { sel: '.capabilities .section-head', en: 'What you get', nl: 'Wat je krijgt' },
        { sel: '.stats-section .section-head', en: 'The numbers', nl: 'De cijfers' },
        { sel: '.process-section .section-head', en: 'How it works', nl: 'Hoe het werkt' },
        { sel: '.section-values .section-head', en: 'What we stand for', nl: 'Waar we voor staan' },
        { sel: '.section-process .section-head', en: 'How it works', nl: 'Hoe het werkt' },
        { sel: '.tiers .section-head', en: 'Investment', nl: 'Investering' },
        { sel: '.compare .section-head', en: 'Compare', nl: 'Vergelijk' },
        { sel: '.faq .section-head', en: 'Questions', nl: 'Vragen' }
    ];
    function initEyebrows() {
        EYEBROWS.forEach(function (cfg) {
            $$(cfg.sel).forEach(function (head) {
                if (head.dataset.kmEyebrow) return;
                head.dataset.kmEyebrow = '1';
                var e = el('span', 'km-eyebrow');
                e.setAttribute('data-en', cfg.en);
                e.setAttribute('data-nl', cfg.nl);
                e.textContent = cfg[lang() === 'nl' ? 'nl' : 'en'];
                head.insertBefore(e, head.firstChild);
                observeLive(e, { once: true });
            });
        });
        refreshI18n();
    }

    /* --- hover edge-draw on card-like blocks across every page --- */
    function initEdges() {
        var sels = ['.tier-card', '.value-card', '.proof-item', '.folder-card'];
        sels.forEach(function (s) {
            $$(s).forEach(function (n) { n.classList.add('km-edge'); });
        });
    }

    /* --- reveal only the blocks the per-page GSAP setup misses.
       Keep this list small: pricing's tier cards and every .section-head are
       already tweened by their own page, and doubling up leaves elements
       stuck at opacity 0. --- */
    function initGenericReveals() {
        var sels = ['.proof-strip .proof-item'];
        var seen = [];
        sels.forEach(function (s) {
            $$(s).forEach(function (n) {
                if (n.dataset.kmReveal) return;
                if (n.closest('.km-w')) return;
                n.dataset.kmReveal = '1';
                seen.push(n);
            });
        });
        seen.forEach(function (n, i) {
            n.classList.add('km-r');
            n.style.transitionDelay = Math.min(i % 6, 5) * 0.07 + 's';
            observeLive(n, { once: true });
        });
    }

    /* ======================================================================
       about.html — the compounding curve
       ====================================================================== */
    var COMPOUND_TEXT = {
        en: {
            title: 'Why a brand system compounds and a redesign doesn\'t.',
            flat: 'One-off refresh', curve: 'Brand system',
            tagFlat: 'Flattens by year 2', tagCurve: 'Still climbing', tagDelta: 'The gap',
            foot: [
                ['Compounds over', '3 yrs'],
                ['Gap by year three', '3.4×'],
                ['Time to first result', '6 wks']
            ]
        },
        nl: {
            title: 'Waarom een brand system doorgroeit en een redesign niet.',
            flat: 'Eenmalige restyling', curve: 'Brand system',
            tagFlat: 'Vlakt af in jaar 2', tagCurve: 'Blijft stijgen', tagDelta: 'Het verschil',
            foot: [
                ['Groeit door over', '3 jr'],
                ['Verschil in jaar drie', '3,4×'],
                ['Tot eerste resultaat', '6 wkn']
            ]
        }
    };

    function initCompound() {
        var host = $('.philosophy-grid');
        if (!host || $('.km-compound')) return;
        var t = COMPOUND_TEXT[lang() === 'nl' ? 'nl' : 'en'];

        /* The SVG is stretched to the container (preserveAspectRatio="none"),
           so every stroke carries vector-effect="non-scaling-stroke" — without
           it the line weights get squashed along with the geometry. Axis
           labels, markers and droplines are plain HTML for the same reason. */
        var grid = '', axis = '', dots = '';
        /* the curve's actual y at each year mark (solved off the bezier), so
           the markers sit exactly on the line rather than near it */
        var yearY = [206, 169, 97, 20];
        var flatY = [206, 172, 165, 157];

        for (var i = 0; i <= 3; i++) {
            var x = 20 + i * 253.3;
            var xPct = (x / 800) * 100;
            grid += '<line vector-effect="non-scaling-stroke" x1="' + x + '" y1="8" x2="' + x + '" y2="216"></line>';
            axis += '<span style="left:' + xPct + '%">' +
                (lang() === 'nl' ? 'JR ' : 'YR ') + i + '</span>';
            /* marker on the curve plus a dropline down to the baseline */
            var topPct = (yearY[i] / 224) * 100;
            dots += '<span class="kc-drop" style="left:' + xPct + '%;top:' + topPct +
                '%;height:' + (((216 - yearY[i]) / 224) * 100) + '%;--d:' + (1.05 + i * 0.16) + 's"></span>' +
                '<span class="kc-dot" style="left:' + xPct + '%;top:' + topPct +
                '%;--d:' + (1.15 + i * 0.16) + 's"></span>';
        }
        for (var j = 1; j <= 3; j++) {
            var y = 16 + j * 52;
            grid += '<line vector-effect="non-scaling-stroke" x1="20" y1="' + y + '" x2="780" y2="' + y + '"></line>';
        }

        var flat = 'M20,' + flatY[0] + ' C160,186 300,170 420,165 C540,160 660,158 780,' + flatY[3];
        var curve = 'M20,206 C150,197 260,176 380,141 C500,106 640,62 780,20';

        var wrap = el('section', 'km-compound',
            '<div class="km-compound-head">' +
            '<h3 data-en="' + COMPOUND_TEXT.en.title + '" data-nl="' + COMPOUND_TEXT.nl.title + '">' + t.title + '</h3>' +
            '<div class="km-compound-legend">' +
            '<span class="l1"><i></i><em data-en="' + COMPOUND_TEXT.en.flat + '" data-nl="' + COMPOUND_TEXT.nl.flat + '" style="font-style:normal">' + t.flat + '</em></span>' +
            '<span class="l2"><i></i><em data-en="' + COMPOUND_TEXT.en.curve + '" data-nl="' + COMPOUND_TEXT.nl.curve + '" style="font-style:normal">' + t.curve + '</em></span>' +
            '</div></div>' +

            '<div class="km-compound-chart">' +
            '<svg viewBox="0 0 800 224" preserveAspectRatio="none" aria-hidden="true">' +
            '<defs><linearGradient id="kcGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="var(--accent)" stop-opacity=".38"></stop>' +
            '<stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>' +
            '</linearGradient>' +
            '</defs>' +
            '<g class="kc-grid">' + grid + '</g>' +
            '<path class="kc-area" d="' + curve + ' L780,216 L20,216 Z"></path>' +
            '<path class="kc-flat" vector-effect="non-scaling-stroke" d="' + flat + '"></path>' +
            '<path class="kc-glow" vector-effect="non-scaling-stroke" d="' + curve + '"></path>' +
            '<path class="kc-curve" vector-effect="non-scaling-stroke" d="' + curve + '"></path>' +
            '<line class="kc-delta" vector-effect="non-scaling-stroke" x1="742" y1="26" x2="742" y2="152"></line>' +
            '</svg>' +
            dots +
            '<span class="kc-cap" style="left:92.75%;top:11.6%"></span>' +
            '<span class="kc-cap" style="left:92.75%;top:67.8%"></span>' +
            '<div class="km-compound-axis">' + axis + '</div>' +
            '<span class="km-compound-tag t-curve" data-en="' + COMPOUND_TEXT.en.tagCurve + '" data-nl="' + COMPOUND_TEXT.nl.tagCurve + '">' + t.tagCurve + '</span>' +
            '<span class="km-compound-tag t-delta" data-en="' + COMPOUND_TEXT.en.tagDelta + '" data-nl="' + COMPOUND_TEXT.nl.tagDelta + '">' + t.tagDelta + '</span>' +
            '<span class="km-compound-tag t-flat" data-en="' + COMPOUND_TEXT.en.tagFlat + '" data-nl="' + COMPOUND_TEXT.nl.tagFlat + '">' + t.tagFlat + '</span>' +
            '</div>' +

            '<div class="km-compound-foot">' + t.foot.map(function (f, k) {
                return '<div><span data-en="' + COMPOUND_TEXT.en.foot[k][0] + '" data-nl="' + COMPOUND_TEXT.nl.foot[k][0] + '">' + f[0] + '</span>' +
                    '<b data-en="' + COMPOUND_TEXT.en.foot[k][1] + '" data-nl="' + COMPOUND_TEXT.nl.foot[k][1] + '">' + f[1] + '</b></div>';
            }).join('') + '</div>'
        );

        host.parentNode.insertBefore(wrap, host.nextSibling);
        observeLive(wrap, { once: true });
        refreshI18n();
    }

    /* --- about.html: value cards get an index --- */
    function initValueCards() {
        $$('.value-card').forEach(function (card, i) {
            if ($('.km-vnum', card)) return;
            var n = el('span', 'km-vnum', ('0' + (i + 1)).slice(-2));
            n.setAttribute('aria-hidden', 'true');
            card.insertBefore(n, card.firstChild);
        });
    }

    /* --- contact.html: the three pillars orbiting the KM.dev core --- */
    var ORBIT_NODES = [
        { en: 'Strategy', nl: 'Strategie', x: '50%', y: '4%', d: '0s', accent: true },
        { en: 'Identity', nl: 'Identiteit', x: '11%', y: '74%', d: '.5s', accent: false },
        { en: 'Website', nl: 'Website', x: '89%', y: '74%', d: '1s', accent: false }
    ];
    function initOrbit() {
        var host = $('.contact-info');
        if (!host || $('.km-orbit')) return;
        var wrap = el('div', 'km-orbit-wrap');
        var orbit = el('div', 'km-orbit',
            '<div class="ko-ring"></div><div class="ko-ring r2"></div><div class="ko-ring r3"></div>' +
            '<div class="ko-spark"></div>' +
            '<div class="ko-core">KM<span class="dot">.</span>dev</div>' +
            ORBIT_NODES.map(function (n) {
                return '<div class="ko-node' + (n.accent ? ' is-accent' : '') + '"' +
                    ' style="--x:' + n.x + ';--y:' + n.y + ';--d:' + n.d + '"' +
                    ' data-en="' + n.en + '" data-nl="' + n.nl + '">' +
                    n[lang() === 'nl' ? 'nl' : 'en'] + '</div>';
            }).join('')
        );
        orbit.setAttribute('aria-hidden', 'true');
        var cap = el('span', 'km-orbit-cap');
        cap.setAttribute('data-en', 'One system · one team · one price');
        cap.setAttribute('data-nl', 'Eén systeem · één team · één prijs');
        cap.textContent = lang() === 'nl'
            ? 'Eén systeem · één team · één prijs'
            : 'One system · one team · one price';
        wrap.appendChild(orbit);
        wrap.appendChild(cap);
        host.appendChild(wrap);
        observeLive(orbit);
        refreshI18n();
    }

    /* --- count-up for proof numbers (projects.html) --- */
    function initCounters() {
        var nums = $$('.proof-num');
        if (!nums.length || !('IntersectionObserver' in window)) return;
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                io.unobserve(e.target);
                var node = e.target;
                var raw = (node.textContent || '').trim();
                var m = raw.match(/^(\d+)(.*)$/);
                if (!m) return;
                var target = parseInt(m[1], 10);
                var suffix = m[2] || '';
                if (REDUCED || target === 0) { node.textContent = raw; return; }
                var start = performance.now();
                var dur = 1200;
                (function tick(now) {
                    var t = Math.min(1, (now - start) / dur);
                    var eased = 1 - Math.pow(1 - t, 3);
                    node.textContent = Math.round(target * eased) + suffix;
                    if (t < 1) requestAnimationFrame(tick);
                })(start);
            });
        }, { threshold: 0.4 });
        nums.forEach(function (n) { io.observe(n); });
    }

    /* ======================================================================
       brand-system.html — a live scene on every part of the system
       ====================================================================== */
    /* Each scene runs a four-act loop. A tiny state machine flips data-act on
       the panel and the CSS reacts, which keeps long sequences readable and
       lets every act have its own label and pacing. */
    var BS_ACT_MS = 3400;

    function L() { return lang() === 'nl' ? 'nl' : 'en'; }
    function bilingual(en, nl) {
        return ' data-en="' + en + '" data-nl="' + nl + '">' + (L() === 'nl' ? nl : en);
    }

    var BS_SCENES = {
        strategy: {
            acts: [
                { en: 'Mapping the field', nl: 'Het veld in kaart' },
                { en: 'Finding the gap', nl: 'Het gat vinden' },
                { en: 'Taking the position', nl: 'De positie pakken' },
                { en: 'Pricing to match', nl: 'Prijs erop afstemmen' }
            ],
            html: function () {
                var chips = [
                    { en: 'Generic', nl: 'Generiek', x: '26%', y: '32%', d: '.1s' },
                    { en: 'Cheap', nl: 'Goedkoop', x: '19%', y: '62%', d: '.35s' },
                    { en: 'Crowded', nl: 'Druk', x: '50%', y: '72%', d: '.6s' },
                    { en: 'Copycat', nl: 'Kopie', x: '57%', y: '44%', d: '.85s' }
                ];
                return '<div class="bss-board"><div class="bss-grid"></div>' +
                    '<span class="bss-scan"></span>' +
                    '<span class="bss-axis top"' + bilingual('Premium', 'Premium') + '</span>' +
                    '<span class="bss-axis bottom"' + bilingual('Budget', 'Prijsvechter') + '</span>' +
                    '<span class="bss-gap"></span>' +
                    chips.map(function (c) {
                        return '<span class="bss-chip" style="--x:' + c.x + ';--y:' + c.y + ';--d:' + c.d + '"' +
                            bilingual(c.en, c.nl) + '</span>';
                    }).join('') +
                    '<span class="bss-you"' + bilingual('You', 'Jij') + '</span>' +
                    '<span class="bss-price"><b>€8k</b><em>' + GLYPHS['→'] + '</em><b class="up">€12k</b></span>' +
                    '</div>';
            }
        },
        identity: {
            acts: [
                { en: 'Drawing the mark', nl: 'Het beeldmerk tekenen' },
                { en: 'Resolving the palette', nl: 'Het palet bepalen' },
                { en: 'Setting the type scale', nl: 'De typeschaal zetten' },
                { en: 'One sheet, one system', nl: 'Eén sheet, één systeem' }
            ],
            html: function () {
                return '<div class="bss-kit">' +
                    '<div class="bss-mark">' +
                    '<svg class="bss-draw" viewBox="0 0 60 60" aria-hidden="true">' +
                    '<path d="M14 44V16l12 15 12-15v28"></path>' +
                    '</svg>' +
                    '<span>KM<em>.</em></span><span>KM<em>.</em></span><span>KM<em>.</em></span>' +
                    '</div>' +
                    '<div class="bss-right">' +
                    '<div class="bss-swatches"><i></i><i></i><i></i><i></i><i></i></div>' +
                    '<div class="bss-type"><b>Aa</b><b>Aa</b><b>Aa</b></div>' +
                    '<div class="bss-sheet"><u></u><u></u><u></u><u></u><u></u><u></u></div>' +
                    '</div></div>';
            }
        },
        website: {
            acts: [
                { en: 'Laying out the page', nl: 'De opbouw neerzetten' },
                { en: 'Filling in the content', nl: 'De inhoud invullen' },
                { en: 'Tuning performance', nl: 'Performance afstellen' },
                { en: 'Shipping it', nl: 'Live zetten' }
            ],
            html: function () {
                return '<span class="bss-live">LIVE</span>' +
                    '<div class="bss-ship">' +
                    '<div class="bss-wire"><b></b><b></b><b></b><b></b><b></b></div>' +
                    '<div class="bss-score">' +
                    '<svg viewBox="0 0 82 82" aria-hidden="true">' +
                    '<circle class="bg" cx="41" cy="41" r="34"></circle>' +
                    '<circle class="fg" cx="41" cy="41" r="34"></circle></svg>' +
                    '<span><u class="bss-num">0</u><small' + bilingual('SPEED', 'SNELHEID') + '</small></span>' +
                    '</div></div>' +
                    '<div class="bss-log"><span' + bilingual('build passed', 'build geslaagd') + '</span></div>';
            }
        },
        assets: {
            acts: [
                { en: 'Collecting the files', nl: 'Bestanden verzamelen' },
                { en: 'Checking every asset', nl: 'Elke asset controleren' },
                { en: 'Packaging it up', nl: 'Alles inpakken' },
                { en: 'Yours to keep', nl: 'Van jou, voorgoed' }
            ],
            html: function () {
                var files = [
                    ['logo.svg', '24 KB'], ['guidelines.pdf', '4.1 MB'],
                    ['ui-kit.fig', '18 MB'], ['icons.zip', '860 KB']
                ];
                return '<div class="bss-files">' + files.map(function (f, i) {
                    return '<div class="bss-file" style="--i:' + i + '">' +
                        '<span class="tick">' + GLYPHS['✓'] + '</span><span>' + f[0] +
                    '</span><span class="sz">' + f[1] + '</span></div>';
                }).join('') + '</div>' +
                    '<div class="bss-zip">km-dev-brand.zip</div>' +
                    '<div class="bss-bar"><i></i></div>';
            }
        }
    };
    var BS_ORDER = ['strategy', 'identity', 'website', 'assets'];

    /* advance data-act while the scene is on screen; pause when it isn't */
    function runScene(scene, kind) {
        var acts = BS_SCENES[kind].acts;
        var label = $('.bss-act', scene);
        var pips = $$('.bss-pip', scene);
        var act = 0, timer = null;

        function paint() {
            scene.setAttribute('data-act', String(act + 1));
            if (label) {
                label.classList.add('is-swap');
                setTimeout(function () {
                    label.setAttribute('data-en', acts[act].en);
                    label.setAttribute('data-nl', acts[act].nl);
                    label.textContent = acts[act][L()];
                    label.classList.remove('is-swap');
                }, 180);
            }
            pips.forEach(function (p, i) { p.classList.toggle('is-on', i === act); });
        }
        /* the performance score ticks up during its own act */
        var num = $('.bss-num', scene);
        var numRaf = null;
        function countTo(target, ms) {
            if (!num) return;
            cancelAnimationFrame(numRaf);
            var from = parseInt(num.textContent, 10) || 0;
            var t0 = performance.now();
            (function step(now) {
                var p = Math.min(1, (now - t0) / ms);
                num.textContent = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
                if (p < 1) numRaf = requestAnimationFrame(step);
            })(t0);
        }

        function tick() {
            act = (act + 1) % acts.length;
            paint();
            if (num) {
                if (act === 2) countTo(98, 1900);
                else if (act === 0) { cancelAnimationFrame(numRaf); num.textContent = '0'; }
            }
        }

        function start() {
            if (timer) return;
            paint();
            timer = setInterval(tick, BS_ACT_MS);
        }
        function stop() { clearInterval(timer); timer = null; }

        if ('IntersectionObserver' in window && !REDUCED) {
            new IntersectionObserver(function (entries) {
                entries.forEach(function (e) { e.isIntersecting ? start() : stop(); });
            }, { threshold: 0.25 }).observe(scene);
        } else {
            act = acts.length - 1; paint();
            if (num) num.textContent = '98';
        }
    }

    function initBrandSystem() {
        var sections = $$('.bs-section');
        if (!sections.length) return;

        sections.forEach(function (sec, i) {
            if (sec.dataset.kmDone) return;
            sec.dataset.kmDone = '1';

            var visual = $('.zigzag-visual', sec);
            var kind = sec.id === 'brand-assets' ? 'assets' :
                (BS_SCENES[sec.id] ? sec.id : BS_ORDER[i % BS_ORDER.length]);

            if (visual && BS_SCENES[kind]) {
                var ghost = el('div', 'bs-ghost', ('0' + (i + 1)).slice(-2));
                ghost.setAttribute('aria-hidden', 'true');
                visual.appendChild(ghost);
                observeLive(ghost, { once: true });

                var cfg = BS_SCENES[kind];
                var scene = el('div', 'bs-scene',
                    '<div class="bss-head">' +
                    '<i></i><span class="bss-act">' + cfg.acts[0][L()] + '</span>' +
                    '<span class="bss-pips">' + cfg.acts.map(function () {
                        return '<span class="bss-pip"></span>';
                    }).join('') + '</span>' +
                    '</div>' + cfg.html());
                scene.setAttribute('data-bs-scene', kind);
                scene.setAttribute('data-act', '1');
                scene.setAttribute('aria-hidden', 'true');
                visual.appendChild(scene);
                observeLive(scene);
                runScene(scene, kind);
            }

            /* checklist ticks draw themselves in, one after the other */
            $$('.bs-checklist li', sec).forEach(function (li, j) {
                li.style.transitionDelay = (j * 0.08) + 's';
                $$('.check-icon path', li).forEach(function (p) {
                    p.style.transitionDelay = (j * 0.08 + 0.18) + 's';
                });
                observeLive(li, { once: true });
            });
        });
        refreshI18n();
    }

    /* ======================================================================
       projects.html — the folders leaf through themselves
       One photo at a time is drawn up out of the folder, named, and tucked
       back in while the next one rises. The loop never blocks the button: it
       pauses on hover, focus and press, and the card stays fully clickable.
       ====================================================================== */
    var FOLDER_SETS = {
        websites: [
            ["foto's/nexafoto.png", 'Nexa'],
            ["foto's/wildcore.png", 'Wildcore Retreats'],
            ["foto's/fit-by.png", 'Fit by Zaalman'],
            ["foto's/tuintoppers.png", 'TuinToppersPro'],
            ["foto's/kainmckancylareinefoto.png", 'Kain Mckancy La Reine'],
            ["foto's/huizefeniks.png", 'Huize Feniks'],
            ["foto's/aurora.png", 'Aurora'],
            ["foto's/bitquiz.png", 'BitQuiz']
        ],
        brand: [
            ["foto's/brandaset.png", 'Brand assets'],
            ["foto's/Identity.png", 'Identity'],
            ["foto's/kmap.png", 'KMAP'],
            ["foto's/Website.png", 'Website']
        ],
        apps: [
            ["foto's/applogotelefoon.PNG", 'In productie']
        ]
    };
    var FOLDER_STEP_MS = 2600;

    function initFolders() {
        var cards = $$('.folder-card');
        if (!cards.length) return;

        cards.forEach(function (card, cardIndex) {
            if (card.dataset.kmDone) return;
            card.dataset.kmDone = '1';

            var key = card.getAttribute('data-folder') || '';
            var set = FOLDER_SETS[key] || [];
            var slots = $$('.folder-photo', card);
            if (!slots.length) return;

            /* the caption that names whatever is currently up */
            var visual = $('.folder-visual', card);
            var cap = el('span', 'folder-peek');
            cap.setAttribute('aria-hidden', 'true');
            if (visual) visual.appendChild(cap);

            /* press feedback that works for mouse and touch alike */
            card.classList.add('km-folder');
            card.addEventListener('pointerdown', function (e) {
                var r = card.getBoundingClientRect();
                var ink = el('span', 'km-press');
                ink.style.left = (e.clientX - r.left) + 'px';
                ink.style.top = (e.clientY - r.top) + 'px';
                card.appendChild(ink);
                setTimeout(function () { if (ink.parentNode) ink.parentNode.removeChild(ink); }, 700);
            });

            /* single-photo folders have nothing to leaf through, so they get
               the rise-and-settle beat without the swap */
            var multi = set.length > 1 && slots.length > 1;
            var step = 0, timer = null, imgIndex = 0;

            function imageOf(slot) { return slot.querySelector('image'); }

            function show(i) {
                var slot = slots[i % slots.length];
                slots.forEach(function (s) { s.classList.remove('is-up'); });
                slot.classList.add('is-up');
                card.setAttribute('data-km-up', String(i % slots.length));

                if (set.length) {
                    var entry = set[imgIndex % set.length];
                    if (multi) {
                        var img = imageOf(slot);
                        if (img) img.setAttribute('href', entry[0]);
                    }
                    cap.textContent = entry[1];
                    cap.classList.remove('is-swap');
                    imgIndex++;
                }
            }

            function rest() {
                slots.forEach(function (s) { s.classList.remove('is-up'); });
                card.removeAttribute('data-km-up');
                cap.classList.add('is-swap');
            }

            function onScreen() {
                var r = card.getBoundingClientRect();
                return r.bottom > 60 && r.top < (window.innerHeight || 0) - 60;
            }
            function handsOff() {
                /* the visitor is driving: hover, keyboard focus, or a modal */
                return card.matches(':hover') || card === document.activeElement ||
                    document.querySelector('.folder-modal.active');
            }

            /* One interval that never stops and decides on each beat whether to
               advance. Edge-triggered start/stop turned out to be easy to
               strand — a card could end up parked with the loop switched off. */
            function tick() {
                if (!onScreen() || handsOff()) { if (!handsOff()) rest(); return; }
                cap.classList.add('is-swap');
                setTimeout(function () {
                    if (!onScreen() || handsOff()) return;
                    step++; show(step);
                }, 260);
            }

            if (REDUCED) {
                slots[0].classList.add('is-up');
                card.setAttribute('data-km-up', '0');
                if (set.length) cap.textContent = set[0][1];
                return;
            }

            /* Each card is offset so the row never swaps in unison — one folder
               is always mid-lift while another is settling. */
            var offset = cardIndex * 820;
            setTimeout(function () { if (onScreen() && !handsOff()) show(step); }, 600 + offset);
            setTimeout(function () {
                timer = setInterval(tick, FOLDER_STEP_MS);
            }, 600 + offset);
        });
    }

    /* ======================================================================
       The black band gets a scene of its own on every page
       Which one is chosen from what the page actually contains, so each band
       tells that page's story rather than repeating the same loop everywhere.
       ====================================================================== */
    function ctaFlavour() {
        if ($('.folders-grid')) return 'ship';        /* projects  */
        if ($('.bs-section')) return 'orbit3';        /* the system */
        if ($('.tier-grid, .tier-card')) return 'ledger';  /* pricing */
        if ($('.philosophy-grid, .km-compound')) return 'growth'; /* about */
        return 'converge';                            /* home      */
    }

    var CTA_SCENES = {
        /* three trails run in from the edges and fuse into one point */
        /* The three trails hug the lower edge and fuse below the buttons, so
           they never run through the headline. preserveAspectRatio="none" so
           the meeting point maps to a fixed percentage of the band's height. */
        converge: function () {
            return '<svg viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true">' +
                '<path class="tr t1" pathLength="1" vector-effect="non-scaling-stroke" ' +
                'd="M-60,404 C170,398 390,378 600,352"></path>' +
                '<path class="tr t2" pathLength="1" vector-effect="non-scaling-stroke" ' +
                'd="M1260,404 C1030,398 810,378 600,352"></path>' +
                '<path class="tr t3" pathLength="1" vector-effect="non-scaling-stroke" ' +
                'd="M600,470 C600,428 600,388 600,352"></path>' +
                '</svg><span class="bloom"></span><span class="core"></span>';
        },
        /* work moving down the line and out the door */
        ship: function () {
            var frame = '<i></i>';
            var run = new Array(9).join(frame) + new Array(9).join(frame);
            return '<div class="track t1">' + run + '</div>' +
                '<div class="track t2">' + run + '</div>' +
                '<span class="gate"></span>';
        },
        /* three rings drifting until they line up, then a seam fires */
        orbit3: function () {
            return '<span class="ring r1"><i></i></span>' +
                '<span class="ring r2"><i></i></span>' +
                '<span class="ring r3"><i></i></span>' +
                '<span class="seam"></span>';
        },
        /* a field that keeps compounding, wave after wave */
        growth: function () {
            var bars = '';
            for (var i = 0; i < 46; i++) bars += '<i style="--i:' + i + '"></i>';
            return '<div class="bars">' + bars + '</div><span class="sweep"></span>';
        },
        /* line items arriving and settling under a single total */
        ledger: function () {
            function group(offset) {
                var rows = '';
                for (var i = 0; i < 4; i++) {
                    rows += '<span class="row" style="--i:' + (i + offset) + '"><u></u><b></b></span>';
                }
                return rows;
            }
            return '<div class="rows l">' + group(0) + '</div>' +
                '<div class="rows r">' + group(2) + '</div>' +
                '<span class="total"></span>';
        }
    };

    function initCtaScene() {
        var band = $('.cta-band');
        if (!band || $('.km-cta-fx', band)) return;
        if (REDUCED) return;

        var kind = ctaFlavour();
        var fx = el('div', 'km-cta-fx', CTA_SCENES[kind]());
        fx.setAttribute('data-fx', kind);
        fx.setAttribute('aria-hidden', 'true');
        band.insertBefore(fx, band.firstChild);

        /* the loops are long, so let them idle while the band is off screen */
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    fx.style.animationPlayState = e.isIntersecting ? '' : 'paused';
                    $$('*', fx).forEach(function (n) {
                        n.style.animationPlayState = e.isIntersecting ? '' : 'paused';
                    });
                });
            }, { threshold: 0.05 }).observe(band);
        }
    }

    /* --- scroll cue under the hero --- */
    function initHeroCue() {
        var hero = $('.hero .hero-text');
        if (!hero || $('.km-cue')) return;
        var next = $('.reveal-block') || $('.projects') || $('section:nth-of-type(2)');
        if (!next) return;
        if (!next.id) next.id = 'km-next';
        var cue = el('a', 'km-cue',
            '<span class="km-cue-rail"></span><span data-en="Scroll" data-nl="Scroll">Scroll</span>');
        cue.href = '#' + next.id;
        hero.appendChild(cue);
    }

    /* ======================================================================
       Boot
       ====================================================================== */
    function boot() {
        try { initPreloader(); } catch (e) {}
        try { initNav(); } catch (e) {}
        // Compact menu uses the existing page toggle without extra animation.
        try { initBrandSystem(); } catch (e) {}
        try { initCapabilities(); } catch (e) {}
        try { initStats(); } catch (e) {}
        try { initProcess(); } catch (e) {}
        try { initEyebrows(); } catch (e) {}
        try { initEdges(); } catch (e) {}
        try { initGenericReveals(); } catch (e) {}
        try { initCompound(); } catch (e) {}
        try { initValueCards(); } catch (e) {}
        try { initOrbit(); } catch (e) {}
        try { initFolders(); } catch (e) {}
        try { initCtaScene(); } catch (e) {}
        try { initCounters(); } catch (e) {}
        try { stripGlyphs(); } catch (e) {}
        /* i18n rewrites text on a language switch, so run the pass again */
        document.addEventListener('km:langchange', function () {
            setTimeout(function () { try { stripGlyphs(); } catch (e) {} }, 40);
        });
        try { initHeroCue(); } catch (e) {}

        /* Failsafe: nothing this file adds should ever be able to leave content
           permanently invisible. Anything still hidden after 2.5s is revealed. */
        setTimeout(function () {
            $$('.km-r:not(.is-live), .bs-checklist li:not(.is-live), .bs-scene:not(.is-live)')
                .forEach(function (n) {
                    if (n.getBoundingClientRect().top < window.innerHeight * 1.3) n.classList.add('is-live');
                });
        }, 2500);

        /* GSAP owns layout-sensitive triggers on some pages — nudge it. */
        window.addEventListener('load', function () {
            setTimeout(function () {
                if (window.ScrollTrigger && window.ScrollTrigger.refresh) window.ScrollTrigger.refresh();
            }, 400);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
