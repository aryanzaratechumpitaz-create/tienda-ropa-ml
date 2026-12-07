// Función serverless de Vercel para el chat de Gemini.
// Vercel ejecuta este archivo cuando el frontend llama a /api/chat.
// La API key se configura en el panel de Vercel (Environment Variables) como GEMINI_API_KEY.

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const { system, contents } = req.body || {};
  if (!Array.isArray(contents) || !contents.length) {
    return res.status(400).json({ error: 'Falta el contenido del mensaje.' });
  }

  const AI_KEY = process.env.GEMINI_API_KEY || '';
  const AI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  if (!AI_KEY) {
    return res.status(500).json({ error: 'No hay clave de Gemini configurada. Agrega GEMINI_API_KEY en Vercel.' });
  }

  const body = { contents };
  if (system) body.system_instruction = { parts: [{ text: system }] };

  try {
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
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: 'Error del servidor: ' + e.message });
  }
};
