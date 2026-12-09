/* ==========================================================================
   crt.js: Trinitron mode toggle + degauss Konami code
   Included in <head> of every page. Self-contained: injects its own CSS
   and adds the toggle to the footer.
   ========================================================================== */
(function () {
    'use strict';

    var KEY = 'emjaay-trinitron';
    var root = document.documentElement;

    function reducedMotion() {
        return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function loadPref() {
        try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; }
    }

    function savePref(on) {
        try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* private mode etc. */ }
    }

    /* ----------------------------------------------------------------------
       Styles
       ---------------------------------------------------------------------- */
    var css = [
        /* aperture grille + damper wires + vignette, fixed over the viewport */
        '#crt-overlay {',
        '  display: none; position: fixed; inset: 0; z-index: 9999; pointer-events: none;',
        '  background:',
        '    linear-gradient(transparent calc(33.3% - 1px), rgba(26,15,43,.18) calc(33.3% - 1px), rgba(26,15,43,.18) 33.3%, transparent 33.3%,',
        '                    transparent calc(66.6% - 1px), rgba(26,15,43,.18) calc(66.6% - 1px), rgba(26,15,43,.18) 66.6%, transparent 66.6%),',
        '    radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,.28) 100%),',
        '    repeating-linear-gradient(90deg, rgba(255,40,40,.05) 0 1px, rgba(40,255,80,.04) 1px 2px, rgba(60,80,255,.055) 2px 3px);',
        '}',
        'html.crt-on #crt-overlay { display: block; }',
        /* slight phosphor bloom on text */
        'html.crt-on body { text-shadow: 0 0 2px rgba(240,211,255,.45), 0 0 6px rgba(229,200,255,.18); }',

        /* power on / off */
        'html.crt-anim { background: #000; overflow-x: hidden; }',
        'html.crt-anim body { transform-origin: 50% var(--crt-oy, 50vh); }',
        'html.crt-poweron body { animation: crt-poweron .7s ease-out both; }',
        'html.crt-poweroff body { animation: crt-poweroff .35s ease-in both; }',
        '@keyframes crt-poweron {',
        '  0%   { transform: scale(.5, .004); filter: brightness(6); }',
        '  35%  { transform: scale(1, .004);  filter: brightness(5); }',
        '  70%  { transform: scale(1, 1.02);  filter: brightness(1.6); }',
        '  100% { transform: none;            filter: none; }',
        '}',
        '@keyframes crt-poweroff {',
        '  0%   { transform: none;            filter: none; }',
        '  60%  { transform: scale(1, .004);  filter: brightness(5); }',
        '  100% { transform: scale(0, .004);  filter: brightness(8); }',
        '}',

        /* degauss: damped wobble with rainbow colour fringe */
        'html.crt-degauss body { animation: crt-degauss 1.6s cubic-bezier(.2,.6,.3,1) both; }',
        '@keyframes crt-degauss {',
        '  0%   { transform: none;                                  filter: none; }',
        '  6%   { transform: skewX(4deg)  scale(1.03, .98) rotate(.6deg);  filter: hue-rotate(90deg)  saturate(2.2) drop-shadow(3px 0 rgba(255,0,80,.7)) drop-shadow(-3px 0 rgba(0,220,255,.7)); }',
        '  16%  { transform: skewX(-3deg) scale(.98, 1.02) rotate(-.5deg); filter: hue-rotate(200deg) saturate(2)   drop-shadow(-3px 0 rgba(255,220,0,.6)) drop-shadow(3px 0 rgba(120,0,255,.6)); }',
        '  28%  { transform: skewX(2deg)  scale(1.015, .99) rotate(.3deg); filter: hue-rotate(300deg) saturate(1.7) drop-shadow(2px 0 rgba(0,255,120,.5)) drop-shadow(-2px 0 rgba(255,0,160,.5)); }',
        '  42%  { transform: skewX(-1deg) scale(.995, 1.005);              filter: hue-rotate(160deg) saturate(1.4) drop-shadow(-1px 0 rgba(255,80,0,.4)); }',
        '  60%  { transform: skewX(.5deg);                                 filter: hue-rotate(60deg)  saturate(1.2); }',
        '  80%  { transform: skewX(-.2deg);                                filter: hue-rotate(15deg); }',
        '  100% { transform: none;                                  filter: none; }',
        '}',
        /* reduced motion: colour flash only, nothing moves */
        'html.crt-degauss-still body { animation: crt-degauss-still 1s ease-out both; }',
        '@keyframes crt-degauss-still {',
        '  0%   { filter: none; }',
        '  15%  { filter: hue-rotate(120deg) saturate(1.8); }',
        '  100% { filter: none; }',
        '}',

        /* footer toggle, styled like the site links */
        '.crt-toggle {',
        '  background: none; border: 0; padding: 0; font: inherit; font-weight: bold;',
        '  color: var(--light-color, #e5c8ff); text-decoration: dotted 1px underline; cursor: crosshair;',
        '}',
        '.crt-toggle:hover, .crt-toggle:focus { color: var(--mediumlight-color, #f0d3ff); text-shadow: 0 0 6px rgba(240,211,255,.7); }',
        '.crt-toggle:focus-visible { outline: 1px dotted var(--light-color, #e5c8ff); outline-offset: 2px; }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = 'crt-style';
    style.textContent = css;
    (document.head || root).appendChild(style);

    /* Apply the saved state right away (this runs in <head>) so there's no flash */
    if (loadPref()) root.classList.add('crt-on');

    /* Transforms scale around the middle of what's on screen, not the page */
    function setOrigin() {
        root.style.setProperty('--crt-oy', (window.scrollY + window.innerHeight / 2) + 'px');
    }

    /* Run a class-driven animation on <html>, restarting it if already running */
    function play(cls, done) {
        setOrigin();
        root.classList.remove(cls);
        void root.offsetWidth;   /* force reflow so the animation restarts */
        root.classList.add('crt-anim', cls);
        var finish = function (e) {
            if (e && e.target !== document.body) return;
            document.body.removeEventListener('animationend', finish);
            root.classList.remove('crt-anim', cls);
            if (done) done();
        };
        document.body.addEventListener('animationend', finish);
    }

    /* ----------------------------------------------------------------------
       Trinitron toggle
       ---------------------------------------------------------------------- */
    var button;

    function updateButton() {
        if (!button) return;
        var on = root.classList.contains('crt-on');
        button.textContent = '[ trinitron: ' + (on ? 'on' : 'off') + ' ]';
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    function setTrinitron(on) {
        savePref(on);
        if (reducedMotion()) {
            root.classList.toggle('crt-on', on);
            updateButton();
            return;
        }
        if (on) {
            root.classList.add('crt-on');
            updateButton();
            play('crt-poweron');
        } else {
            play('crt-poweroff', function () {
                root.classList.remove('crt-on');
                updateButton();
            });
        }
    }

    /* ----------------------------------------------------------------------
       Degauss thunk (Web Audio, no file needed)
       ---------------------------------------------------------------------- */
    var audio;

    function thunk() {
        try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            audio = audio || new AC();
            var t = audio.currentTime;
            var out = audio.createGain();
            out.gain.value = 0.35;
            out.connect(audio.destination);

            /* the relay clunk: a short low sine drop */
            var osc = audio.createOscillator();
            var g = audio.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.exponentialRampToValueAtTime(40, t + 0.18);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(1, t + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
            osc.connect(g).connect(out);
            osc.start(t);
            osc.stop(t + 0.32);

            /* the coil hum: 50Hz mains buzz fading out */
            var hum = audio.createOscillator();
            var hg = audio.createGain();
            hum.type = 'sawtooth';
            hum.frequency.value = 50;
            var lp = audio.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 400;
            hg.gain.setValueAtTime(0.0001, t);
            hg.gain.exponentialRampToValueAtTime(0.25, t + 0.05);
            hg.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
            hum.connect(lp).connect(hg).connect(out);
            hum.start(t);
            hum.stop(t + 1.45);
        } catch (e) { /* no sound, no problem */ }
    }

    function degauss() {
        thunk();
        play(reducedMotion() ? 'crt-degauss-still' : 'crt-degauss');
    }

    /* ----------------------------------------------------------------------
       Konami code: up up down down left right left right b a
       ---------------------------------------------------------------------- */
    var CODE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft',
                'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
    var pos = 0;

    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target;
        if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;

        var k = (e.key || '').toLowerCase();
        if (k === CODE[pos]) {
            pos++;
            if (pos === CODE.length) {
                pos = 0;
                degauss();
            }
        } else {
            pos = (k === CODE[0]) ? 1 : 0;
        }
    });

    /* ----------------------------------------------------------------------
       DOM setup
       ---------------------------------------------------------------------- */
    function init() {
        var overlay = document.createElement('div');
        overlay.id = 'crt-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        /* outside <body> so body transforms don't move it */
        root.appendChild(overlay);

        button = document.createElement('button');
        button.type = 'button';
        button.className = 'crt-toggle';
        button.title = 'aperture grille overlay';
        button.addEventListener('click', function () {
            setTrinitron(!root.classList.contains('crt-on'));
        });
        updateButton();

        var p = document.createElement('p');
        p.appendChild(button);
        (document.querySelector('.footer') || document.body).appendChild(p);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
