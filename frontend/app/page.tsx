'use client';

import { useState } from 'react';

const API_URL = 'http://localhost/url-shortener/backend/shorten.php';

export default function Home() {
  const [inputUrl, setInputUrl] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [copied, setCopied]     = useState(false);

  async function handleShorten(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setShortUrl('');
    setCopied(false);

    const trimmed = inputUrl.trim();
    if (!trimmed) {
      setError('Please enter a URL.');
      return;
    }

    setLoading(true);
    try {
      const res  = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong, please try again.');
      } else {
        setShortUrl(data.short_url);
      }
    } catch {
      setError('Could not reach the server. Make sure XAMPP is running.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg p-8">
        <h1 className="text-3xl font-bold text-indigo-700 mb-2 text-center">URL Shortener</h1>
        <p className="text-gray-500 text-center mb-8 text-sm">Paste a long link and get a short one instantly.</p>

        <form onSubmit={handleShorten} className="space-y-4">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="https://example.com/very/long/url"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold py-3 rounded-lg transition text-sm"
          >
            {loading ? 'Shortening…' : 'Shorten'}
          </button>
        </form>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {shortUrl && (
          <div className="mt-6 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-4">
            <p className="text-xs text-indigo-500 font-medium mb-2 uppercase tracking-wide">Your short link</p>
            <div className="flex items-center gap-2">
              <a
                href={shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-indigo-700 font-mono text-sm break-all hover:underline"
              >
                {shortUrl}
              </a>
              <button
                onClick={handleCopy}
                className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
