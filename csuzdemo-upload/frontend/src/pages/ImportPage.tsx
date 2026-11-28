import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileUp, Link2 } from 'lucide-react';
import { apiFetch } from '../api/client';

const MAPS = ['Mirage', 'Inferno', 'Dust2', 'Ancient', 'Anubis', 'Nuke', 'Overpass'];

export const ImportPage: React.FC = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [uploadMap, setUploadMap] = useState('Mirage');
  const [source, setSource] = useState<'FACEIT' | 'Premier'>('FACEIT');
  const [shareCode, setShareCode] = useState('');
  const [codeMap, setCodeMap] = useState('Inferno');
  const [faceitNick, setFaceitNick] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('demo', file);
      form.append('map_name', uploadMap);
      const res = await apiFetch<{ id: string; message: string }>('/matches/import/upload', {
        method: 'POST',
        body: form,
      });
      setMessage(res.message);
      setTimeout(() => navigate(`/matches/${res.id}`), 800);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCodeImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{ id: string; message: string }>('/matches/import/code', {
        method: 'POST',
        body: JSON.stringify({ source, code: shareCode, map_name: codeMap }),
      });
      setMessage(res.message);
      setTimeout(() => navigate(`/matches/${res.id}`), 800);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleFaceitSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{ message: string }>('/matches/import/faceit-sync', {
        method: 'POST',
        body: JSON.stringify({ nickname: faceitNick }),
      });
      setMessage(res.message);
      setTimeout(() => navigate('/matches'), 1000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black">Import CS2 Demo (Real Parser)</h1>
        <p className="text-xs md:text-sm opacity-65">
          Upload any genuine CS2 .dem file — parsed natively with @laihoe/demoparser2 for real scoreboard, rounds, killfeed, 2D coordinates &amp; highlights.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-[#30D158]/16 text-[#30D158] border border-[#30D158]/30 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-[#FF453A]/16 text-[#FF453A] border border-[#FF453A]/30 text-sm font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Manual .dem Upload */}
        <form onSubmit={handleUpload} className="fp-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileUp className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-lg font-bold">Upload .dem File</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold opacity-70 mb-1">Map</label>
            <select
              value={uploadMap}
              onChange={(e) => setUploadMap(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
            >
              {MAPS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <label
            className="block border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer hover:border-[#60A5FA]/60 transition-colors"
            style={{ borderColor: 'var(--c-border)' }}
          >
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <div className="text-sm font-semibold">
              {file ? file.name : 'Click to select .dem file (up to 250 MB)'}
            </div>
            <div className="text-xs opacity-55 mt-1">
              Files are stored locally in backend/uploads and ready for R2/S3 in production.
            </div>
          </label>

          <button type="submit" disabled={!file || busy} className="w-full fp-btn-primary py-3 text-sm disabled:opacity-45">
            {busy ? 'Uploading & Parsing...' : 'Upload & Analyze Match'}
          </button>
        </form>

        {/* Share Code / FACEIT ID */}
        <form onSubmit={handleCodeImport} className="fp-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-lg font-bold">FACEIT / Steam Share Code</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Platform</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as 'FACEIT' | 'Premier')}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value="FACEIT">FACEIT Match ID</option>
                <option value="Premier">Steam Premier Share Code</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Map</label>
              <select
                value={codeMap}
                onChange={(e) => setCodeMap(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                {MAPS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold opacity-70 mb-1">
              {source === 'FACEIT' ? 'FACEIT Match Room ID' : 'Steam Match Share Code (CSGO-XXXXX-...)'}
            </label>
            <input
              type="text"
              required
              value={shareCode}
              onChange={(e) => setShareCode(e.target.value)}
              placeholder={source === 'FACEIT' ? '1-a8f3b2c4-99d1-42b0-b721' : 'CSGO-AbCdE-12345-FgHiJ-67890-KlMnO'}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono outline-none"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            />
            {source === 'Premier' && (
              <p className="text-[11px] opacity-60 mt-1.5 leading-relaxed">
                Steam Match Share Code olish:{' '}
                <a
                  href="https://help.steampowered.com/en/wizard/HelpWithGameIssue/?appid=730&issueid=128"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#60A5FA] underline"
                >
                  Steam Game Authentication Code sahifasi &rarr;
                </a>
              </p>
            )}
          </div>

          <button type="submit" disabled={busy} className="w-full fp-btn-primary py-3 text-sm disabled:opacity-45">
            {busy ? 'Syncing Match...' : 'Import & Analyze'}
          </button>
        </form>
      </div>

      {/* Live FACEIT Data API Sync */}
      <form onSubmit={handleFaceitSync} className="fp-card p-6 flex flex-col sm:flex-row items-end gap-3">
        <div className="flex-1 w-full">
          <label className="block text-xs font-bold text-[#93C5FD] mb-1">
            Live FACEIT API v4 Match History Sync
          </label>
          <input
            type="text"
            value={faceitNick}
            onChange={(e) => setFaceitNick(e.target.value)}
            placeholder="Enter exact FACEIT nickname (requires FACEIT_API_KEY in Admin -> Auth Keys)"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
          />
        </div>
        <button type="submit" disabled={busy} className="fp-btn-primary px-6 py-2.5 text-sm shrink-0">
          Sync Live FACEIT Matches
        </button>
      </form>
    </div>
  );
};
