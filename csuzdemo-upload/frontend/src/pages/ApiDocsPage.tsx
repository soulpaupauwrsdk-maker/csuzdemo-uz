import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Download } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { apiFetch } from '../api/client';

interface OpenApiSpec {
  info: { title: string; version: string; description: string };
  paths: Record<string, Record<string, { summary: string; tags: string[] }>>;
}

export const ApiDocsPage: React.FC = () => {
  const [spec, setSpec] = useState<OpenApiSpec | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<OpenApiSpec>('/openapi.json').then(setSpec);
  }, []);

  const entries = spec
    ? Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.entries(methods).map(([method, meta]) => ({
          method: method.toUpperCase(),
          path,
          summary: meta.summary,
          tag: meta.tags?.[0] || 'Core',
        }))
      )
    : [];

  const filtered = entries.filter(
    (e) =>
      e.path.toLowerCase().includes(search.toLowerCase()) ||
      e.summary.toLowerCase().includes(search.toLowerCase()) ||
      e.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen" style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}>
      <header className="sticky top-0 z-30 h-14 px-4 md:px-8 flex items-center justify-between fp-glass border-b" style={{ borderColor: 'var(--c-border)' }}>
        <Link to="/"><BrandLogo /></Link>
        <div className="flex items-center gap-3">
          <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="fp-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> OpenAPI JSON
          </a>
          <Link to="/matches" className="fp-btn-primary px-4 py-1.5 text-xs">Open App</Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 py-10 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
            <Code2 className="w-4 h-4" /> Developer Portal · OpenAPI 3.1
          </div>
          <h1 className="text-3xl font-black">{spec?.info.title || 'CSUZDEMO REST API'}</h1>
          <p className="text-sm opacity-65">{spec?.info.description}</p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter endpoints (e.g. matches, render, admin, coins)..."
          className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
          style={{ background: 'var(--c-surface-1)', border: '1px solid var(--c-border)' }}
        />

        <div className="space-y-2.5">
          {filtered.map((ep) => (
            <div key={`${ep.method}-${ep.path}`} className="fp-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-black ${
                    ep.method === 'GET'
                      ? 'bg-[#0A84FF]/20 text-[#64D2FF]'
                      : ep.method === 'POST'
                      ? 'bg-[#30D158]/20 text-[#30D158]'
                      : 'bg-[#00E5A0]/20 text-[#38BDF8]'
                  }`}
                >
                  {ep.method}
                </span>
                <code className="text-sm font-mono font-bold">/api{ep.path}</code>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="opacity-75">{ep.summary}</span>
                <span className="px-2 py-0.5 rounded-full bg-white/8 text-[10px] font-semibold">{ep.tag}</span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
