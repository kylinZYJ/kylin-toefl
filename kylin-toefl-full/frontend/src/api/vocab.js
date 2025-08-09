const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

export async function lookup(word) {
  const res = await fetch(`${API_BASE}/api/vocab/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word })
  });
  return await res.json();
}
