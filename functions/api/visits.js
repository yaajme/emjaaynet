/* ==========================================================================
   /api/visits: visitor counter backend (Cloudflare Pages Function)

   GET   returns the current count:        {"count": 1828}
   POST  counts one new visitor, returns the new count.
         counter.js only POSTs once per browser, ever, so reloads and
         reading several pages don't add to it. No IPs or cookies are stored.

   Needs, in the Cloudflare Pages project settings:
     - D1 database binding   COUNTER_DB
   The table is created automatically on first use.
   ========================================================================== */

/* Where the count starts (a random number between 1000 and 2000, picked once) */
const SEED = 1828;

const CREATE = 'CREATE TABLE IF NOT EXISTS counter (name TEXT PRIMARY KEY, value INTEGER NOT NULL)';
const BUMP = "INSERT INTO counter (name, value) VALUES ('visitors', ?1) " +
             'ON CONFLICT(name) DO UPDATE SET value = value + 1 RETURNING value';
const READ = "SELECT value FROM counter WHERE name = 'visitors'";

function json(data, status = 200, extra = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
    });
}

/* Run a query; if the table doesn't exist yet, create it and try once more */
async function withTable(db, fn) {
    try {
        return await fn();
    } catch (e) {
        if (!/no such table/i.test(String(e && e.message))) throw e;
        await db.prepare(CREATE).run();
        return fn();
    }
}

export async function onRequestGet({ env }) {
    const row = await withTable(env.COUNTER_DB, () => env.COUNTER_DB.prepare(READ).first());
    return json({ count: row ? row.value : SEED }, 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestPost({ env }) {
    const row = await withTable(env.COUNTER_DB, () => env.COUNTER_DB.prepare(BUMP).bind(SEED + 1).first());
    return json({ count: row.value }, 200, { 'Cache-Control': 'no-store' });
}
