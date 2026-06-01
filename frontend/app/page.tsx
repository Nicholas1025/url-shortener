'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

const API_URL  = 'http://localhost/url-shortener/backend/shorten.php';
const DOMAIN   = 'short.me';
const STORE_KEY = 'shortme.links.v1';

interface LinkEntry {
  code: string;
  url: string;
  shortUrl: string;
  clicks: number;
  ts: number;
}

/* ────────── helpers ────────── */
function normalize(raw: string): string | null {
  let s = raw.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (!u.hostname.includes('.')) return null;
    return u.href;
  } catch {
    return null;
  }
}
function prettyHost(href: string): string {
  try { return new URL(href).hostname.replace(/^www\./, ''); } catch { return href; }
}
function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
function favicon(href: string): string {
  try { return `https://www.google.com/s2/favicons?domain=${new URL(href).hostname}&sz=64`; }
  catch { return ''; }
}
function timeAgo(ts: number): string {
  const d = (Date.now() - ts) / 1000;
  if (d < 60)    return 'just now';
  if (d < 3600)  return Math.floor(d / 60) + 'm ago';
  if (d < 86400) return Math.floor(d / 3600) + 'h ago';
  return Math.floor(d / 86400) + 'd ago';
}

/* ────────── icons ────────── */
const ILink = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </svg>
);
const ICopy = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="9" y="9" width="13" height="13" rx="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);
const ICheck = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M20 6 9 17l-5-5"/>
  </svg>
);
const IArrow = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
  </svg>
);
const IExternal = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M15 3h6v6"/><path d="M10 14 21 3"/>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
  </svg>
);
const ITrash = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);
const IAlert = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
  </svg>
);
const IBolt = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12z"/>
  </svg>
);

/* ────────── CopyButton ────────── */
interface CopyButtonProps { text: string; label?: boolean; big?: boolean; }

function CopyButton({ text, label, big }: CopyButtonProps) {
  const [done, setDone] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onClick = () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setDone(true);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setDone(false), 1600);
  };
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  return (
    <button
      className={'copy-btn' + (big ? ' big' : '') + (done ? ' done' : '')}
      onClick={onClick}
      aria-label="Copy short link"
    >
      <span className="copy-ico">
        {done
          ? <ICheck width={17} height={17} />
          : <ICopy width={16} height={16} />}
      </span>
      {label && <span>{done ? 'Copied' : 'Copy'}</span>}
    </button>
  );
}

/* ────────── LinkRow ────────── */
interface LinkRowProps {
  item: LinkEntry;
  idx: number;
  onVisit: (code: string, openUrl?: string) => void;
  onDelete: (code: string) => void;
}

function LinkRow({ item, idx, onVisit, onDelete }: LinkRowProps) {
  return (
    <div className="row" style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}>
      <div className="row-fav">
        <img
          src={favicon(item.url)}
          alt=""
          width={20}
          height={20}
          onError={(e) => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }}
        />
      </div>
      <div className="row-main">
        <div className="row-short">
          <span className="row-domain">{DOMAIN}/</span>
          <span className="row-code">{item.code}</span>
        </div>
        <a
          className="row-url"
          href={item.url}
          target="_blank"
          rel="noreferrer"
          onClick={() => onVisit(item.code)}
        >
          {truncate(item.url, 56)}
        </a>
      </div>
      <div className="row-meta">
        <div className="clicks" title={`${item.clicks} clicks`}>
          <span className="clicks-n">{item.clicks.toLocaleString()}</span>
          <span className="clicks-l">clicks</span>
        </div>
        <span className="row-time">{timeAgo(item.ts)}</span>
      </div>
      <div className="row-act">
        <CopyButton text={item.shortUrl} />
        <button
          className="icon-btn"
          title="Visit link"
          onClick={() => onVisit(item.code, item.url)}
        >
          <IExternal width={16} height={16} />
        </button>
        <button
          className="icon-btn danger"
          title="Delete"
          onClick={() => onDelete(item.code)}
        >
          <ITrash width={16} height={16} />
        </button>
      </div>
    </div>
  );
}

