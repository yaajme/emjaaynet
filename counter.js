/* ==========================================================================
   counter.js: visitor counter, drawn as a green 7-segment display
   Counts each browser once, ever (remembered in localStorage).
   Visit any page with ?notme once per device to never be counted.
   Backend: functions/api/visits.js
   ========================================================================== */
(function () {
    'use strict';

    var COUNTED = 'emjaay-counted';
    var NOTME = 'emjaay-notme';
    var DIGITS = 6;

    /* which segments light up for each digit (a top, b top-right, c bottom-right,
       d bottom, e bottom-left, f top-left, g middle) */
    var MAP = {
        '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
        '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g'
    };

    var css = [
        '.vc { display: inline-flex; gap: 4px; padding: 6px 7px; margin: 4px 0 8px;',
        '      background: #0b0614; border: 1px solid var(--dark-color, #1a0f2b);',
        '      box-shadow: inset 0 0 8px rgba(0,0,0,.8), 0 1px 0 rgba(229,200,255,.25); }',
        '.vc-d { position: relative; width: 12px; height: 22px; }',
        '.vc-s { position: absolute; background: rgba(125,255,176,.07); border-radius: 1px; }',
        '.vc-s.on { background: #7dffb0; box-shadow: 0 0 4px rgba(125,255,176,.8), 0 0 9px rgba(125,255,176,.35); }',
        '.vc-a, .vc-d .vc-g, .vc-dd { left: 2px; width: 8px; height: 2px; }',
        '.vc-a { top: 0; }',
        '.vc-d .vc-g { top: 10px; }',
        '.vc-dd { bottom: 0; }',
        '.vc-b, .vc-c, .vc-e, .vc-f { width: 2px; height: 8px; }',
        '.vc-b { right: 0; top: 2px; }',
        '.vc-c { right: 0; bottom: 2px; }',
        '.vc-e { left: 0; bottom: 2px; }',
        '.vc-f { left: 0; top: 2px; }'
    ].join('\n');

    function store(fn) {
        try { return fn(window.localStorage); } catch (e) { return null; }
    }

    function render(box, text) {
        box.textContent = '';
        var panel = document.createElement('div');
        panel.className = 'vc';
        panel.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < text.length; i++) {
            var digit = document.createElement('span');
            digit.className = 'vc-d';
            var lit = MAP[text[i]] || '';
            'abcdefg'.split('').forEach(function (s) {
                var seg = document.createElement('span');
                /* "d" is .vc-dd because .vc-d is the digit itself */
                seg.className = 'vc-s vc-' + (s === 'd' ? 'dd' : s) + (lit.indexOf(s) >= 0 ? ' on' : '');
                digit.appendChild(seg);
            });
            panel.appendChild(digit);
        }
        box.appendChild(panel);
    }

    function show(box, count) {
        var text = String(count);
        while (text.length < DIGITS) text = '0' + text;
        render(box, text);
        box.setAttribute('aria-label', count + ' visitors');
    }

    function init() {
        var box = document.getElementById('visitor-counter');
        if (!box) return;

        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
        render(box, '------');
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', 'visitor counter loading');

        /* ?notme: never count this browser, then tidy the address bar */
        if (/[?&]notme(\b|=|&|$)/.test(location.search)) {
            store(function (s) { s.setItem(NOTME, '1'); });
            history.replaceState(null, '', location.pathname + location.hash);
        }

        var skip = store(function (s) { return s.getItem(NOTME) || s.getItem(COUNTED); });
        /* if storage is blocked, only read: better to miss one than count every reload */
        var countMe = skip === null && store(function () { return true; }) === true;

        fetch('/api/visits', { method: countMe ? 'POST' : 'GET', cache: 'no-store' })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (data) {
                if (countMe) store(function (s) { s.setItem(COUNTED, '1'); });
                show(box, data.count);
            })
            .catch(function () { /* leave the dashes up */ });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
