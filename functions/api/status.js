/* ==========================================================================
   /api/status: lab status panel backend (Cloudflare Pages Function)

   POST  machines push their status here every 5 minutes.
         Needs header  Authorization: Bearer <LAB_TOKEN>
   GET   the site reads the combined status from here.

   Needs, in the Cloudflare Pages project settings:
     - KV namespace binding   LAB_STATUS
     - secret env variable    LAB_TOKEN
   ========================================================================== */

/* Only these machines are accepted. Anything else is rejected. */
const MACHINES = ['saturnv', 'zimacube'];

/* Never store more than this, whatever gets sent */
const MAX_BODY = 2048;

function json(data, status = 200, extra = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
    });
}

async function tokenOk(request, env) {
    const header = request.headers.get('Authorization') || '';
    const given = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!env.LAB_TOKEN || !given) return false;
    const a = new TextEncoder().encode(given);
    const b = new TextEncoder().encode(env.LAB_TOKEN);
    if (a.byteLength !== b.byteLength) return false;
    return crypto.subtle.timingSafeEqual(a, b);
}

/* Keep only known fields, with the right types. Everything else is dropped,
   so a push can never put arbitrary data on the public page. */
function clean(body) {
    const out = {};
    const int = (v) => Number.isInteger(v) && v >= 0 && v < 1e9;
    if (int(body.uptime)) out.uptime = body.uptime;
    if (typeof body.wow_online === 'boolean') out.wow_online = body.wow_online;
    if (int(body.wow_bots)) out.wow_bots = body.wow_bots;
    if (typeof body.gbc2ws === 'string' && /^[A-Za-z0-9._-]{1,16}$/.test(body.gbc2ws)) out.gbc2ws = body.gbc2ws;
    return out;
}

export async function onRequestPost({ request, env }) {
    if (!(await tokenOk(request, env))) return json({ error: 'unauthorised' }, 401);

    const text = await request.text();
    if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);

    let body;
    try { body = JSON.parse(text); } catch (e) { return json({ error: 'bad json' }, 400); }
    if (!body || !MACHINES.includes(body.machine)) return json({ error: 'unknown machine' }, 400);

    const record = { ...clean(body), seen: Date.now() };
    await env.LAB_STATUS.put('machine:' + body.machine, JSON.stringify(record));
    return json({ ok: true });
}

export async function onRequestGet({ env }) {
    const machines = {};
    await Promise.all(MACHINES.map(async (m) => {
        const raw = await env.LAB_STATUS.get('machine:' + m);
        if (raw) machines[m] = JSON.parse(raw);
    }));
    return json({ now: Date.now(), machines }, 200, { 'Cache-Control': 'public, max-age=60' });
}
