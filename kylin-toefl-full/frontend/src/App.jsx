import { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import * as apiVocab from './api/vocab';
import * as apiWriting from './api/writing';

export default function App() {
  const [section, setSection] = useState('Vocabulary');
  const [lookupWord, setLookupWord] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [essay, setEssay] = useState('');
  const [writingFeedback, setWritingFeedback] = useState(null);

  useEffect(() => {
    document.title = 'Kylin TOEFL Interactive Learning Platform';
  }, []);

  async function handleLookup() {
    if (!lookupWord) return;
    const res = await apiVocab.lookup(lookupWord);
    setLookupResult(res);
  }

  async function handleWritingFeedback() {
    const res = await apiWriting.getFeedback(essay);
    setWritingFeedback(res);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <nav className="flex space-x-4 bg-white shadow p-3">
        {['Vocabulary','Reading','Listening','Writing','Speaking'].map(s => (
          <button key={s} onClick={() => setSection(s)} className={section===s?'bg-blue-500 text-white px-3 py-1 rounded':'bg-gray-200 px-3 py-1 rounded'}>{s}</button>
        ))}
      </nav>
      <main className="p-6">
        {section === 'Vocabulary' && (
          <div>
            <h2 className="text-xl font-semibold mb-3">Vocabulary Lookup</h2>
            <div className="flex gap-2">
              <input value={lookupWord} onChange={e=>setLookupWord(e.target.value)} placeholder="Type a word" className="border p-2 rounded" />
              <button onClick={handleLookup} className="bg-indigo-600 text-white px-3 py-2 rounded">Lookup</button>
            </div>
            {lookupResult && (
              <div className="mt-3 p-3 bg-white rounded shadow-sm">
                <p><strong>{lookupResult.word}</strong></p>
                <p>{lookupResult.meaning}</p>
                <p className="text-sm text-gray-600">{lookupResult.example}</p>
              </div>
            )}
          </div>
        )}

        {section === 'Writing' && (
          <div>
            <h2 className="text-xl font-semibold mb-3">Writing - Get AI Feedback</h2>
            <textarea value={essay} onChange={e=>setEssay(e.target.value)} className="w-full h-48 p-3 border rounded" />
            <div className="flex gap-2 mt-2">
              <button onClick={handleWritingFeedback} className="bg-indigo-600 text-white px-4 py-2 rounded">Get Feedback</button>
            </div>
            {writingFeedback && (
              <div className="mt-3 p-3 bg-white rounded shadow-sm">
                <p><strong>Score:</strong> {writingFeedback.score}/30</p>
                <p><strong>Suggestions:</strong></p>
                <ul className="list-disc ml-6">
                  {writingFeedback.suggestions.map((s,i)=>(<li key={i}>{s}</li>))}
                </ul>
              </div>
            )}
          </div>
        )}

        {section === 'Reading' && <div><h2 className="text-xl font-semibold">Reading (coming soon)</h2></div>}
        {section === 'Listening' && <div><h2 className="text-xl font-semibold">Listening (coming soon)</h2></div>}
        {section === 'Speaking' && <div><h2 className="text-xl font-semibold">Speaking (coming soon)</h2></div>}

      </main>
      <Footer />
    </div>
  );
}
