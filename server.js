// Servidor backend de ModaLima
// Sirve la página (desde ../frontend) y hace de proxy para la IA (la API key NUNCA sale al navegador).
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const AI_KEY = process.env.GEMINI_API_KEY || '';
const AI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, '..', 'frontend'))); // sirve index.html, app.js, style.css, img...

// Endpoint de IA: el navegador llama a /api/chat y el servidor llama a Gemini.
app.post('/api/chat', async (req, res) => {
  try {
    const { system, contents } = req.body || {};
    if (!Array.isArray(contents) || !contents.length) {
      return res.status(400).json({ error: 'Falta el contenido del mensaje.' });
    }
    if (!AI_KEY) {
      return res.status(500).json({ error: 'No hay clave de Gemini configurada en el servidor (.env).' });
    }
    const body = { contents };
    if (system) body.system_instruction = { parts: [{ text: system }] };

    const url = `https://generativelanguage.googleapis.com/v1/models/${encodeURIComponent(AI_MODEL)}:generateContent`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI_KEY },
      body: JSON.stringify(body)
    });
    const data = await resp.json();
    if (!resp.ok) {
      return res.status(resp.status).json({ error: data.error?.message || `Error ${resp.status}` });
    }
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '(respuesta vacía)';
    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: 'Error del servidor: ' + e.message });
  }
});

// Endpoint de estado para comprobar que el servidor y la clave están listos.
app.get('/api/status', (req, res) => {
  res.json({ ok: true, hasKey: !!AI_KEY, model: AI_MODEL });
});

app.listen(PORT, () => {
  console.log(`ModaLima corriendo en http://localhost:${PORT}`);
  console.log(`IA: ${AI_KEY ? 'clave configurada ✓' : 'SIN CLAVE (edita .env)'}`);
});
