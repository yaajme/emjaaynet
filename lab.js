/* ==========================================================================
   lab.js: lab status panel in the right sidebar
   Reads /api/status (see functions/api/status.js) and fills #lab-status.
   ========================================================================== */
(function () {
    'use strict';

    var STALE_MS = 15 * 60 * 1000;   /* no push for 15 min = offline */
    var REFRESH_MS = 2 * 60 * 1000;

    var css = [
        '#lab-status p { margin: 0 0 3px; }',
        '#lab-status .lab-on  { color: #b8ffcf; }',
        '#lab-status .lab-off { color: #ffb3c8; }',
        '#lab-status .lab-dim { opacity: .75; font-size: smaller; margin-top: 6px; }'
    ].join('\n');

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function fmtUptime(s) {
        var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
        if (d) return d + 'd ' + h + 'h';
        if (h) return h + 'h ' + m + 'm';
        return m + 'm';
    }

    function fmtAgo(ms) {
        var min = Math.round(ms / 60000);
        if (min < 1) return 'just now';
        if (min < 60) return min + ' min ago';
        var h = Math.round(min / 60);
        if (h < 48) return h + 'h ago';
        return Math.round(h / 24) + 'd ago';
    }

    /* one line: "<b>name</b>: ● online · extra" */
    function row(name, state, extra) {
        var p = el('p');
        p.appendChild(el('b', null, name));
        p.appendChild(document.createTextNode(': '));
        if (state === null) {
            p.appendChild(el('span', 'lab-dim', 'no data'));
        } else {
            p.appendChild(el('span', state ? 'lab-on' : 'lab-off', '● ' + (state ? 'online' : 'offline')));
        }
        if (extra) p.appendChild(document.createTextNode(' · ' + extra));
        return p;
    }

    function render(box, data) {
        var now = data.now || Date.now();
        var m = data.machines || {};
        var frag = document.createDocumentFragment();
        var newest = 0;

        function machine(name, rec) {
            if (!rec) return { line: row(name, null), fresh: false };
            newest = Math.max(newest, rec.seen);
            var fresh = now - rec.seen < STALE_MS;
            var extra = null;
            if (fresh && rec.uptime != null) {
                /* add the time since the push so it keeps counting */
                extra = 'up ' + fmtUptime(rec.uptime + Math.floor((now - rec.seen) / 1000));
            } else if (!fresh) {
                extra = 'last seen ' + fmtAgo(now - rec.seen);
            }
            return { line: row(name, fresh, extra), fresh: fresh };
        }

        var sat = machine('SaturnV', m.saturnv);
        frag.appendChild(sat.line);

        /* Turtle WoW runs on SaturnV: if SaturnV has gone quiet, so has the server */
        if (m.saturnv && m.saturnv.wow_online != null) {
            var wowUp = sat.fresh && m.saturnv.wow_online;
            var bots = wowUp && m.saturnv.wow_bots != null ? m.saturnv.wow_bots + ' bots' : null;
            frag.appendChild(row('turtle wow', wowUp, bots));
        } else {
            frag.appendChild(row('turtle wow', null));
        }

        frag.appendChild(machine('ZimaCube', m.zimacube).line);

        var build = (m.zimacube && m.zimacube.gbc2ws) || (m.saturnv && m.saturnv.gbc2ws);
        var gp = el('p');
        gp.appendChild(el('b', null, 'gbc2ws'));
        gp.appendChild(document.createTextNode(': ' + (build || '?')));
        frag.appendChild(gp);

        if (newest) frag.appendChild(el('p', 'lab-dim', 'updated ' + fmtAgo(now - newest)));

        box.textContent = '';
        box.appendChild(frag);
    }

    function load(box) {
        fetch('/api/status', { cache: 'no-cache' })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (data) { render(box, data); })
            .catch(function () {
                box.textContent = '';
                box.appendChild(el('p', null, 'lab status unavailable..'));
            });
    }

    function init() {
        var box = document.getElementById('lab-status');
        if (!box) return;
        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        load(box);
        setInterval(function () {
            if (!document.hidden) load(box);
        }, REFRESH_MS);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
