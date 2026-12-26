const http = require('http');
const fs = require('fs');
const path = require('path');

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.MODEL || 'gemini-3.5-flash-lite';
const PER_USER = Number(process.env.PER_USER_DAILY || 20);  // AI requests per visitor per day
const TOTAL = Number(process.env.TOTAL_DAILY || 200);       // AI requests for the whole site per day
let day = '', total = 0, users = new Map();

function allowed(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; users = new Map(); }
  const used = users.get(ip) || 0;
  if (used >= PER_USER || total >= TOTAL) return false;
  users.set(ip, used + 1); total++;
  return true;
}

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
}

async function ask(req, res) {
  const chunks = []; let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 6e6) return send(res, 413, { error: 'Upload is too large.' });
    chunks.push(c);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks)); } catch { return send(res, 400, { error: 'Bad request.' }); }
  const { prompt, images = [] } = body || {};
  if (typeof prompt !== 'string' || prompt.length > 80000 || !Array.isArray(images) || images.length > 4)
    return send(res, 400, { error: 'Bad request.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  if (!allowed(ip)) return send(res, 429, { error: 'Daily limit reached.' });

  const parts = images.map(data => ({ inline_data: { mime_type: 'image/jpeg', data } }));
  parts.push({ text: prompt });
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent', {
    method: 'POST',
    headers: { 'x-goog-api-key': KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts }] })
  });
  const out = await r.json();
  if (!r.ok) {
    console.error(r.status, out.error);
    return send(res, r.status === 429 ? 429 : 502, { error: 'The AI service returned an error. Try again later.' });
  }
  const text = (out.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) return send(res, 502, { error: 'The AI gave no answer. Try again.' });
  send(res, 200, { text });
}

if (!KEY) { console.error('Set GEMINI_API_KEY first.'); process.exit(1); }

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/ai')
    return ask(req, res).catch(e => { console.error(e); send(res, 500, { error: 'Server error.' }); });
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'public', 'index.html')).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('Running on port ' + (process.env.PORT || 3000)));
