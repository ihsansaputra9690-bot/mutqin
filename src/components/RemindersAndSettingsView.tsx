import React, { useState } from 'react';
import { Bell, Check, Cloud, LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { MutqinSettings, ThemeMode, WeeklyTargetMode } from '../types/mutqin';
import { THEME_OPTIONS } from './ThemeStrip';
import { PWAInstallButton } from './PWAComponents';
import type { ViewLayoutPreference } from './DesktopAppShell';

interface RemindersAndSettingsViewProps {
  user: User | null;
  syncing: boolean;
  settings: MutqinSettings;
  viewLayout: ViewLayoutPreference;
  isDesktopShell?: boolean;
  isDesktopViewport?: boolean;
  onChangeViewLayout: (layout: ViewLayoutPreference) => void;
  onUpdateSettings: (patch: Partial<MutqinSettings>) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

export const RemindersAndSettingsView: React.FC<RemindersAndSettingsViewProps> = ({
  user,
  syncing,
  settings,
  viewLayout,
  isDesktopShell = false,
  isDesktopViewport = true,
  onChangeViewLayout,
  onUpdateSettings,
  onSignInGoogle,
  onSignOut,
}) => {
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [testBanner, setTestBanner] = useState<string>('');

  const handleRequestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      setTestBanner('Browser ini belum mendukung Notifikasi Web.');
      return;
    }
    const result = await Notification.requestPermission();
    setNotifStatus(result);
    if (result === 'granted') {
      new Notification('Mutqin — Pengingat Aktif', {
        body: `Murojaah pukul ${settings.murojaahReminderTime} · Hafalan Baru pukul ${settings.hafalanReminderTime}`,
        icon: '/pwa-192x192.png',
      });
      setTestBanner('Notifikasi browser aktif dan uji pengingat terkirim.');
    } else {
      setTestBanner('Izin notifikasi ditolak; pengingat tetap tampil di halaman Beranda.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Pengingat, Target & Tampilan
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Atur pengingat harian terpisah untuk Murojaah dan Hafalan Baru, mode tampilan ala Wahy, serta sinkronisasi akun Google.
        </p>
      </div>

      {/* Pengingat Harian Terpisah */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-6 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div
          className={`flex gap-4 ${
            isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
          }`}
        >
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Pengingat Harian Terpisah
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Pisahkan waktu menjaga hafalan lama (Murojaah) dengan waktu menambah hafalan baru.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestNotificationPermission()}
            className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] hover:opacity-85 whitespace-nowrap self-start"
          >
            <Bell className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {notifStatus === 'granted' ? 'Uji Notifikasi Browser' : 'Aktifkan Notifikasi Browser'}
            </span>
          </button>
        </div>

        {testBanner && (
          <p role="status" className="text-xs font-medium text-[var(--accent)]">
            {testBanner}
          </p>
        )}

        <div className={`grid gap-5 ${isDesktopShell ? 'grid-cols-2' : 'grid-cols-1 gap-4'}`}>
          {/* Reminder 1: Murojaah */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Pengingat Murojaah
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Mengulang hafalan yang sudah dimiliki
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Aktifkan pengingat murojaah"
                  checked={settings.murojaahReminderEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ murojaahReminderEnabled: e.target.checked })
                  }
                  className="w-5 h-5 accent-[var(--accent)] rounded"
                />
                <span className="text-xs font-medium">
                  {settings.murojaahReminderEnabled ? 'Aktif' : 'Nonaktif'}
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="murojaah-time"
                className="block text-xs text-[var(--text-secondary)] mb-1.5"
              >
                Jam Pengingat Murojaah
              </label>
              <input
                id="murojaah-time"
                type="time"
                disabled={!settings.murojaahReminderEnabled}
                value={settings.murojaahReminderTime}
                onChange={(e) =>
                  onUpdateSettings({ murojaahReminderTime: e.target.value })
                }
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm font-mono-num disabled:opacity-50"
              />
            </div>
          </div>

          {/* Reminder 2: Hafalan Baru */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Pengingat Hafalan Baru
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Menambah ayat atau surat baru setiap hari
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Aktifkan pengingat hafalan baru"
                  checked={settings.hafalanReminderEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ hafalanReminderEnabled: e.target.checked })
                  }
                  className="w-5 h-5 accent-[var(--accent)] rounded"
                />
                <span className="text-xs font-medium">
                  {settings.hafalanReminderEnabled ? 'Aktif' : 'Nonaktif'}
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="hafalan-time"
                className="block text-xs text-[var(--text-secondary)] mb-1.5"
              >
                Jam Pengingat Hafalan Baru
              </label>
              <input
                id="hafalan-time"
                type="time"
                disabled={!settings.hafalanReminderEnabled}
                value={settings.hafalanReminderTime}
                onChange={(e) =>
                  onUpdateSettings({ hafalanReminderTime: e.target.value })
                }
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm font-mono-num disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Target Tambahan Mingguan */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Target Tambahan Mingguan
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Pilih ritme penambahan hafalan baru yang sesuai dengan kesibukan Anda.
          </p>
        </div>

        <div className={`grid gap-4 ${isDesktopShell ? 'grid-cols-2' : 'grid-cols-1 gap-3'}`}>
          {(
            [
              {
                id: 'one_surah' as WeeklyTargetMode,
                title: '1 Pekan 1 Surat',
                desc: 'Fokus menuntaskan minimal 1 surat baru atau surat pilihan setiap pekan.',
              },
              {
                id: 'two_pages' as WeeklyTargetMode,
                title: '1 Pekan 2 Halaman',
                desc: 'Fokus menambah 2 halaman mushaf (sekitar 40 baris) secara bertahap per pekan.',
              },
            ]
          ).map((opt) => {
            const active = settings.weeklyTargetMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ weeklyTargetMode: opt.id })}
                aria-pressed={active}
                className={`text-left rounded-xl border p-4 min-h-[88px] flex items-start justify-between gap-3 transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{opt.title}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {opt.desc}
                  </p>
                </div>
                {active && (
                  <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Pilihan 4 Mode Tampilan ala Wahy */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Mode Tampilan Minimalis (ala Wahy)
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Pilih kenyamanan visual saat mencatat murojaah di pagi, siang, atau malam hari.
          </p>
        </div>

        <div className={`grid gap-3 ${isDesktopShell ? 'grid-cols-4' : 'grid-cols-2'}`}>
          {THEME_OPTIONS.map((opt) => {
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: opt.id as ThemeMode })}
                aria-pressed={active}
                className={`text-left rounded-xl border p-4 space-y-3 transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="w-6 h-6 rounded-lg border"
                      style={{
                        backgroundColor: opt.swatchBg,
                        borderColor: opt.swatchBorder,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: opt.swatchAccent }}
                    />
                  </div>
                  {active && (
                    <Check className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{opt.label}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{opt.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tata Letak Aplikasi: Desktop App vs Mobile App */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Tata Letak Aplikasi (Desktop App & Mobile App)
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Secara otomatis menyesuaikan ukuran layar, atau pilih tampilan khusus Desktop App maupun Mobile App.
          </p>
        </div>

        <div className={`grid gap-3 ${isDesktopShell ? 'grid-cols-3' : 'grid-cols-1'}`}>
          {(
            [
              {
                id: 'auto' as ViewLayoutPreference,
                title: 'Otomatis (Responsif)',
                desc: 'Desktop App di layar lebar, Mobile App di ponsel.',
              },
              {
                id: 'desktop' as ViewLayoutPreference,
                title: 'Versi Desktop App',
                desc: isDesktopViewport
                  ? 'Navigasi sidebar kiri lengkap & ruang kerja lebar.'
                  : 'Navigasi sidebar kiri lengkap (aktif pada layar lebar ≥ 1024px).',
              },
              {
                id: 'mobile' as ViewLayoutPreference,
                title: 'Versi Mobile App',
                desc: 'Tab navigasi bawah ergonomis & strip aktivitas pekanan.',
              },
            ]
          ).map((opt) => {
            const active = viewLayout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeViewLayout(opt.id)}
                aria-pressed={active}
                className={`text-left rounded-xl border p-4 space-y-1.5 transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{opt.title}</p>
                  {active && (
                    <Check className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sinkronisasi Cloud & PWA Install */}
      <div className={`grid gap-6 ${isDesktopShell ? 'grid-cols-2' : 'grid-cols-1 gap-5'}`}>
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Sinkronisasi Cloud Akun Google
            </h2>
          </div>
          {user ? (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                Masuk sebagai <strong className="text-[var(--text-primary)]">{user.displayName || user.email}</strong>
                {user.email ? ` (${user.email})` : ''}.{' '}
                {syncing ? 'Sedang menyinkronkan...' : 'Semua hafalan dan riwayat tersimpan di Firestore.'}
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                Hubungkan akun Google Anda untuk mencadangkan progres hafalan ke cloud dan membukanya di perangkat lain.
              </p>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium hover:opacity-90"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Masuk dengan Google</span>
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Aplikasi Web (PWA)
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Pasang Mutqin ke layar utama ponsel atau desktop untuk akses cepat dan pencatatan tetap berjalan saat offline.
          </p>
          <PWAInstallButton />
        </section>
      </div>
    </div>
  );
};
