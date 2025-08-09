const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Use official OpenAI JS client
const { OpenAI } = require('openai');

const upload = multer({ dest: 'uploads/' });

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_KEY = process.env.OPENAI_API_KEY;
let openai = null;
if (OPENAI_KEY) {
  openai = new OpenAI({ apiKey: OPENAI_KEY });
  console.log('OpenAI client initialized.');
} else {
  console.log('No OPENAI_API_KEY found. Endpoints will run in mock mode.');
}

// --- Vocab lookup (optional: use OpenAI for definitions) ---
app.post('/api/vocab/lookup', async (req, res) => {
  const word = (req.body.word || '').trim();
  if (!word) return res.status(400).json({ error: 'word required' });

  if (!openai) {
    return res.json({
      word,
      meaning: `Mock meaning for "${word}"`,
      example: `Example usage of "${word}".`,
      synonyms: []
    });
  }

  try {
    const prompt = `Provide a short dictionary definition, a concise example sentence, and up to 4 synonyms for the single English word: "${word}". Output JSON with keys: meaning, example, synonyms.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // change to an available model in your account
      messages: [
        { role: 'system', content: 'You are a helpful dictionary assistant that outputs strict JSON.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 200,
      temperature: 0.2
    });

    // Extract assistant text (may need parsing)
    const text = response.choices?.[0]?.message?.content || response.choices?.[0]?.message || '';
    // Try to parse JSON from assistant
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      // Fallback: simple parsing heuristics
      parsed = { meaning: text.split('\n')[0] || '', example: '', synonyms: [] };
    }

    res.json({ word, ...parsed });
  } catch (err) {
    console.error('Vocab lookup error:', err);
    res.status(500).json({ error: 'OpenAI error', details: String(err) });
  }
});

// --- Reading analysis ---
app.post('/api/reading/analyze', async (req, res) => {
  const { questionId, userAnswer, correctAnswer, context } = req.body || {};
  if (!questionId) return res.status(400).json({ error: 'questionId required' });

  if (!openai) {
    const result = (userAnswer === correctAnswer) ? 'correct' : 'incorrect';
    return res.json({
      result,
      reason: result === 'correct' ? 'Good.' : 'Likely misread detail.',
      tips: result === 'correct' ? ['Well done.'] : ['Underline keywords and re-read.']
    });
  }

  try {
    const system = 'You are a TOEFL reading coach. Given the user answer and the context passage, explain why the answer is correct or incorrect and give 2-3 practical tips.';
    const userMsg = `QuestionId: ${questionId}\nUserAnswer: ${userAnswer}\nCorrectAnswer: ${correctAnswer}\nContext Passage: ${context || ''}\n\nProvide a JSON response with keys: result (correct/incorrect), reason, tips (array).`;
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMsg }
      ],
      max_tokens: 300,
      temperature: 0.3
    });

    const text = response.choices?.[0]?.message?.content || '';
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) {
      // graceful fallback
      parsed = { result: userAnswer === correctAnswer ? 'correct' : 'incorrect', reason: text.slice(0,300), tips: [] };
    }
    res.json(parsed);
  } catch (err) {
    console.error('Reading analyze error:', err);
    res.status(500).json({ error: 'OpenAI error', details: String(err) });
  }
});

// --- Listening analysis (sentence breakdown) ---
app.post('/api/listening/analyze', async (req, res) => {
  const { sentence } = req.body || {};
  if (!sentence) return res.status(400).json({ error: 'sentence required' });

  if (!openai) {
    const structure = sentence.split(',').map(s => s.trim()).slice(0,3);
    return res.json({ structure, vocabNotes: [], pronunciationTips: 'Listen for linking and weak forms.' });
  }

  try {
    const prompt = `Break down the following English sentence for an intermediate TOEFL learner. Provide:\n1) a simple grammatical structure mapping (subject / verb / object / modifiers),\n2) a short vocabulary notes array for up to 6 words (word + short meaning),\n3) 2 pronunciation tips.\nOutput strict JSON.`;
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert TOEFL listening instructor who outputs JSON.' },
        { role: 'user', content: `${prompt}\n\nSentence: ${sentence}` }
      ],
      max_tokens: 400,
      temperature: 0.2
    });
    const text = response.choices?.[0]?.message?.content || '';
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) {
      parsed = { structure: text.slice(0,300), vocabNotes: [], pronunciationTips: '' };
    }
    res.json(parsed);
  } catch (err) {
    console.error('Listening analyze error:', err);
    res.status(500).json({ error: 'OpenAI error', details: String(err) });
  }
});

// --- Writing feedback ---
app.post('/api/writing/feedback', async (req, res) => {
  const { essay } = req.body || {};
  if (!essay) return res.status(400).json({ error: 'essay required' });

  if (!openai) {
    const score = Math.min(30, Math.max(0, Math.floor(essay.length / 30)));
    return res.json({ score, strengths: ['Clear structure'], weaknesses: [], suggestions: [] });
  }

  try {
    const system = 'You are a TOEFL writing grader. Provide a numeric score out of 30 and constructive feedback in JSON.';
    const userMsg = `Grade the following TOEFL independent essay. Return JSON: { score: number, strengths: [..], weaknesses:[..], suggestions:[..] }\n\nEssay:\n${essay}`;
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMsg }
      ],
      max_tokens: 500,
      temperature: 0.3
    });

    const text = response.choices?.[0]?.message?.content || '';
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) {
      parsed = { score: null, strengths: [], weaknesses: [], suggestions: [`Fallback feedback: ${text.slice(0,300)}`] };
    }
    res.json(parsed);
  } catch (err) {
    console.error('Writing feedback error:', err);
    res.status(500).json({ error: 'OpenAI error', details: String(err) });
  }
});

// --- Speaking feedback ---
// Accept multipart form 'audio' -> transcribe via OpenAI then analyze with LLM
app.post('/api/speaking/feedback', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'audio file required' });

  const audioPath = path.join(__dirname, req.file.path);
  if (!openai) {
    // cleanup
    fs.unlinkSync(audioPath);
    return res.json({ score: 22, fluency: 'Good', pronunciation: 'Mostly clear', grammar: 'Minor errors', tips: ['Speak a bit slower'] });
  }

  try {
    // 1) Transcribe audio with OpenAI Whisper / audio models
    const stream = fs.createReadStream(audioPath);
    const transcription = await openai.audio.transcriptions.create({
      file: stream,
      model: 'gpt-4o-transcribe' // or 'whisper-1' depending on availability
    });

    const text = transcription.text || transcription?.data?.text || '';
    // 2) Ask LLM to evaluate the transcript for TOEFL speaking scoring
    const system = 'You are an expert TOEFL speaking rater. Given a transcript, provide: score (0-30), fluency comment, pronunciation comment, grammar comment, 3 practical tips. Output JSON.';
    const userMsg = `Transcript:\n${text}\n\nReturn JSON: { score: number, fluency: string, pronunciation: string, grammar: string, tips: [..] }`;

    const evalResp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMsg }
      ],
      max_tokens: 400,
      temperature: 0.3
    });

    const evalText = evalResp.choices?.[0]?.message?.content || '';
    let parsed;
    try { parsed = JSON.parse(evalText); } catch (e) {
      parsed = { score: null, fluency: '', pronunciation: '', grammar: '', tips: [`Fallback: ${evalText.slice(0,300)}`] };
    }

    // cleanup uploaded file
    fs.unlinkSync(audioPath);
    return res.json({ transcript: text, evaluation: parsed });
  } catch (err) {
    console.error('Speaking feedback error:', err);
    if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
    res.status(500).json({ error: 'OpenAI error', details: String(err) });
  }
});

// --- User progress (simple GET/POST to memory) ---
let _progress = {};
app.get('/api/user/progress', (req, res) => {
  res.json(_progress);
});
app.post('/api/user/progress', (req, res) => {
  _progress = req.body || _progress;
  res.json({ status: 'ok', progress: _progress });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Kylin backend (OpenAI-enabled) running on port ${PORT}`));
