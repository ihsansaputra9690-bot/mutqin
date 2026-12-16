import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="text-xs text-[var(--text-secondary)]">
        Terpasang sebagai aplikasi (Standalone)
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 ${
          variant === 'compact' ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Instal Aplikasi Mutqin</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 ${
          variant === 'compact' ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>{isIOS ? 'Cara Instal di iOS' : 'Instal sebagai PWA'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4 text-[var(--text-primary)]">
            <h3 id="pwa-guide-title" className="text-base font-semibold">
              {isIOS ? 'Pasang Mutqin di iPhone / iPad' : 'Pasang Mutqin di Perangkat'}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {isIOS
                ? '1. Ketuk ikon Bagikan (Share) di bilah Safari.\n2. Gulir ke bawah lalu pilih "Tambahkan ke Layar Utama" (Add to Home Screen).'
                : 'Buka menu browser Anda (ikon titik tiga atau ikon instal di bilah alamat) lalu pilih "Instal Mutqin" atau "Tambahkan ke Layar Utama".'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-sm"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--accent-warm)]" aria-hidden="true" />
      <span>Mode Offline — Data tersimpan lokal & akan tersinkronisasi saat online.</span>
    </div>
  );
};
