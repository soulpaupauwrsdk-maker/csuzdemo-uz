import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';

export const LegalPage: React.FC<{ kind: 'terms' | 'privacy' }> = ({ kind }) => {
  return (
    <div className="min-h-screen" style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}>
      <header className="h-14 px-4 md:px-8 flex items-center justify-between fp-glass border-b" style={{ borderColor: 'var(--c-border)' }}>
        <Link to="/"><BrandLogo /></Link>
        <Link to="/" className="fp-btn-secondary px-4 py-1.5 text-xs">Home</Link>
      </header>
      <main className="max-w-3xl mx-auto px-4 md:px-8 py-12 space-y-6">
        <h1 className="text-3xl font-black">
          {kind === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        </h1>
        <div className="fp-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
          {kind === 'terms' ? (
            <>
              <p>CSUZDEMO (csuzdemo.uz) is an independent Counter-Strike 2 demo analytics and highlight rendering platform. It is not affiliated with Valve Corporation or FACEIT.</p>
              <p>Users retain full ownership of uploaded .dem files and rendered MP4 clips. Virtual coins are used exclusively for cloud video rendering jobs within the platform.</p>
              <p>Accounts authenticate via Steam OpenID 2.0, FACEIT OAuth2, or email/password.</p>
            </>
          ) : (
            <>
              <p>CSUZDEMO (csuzdemo.uz) stores only the minimum account metadata needed for authentication, match analytics, and render job history.</p>
              <p>Passwords are salted and hashed with scrypt. Uploaded demos are parsed natively and can be stored in Supabase Storage / Cloudflare R2 in production.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
