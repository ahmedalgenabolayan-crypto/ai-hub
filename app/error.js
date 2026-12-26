'use client';

import Link from 'next/link';

export default function ErrorPage({ error, reset }) {
  return (
    <div className="auth-wrap">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 20, marginBottom: 8 }}>Something went wrong</h1>
        <p className="muted" style={{ marginBottom: 8 }}>{error?.message || 'Unknown error'}</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
          <button className="btn" onClick={() => reset()}>Try again</button>
          <Link className="btn primary" href="/">Home</Link>
        </div>
      </div>
    </div>
  );
}
