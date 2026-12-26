module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const { prompt, images = [] } = req.body || {};
  if (typeof prompt !== 'string' || prompt.length > 80000 || !Array.isArray(images) || images.length > 4)
    return res.status(400).json({ error: 'Bad request.' });

  const parts = images.map(data => ({ inline_data: { mime_type: 'image/jpeg', data } }));
  parts.push({ text: prompt });
  const model = process.env.MODEL || 'gemini-3.5-flash-lite';
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts }] })
  });
  const out = await r.json();
  if (!r.ok) {
    console.error(r.status, out.error);
    return res.status(r.status === 429 ? 429 : 502).json({ error: 'The AI service returned an error.' });
  }
  const text = (out.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) return res.status(502).json({ error: 'The AI gave no answer. Try again.' });
  res.status(200).json({ text });
};
