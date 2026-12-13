// Fluke Atlas — optional remote assistant server (the server boundary for the "Remote server" provider).
// The provider API key lives only in this process's environment; it never reaches the HTML, desktop app or APK.
//
//   node server/atlas-assistant-server.mjs --mock                 # deterministic mock for testing request/error flows
//   ANTHROPIC_API_KEY=... node server/atlas-assistant-server.mjs  # forwards to a provider (not verified in this release)
//
// Request:  POST /api/assistant  { question, lang, mode, context, excluded, ... }  (exactly what the app previewed)
// Response: { answer: [ { text, label? } ] }   label ∈ event | klaas | assume | conflict
import { createServer } from 'node:http';
const PORT = +(process.env.PORT || 8787);
const MOCK = process.argv.includes('--mock') || process.env.FA_MOCK === '1';
const ORIGINS = (process.env.FA_ALLOWED_ORIGINS || 'null,https://localhost,app://fluke').split(',');
const MODEL = process.env.FA_MODEL || '';
const LIMIT = 64 * 1024;
const SYSTEM = [
  'You answer questions about one selected case of Fluke Atlas, a study tool inspired by Brian Klaas\'s book Fluke.',
  'Use only the structured context provided. Keep the four labels distinct: event (stated in a source), klaas (Klaas\'s interpretation), assume (hypothesis), conflict (sources conflict).',
  'Never invent citations, statistics, dates or private motives. Say plainly when something is unknown. Hypothetical branches stay hypothetical.',
  'Reply as JSON: {"answer":[{"text":"...","label":"event|klaas|assume|conflict"}]} with short items in the user\'s language.'
].join(' ');
function cors(req, res) { const o = req.headers.origin || 'null'; if (ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); } }
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function mockAnswer(p) {
  if (p.question === 'timeout') return null;
  if (p.question === 'error') throw new Error('mock error');
  const sc = p.context && p.context.scene;
  return { answer: [{ text: `[mock] ${p.lang === 'en' ? 'Received your question' : 'Sorunuz alındı'}: ${p.question}` }, ...(sc ? [{ text: `${sc.date} — ${sc.place}`, label: 'event' }] : []), { text: p.lang === 'en' ? 'Mock server: no provider was called.' : 'Sahte sunucu: hiçbir sağlayıcı çağrılmadı.' }] };
}
async function providerAnswer(p) {
  const key = process.env.ANTHROPIC_API_KEY; if (!key || !MODEL) throw Object.assign(new Error('provider not configured'), { code: 503 });
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 900, system: SYSTEM, messages: [{ role: 'user', content: JSON.stringify({ question: p.question, lang: p.lang, mode: p.mode, context: p.context }) }] }) });
  if (!r.ok) throw Object.assign(new Error('provider error ' + r.status), { code: 502 });
  const data = await r.json(); const text = (data.content || []).map(c => c.text || '').join('');
  try { const j = JSON.parse(text); if (Array.isArray(j.answer)) return j; } catch (e) { }
  return { answer: [{ text }] };
}
createServer((req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.method !== 'POST' || req.url !== '/api/assistant') { send(res, 404, { error: 'not found' }); return; }
  let body = ''; req.on('data', c => { body += c; if (body.length > LIMIT) req.destroy(); });
  req.on('end', async () => {
    let p; try { p = JSON.parse(body); } catch (e) { send(res, 400, { error: 'bad json' }); return; }
    if (typeof p.question !== 'string' || !p.context || typeof p.context !== 'object') { send(res, 400, { error: 'bad request' }); return; }
    try {
      const a = MOCK ? mockAnswer(p) : await providerAnswer(p);
      if (a === null) return; /* mock timeout: never answer */
      send(res, 200, a);
    } catch (e) { send(res, e.code || 500, { error: 'upstream' }); }
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Fluke Atlas assistant server on http://127.0.0.1:${PORT}/api/assistant ${MOCK ? '(mock)' : '(provider)'}`));
