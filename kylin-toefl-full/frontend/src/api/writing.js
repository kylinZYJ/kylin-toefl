const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

export async function getFeedback(essay) {
  const res = await fetch(`${API_BASE}/api/writing/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ essay })
  });
  return await res.json();
}
