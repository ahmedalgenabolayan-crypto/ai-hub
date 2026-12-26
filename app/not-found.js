import { APP_NAME } from '@/lib/brand';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="auth-wrap">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>404</h1>
        <p className="muted" style={{ marginBottom: 16 }}>
          الصفحة غير موجودة · Page not found
        </p>
        <Link className="btn primary" href="/">{APP_NAME}</Link>
      </div>
    </div>
  );
}