/* ────────── Main App ────────── */
export default function Home() {
  const [url,     setUrl]     = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<LinkEntry | null>(null);
  const [history, setHistory] = useState<LinkEntry[]>([]);
  const [toast,   setToast]   = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toastT   = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* load from localStorage */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const loaded = raw ? JSON.parse(raw) : null;
      if (Array.isArray(loaded) && loaded.length) setHistory(loaded);
    } catch { /* ignore */ }
  }, []);

  /* persist to localStorage */
  useEffect(() => {
    if (history.length) localStorage.setItem(STORE_KEY, JSON.stringify(history));
  }, [history]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const totals = history.reduce(
    (a, x) => ({ links: a.links + 1, clicks: a.clicks + x.clicks }),
    { links: 0, clicks: 0 }
  );

  /* submit — calls real PHP API */
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (loading) return;

    const trimmed = url.trim();
    if (!trimmed) {
      setError('Paste a link first — the field is empty.');
      inputRef.current?.focus();
      return;
    }
    const normalized = normalize(trimmed);
    if (!normalized) {
      setError("That doesn't look like a valid URL. Try something like example.com/page");
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);

    try {
      const res  = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong, please try again.');
        return;
      }

      const entry: LinkEntry = {
        code:     data.short_code,
        url:      normalized,
        shortUrl: data.short_url,
        clicks:   0,
        ts:       Date.now(),
      };
      setHistory((h) => [entry, ...h.filter((x) => x.url !== normalized)].slice(0, 30));
      setResult(entry);
      setUrl('');
    } catch {
      setError('Could not reach the server. Make sure XAMPP is running.');
    } finally {
      setLoading(false);
    }
  };

  const onVisit = (code: string, openUrl?: string) => {
    setHistory((h) => h.map((x) => x.code === code ? { ...x, clicks: x.clicks + 1 } : x));
    if (openUrl) flash(`Redirecting → ${prettyHost(openUrl)}`);
  };

  const onDelete = (code: string) => {
    setHistory((h) => h.filter((x) => x.code !== code));
    setResult((r) => (r && r.code === code ? null : r));
  };

  return (
    <>
      {/* ambient background */}
      <div className="ambient"><div className="grid" /></div>

      <div className="page-root">
        <main className="wrap">

          {/* ── top bar ── */}
          <header className="topbar">
            <div className="brand">
              <span className="brand-mark"><ILink width={17} height={17} /></span>
              <span className="brand-name">short<span className="dot">.</span>me</span>
            </div>
            <div className="stat-pills">
              <div className="pill">
                <span className="pill-n">{totals.links}</span>
                <span className="pill-l">links</span>
              </div>
              <div className="pill">
                <span className="pill-n">{totals.clicks.toLocaleString()}</span>
                <span className="pill-l">clicks</span>
              </div>
            </div>
          </header>

          {/* ── hero ── */}
          <section className="hero">
            <div className="eyebrow">
              <IBolt width={12} height={12} /> Instant link shortening
            </div>
            <h1 className="title">
              Shorten the web.<br />
              <span className="gradient-text">Share what matters.</span>
            </h1>
            <p className="sub">Turn long, messy URLs into clean, trackable links in one click.</p>
          </section>

          {/* ── form ── */}
          <form
            className={'shortener' + (error ? ' has-error' : '')}
            onSubmit={submit}
            noValidate
          >
            <div className="field">
              <span className="field-ico"><ILink width={18} height={18} /></span>
              <input
                ref={inputRef}
                className="input"
                type="text"
                placeholder="Paste a long URL — e.g. example.com/very/long/path"
                value={url}
                onChange={(e) => { setUrl(e.target.value); if (error) setError(''); }}
                spellCheck={false}
                autoComplete="off"
                autoFocus
              />
              <button
                className={'shorten-btn' + (loading ? ' loading' : '')}
                type="submit"
                disabled={loading}
              >
                {loading
                  ? <span className="spinner" aria-label="Shortening" />
                  : <><span>Shorten</span><IArrow width={17} height={17} /></>}
              </button>
            </div>
            <div className={'error-line' + (error ? ' show' : '')}>
              {error && <><IAlert width={14} height={14} /><span>{error}</span></>}
            </div>
          </form>

          {/* ── result ── */}
          {result && (
            <section className="result" key={result.code}>
              <div className="result-glow" />
              <div className="result-top">
                <span className="result-tag">
                  <ICheck width={13} height={13} /> Your short link is ready
                </span>
                <button className="result-x" onClick={() => setResult(null)} aria-label="Dismiss">×</button>
              </div>
              <div className="result-link">
                <div className="result-href">
                  <span className="result-domain">{DOMAIN}/</span>
                  <span className="result-code">{result.code}</span>
                </div>
                <CopyButton text={result.shortUrl} label big />
              </div>
              <div className="result-from">
                <span className="from-label">from</span>
                <span className="from-url">{truncate(result.url, 64)}</span>
              </div>
            </section>
          )}

          {/* ── history ── */}
          <section className="history">
            <div className="history-head">
              <h2>Your links</h2>
              {history.length > 0 && <span className="count">{history.length}</span>}
            </div>
            {history.length === 0 ? (
              <div className="empty">
                <div className="empty-ico"><ILink width={22} height={22} /></div>
                <p>No links yet. Shorten your first URL above.</p>
              </div>
            ) : (
              <div className="rows">
                {history.map((item, i) => (
                  <LinkRow
                    key={item.code}
                    item={item}
                    idx={i}
                    onVisit={onVisit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </section>

          <footer className="foot">
            Click counts update when you open a link · Links are saved to this browser
          </footer>
        </main>
      </div>

      {/* ── toast ── */}
      {toast && (
        <div className="toast">
          <IExternal width={14} height={14} />
          {toast}
        </div>
      )}
    </>
  );
}
