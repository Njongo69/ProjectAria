require('dotenv').config();
const express = require('express');
const path = require('path');
const multer = require('multer');
const { pipeline } = require('./services/pipeline');
const { speak } = require('./services/speak');
const { transcribe } = require('./services/transcribe');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'ProjectAria' }));

// Main pipeline: accepts image + optional text, returns AI response
app.post('/api/assist', upload.single('image'), async (req, res) => {
  try {
    const { text, language } = req.body;
    const image = req.file?.buffer;
    const result = await pipeline({ image, text, language: language || 'en' });
    res.json(result);
  } catch (err) {
    console.error('Pipeline error:', err);
    res.status(500).json({ error: 'Processing failed', details: err.message });
  }
});

// Text-to-speech endpoint
app.post('/api/speak', async (req, res) => {
  try {
    const { text, language } = req.body;
    const audio = await speak(text, language || 'en');
    res.set({ 'Content-Type': 'audio/mpeg', 'Content-Length': audio.length });
    res.send(audio);
  } catch (err) {
    console.error('Speak error:', err);
    res.status(500).json({ error: 'Speech synthesis failed' });
  }
});

// Speech-to-text endpoint
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    const { language } = req.body;
    const text = await transcribe(req.file.buffer, language || 'en-US');
    res.json({ text });
  } catch (err) {
    console.error('Transcribe error:', err);
    res.status(500).json({ error: 'Transcription failed' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ProjectAria running on port ${PORT}`));
