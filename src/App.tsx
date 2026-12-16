import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import {
  createCloudSessionLog,
  deleteCloudSessionLog,
  ensureAndLoadUserWorkspace,
  saveCloudMemorization,
  saveCloudSettings,
  subscribeUserLogs,
} from './services/firestoreSync';
import type {
  MutqinSettings,
  MutqinState,
  RecitationCheckResult,
  SessionLog,
  SessionType,
  ThemeMode,
  WeeklyTargetMode,
} from './types/mutqin';
import {
  applySurahRange,
  buildSeedMutqinState,
  countUnresolvedRecitationMistakes,
} from './utils/mutqinLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { AppTab } from './components/TopBar';
import { DesktopAppShell, type ViewLayoutPreference } from './components/DesktopAppShell';
import { MobileAppShell } from './components/MobileAppShell';
import { DashboardView } from './components/DashboardView';
import { MemorizationPickerView } from './components/MemorizationPickerView';
import { RecitationCheckView } from './components/RecitationCheckView';
import { MutasyabihatView } from './components/MutasyabihatView';
import { StatsAndHistoryView } from './components/StatsAndHistoryView';
import { RemindersAndSettingsView } from './components/RemindersAndSettingsView';
import { LogSessionModal } from './components/LogSessionModal';
import { OfflineIndicator } from './components/PWAComponents';

const LOCAL_STORAGE_KEY = 'mutqin_workspace_v1';
const VIEW_LAYOUT_KEY = 'mutqin_view_layout_v1';
const RECITATION_CHECKS_KEY = 'mutqin_recitation_checks_v1';

const THEME_META_COLORS: Record<ThemeMode, string> = {
  light: '#FAF9F6',
  mushaf: '#F5EBD0',
  dark: '#101214',
  emerald: '#071713',
};

function loadInitialLocalState(): MutqinState {
  if (typeof window === 'undefined') return buildSeedMutqinState();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return buildSeedMutqinState();
    const parsed = JSON.parse(raw) as Partial<MutqinState>;
    const fallback = buildSeedMutqinState();
    return {
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      memorizedSurahIds: Array.isArray(parsed.memorizedSurahIds)
        ? parsed.memorizedSurahIds
        : fallback.memorizedSurahIds,
      memorizedJuzIds: Array.isArray(parsed.memorizedJuzIds)
        ? parsed.memorizedJuzIds
        : fallback.memorizedJuzIds,
      logs: Array.isArray(parsed.logs) ? parsed.logs : fallback.logs,
    };
  } catch {
    return buildSeedMutqinState();
  }
}

function loadInitialViewLayout(): ViewLayoutPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = window.localStorage.getItem(VIEW_LAYOUT_KEY);
    if (saved === 'desktop' || saved === 'mobile' || saved === 'auto') return saved;
  } catch {
    // ignore
  }
  return 'auto';
}

function loadInitialRecitationChecks(): RecitationCheckResult[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECITATION_CHECKS_KEY);
    const parsed = raw ? (JSON.parse(raw) as RecitationCheckResult[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function MutqinApp() {
  const [state, setState] = useState<MutqinState>(() => loadInitialLocalState());
  const [recitationChecks, setRecitationChecks] = useState<RecitationCheckResult[]>(() =>
    loadInitialRecitationChecks()
  );
  const [viewLayout, setViewLayout] = useState<ViewLayoutPreference>(() =>
    loadInitialViewLayout()
  );
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string>('');
  const [unauthorizedHost, setUnauthorizedHost] = useState<string>('');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalInitialType, setModalInitialType] = useState<SessionType>('murojaah');
  const [editingLog, setEditingLog] = useState<SessionLog | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = () => setIsDesktopViewport(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const handleChangeViewLayout = useCallback((next: ViewLayoutPreference) => {
    setViewLayout(next);
    try {
      window.localStorage.setItem(VIEW_LAYOUT_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  // Sync theme to documentElement + meta theme-color
  useEffect(() => {
    const theme = state.settings.theme;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark' || theme === 'emerald') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLORS[theme]);
    }
  }, [state.settings.theme]);

  // Persist local cache whenever state updates
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECITATION_CHECKS_KEY, JSON.stringify(recitationChecks.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [recitationChecks]);

  // Auth readiness & initial cloud workspace sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load workspace + subscribe logs when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    let unsubscribeLogs: (() => void) | undefined;

    const initCloud = async () => {
      setSyncing(true);
      setCloudError('');
      try {
        const loaded = await ensureAndLoadUserWorkspace(user, state);
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          settings: loaded.settings,
          memorizedSurahIds: loaded.memorizedSurahIds,
          memorizedJuzIds: loaded.memorizedJuzIds,
        }));

        unsubscribeLogs = subscribeUserLogs(
          user.uid,
          (cloudLogs) => {
            if (cancelled) return;
            setState((prev) => ({
              ...prev,
              logs: cloudLogs,
            }));
          },
          (err) => {
            if (!cancelled) setCloudError(err.message);
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCloudError(
            err instanceof Error ? err.message : 'Gagal menyinkronkan data cloud.'
          );
        }
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    void initCloud();
    return () => {
      cancelled = true;
      if (unsubscribeLogs) unsubscribeLogs();
    };
    // Only re-run when auth readiness or authenticated uid changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const handleSignInGoogle = useCallback(async () => {
    setCloudError('');
    setUnauthorizedHost('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const rawMessage = err instanceof Error ? err.message : String(err);

      if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host);
        setCloudError(
          `Domain "${host || 'ini'}" belum diizinkan untuk login Google di Firebase Authentication. Tambahkan domain tersebut di Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }
      if (code === 'auth/popup-blocked' || rawMessage.includes('auth/popup-blocked')) {
        setCloudError(
          'Jendela popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu klik Masuk Google lagi.'
        );
        return;
      }
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        rawMessage.includes('popup-closed-by-user')
      ) {
        setCloudError('Jendela login Google ditutup sebelum selesai. Silakan coba lagi.');
        return;
      }
      setCloudError(rawMessage || 'Proses masuk Google dibatalkan.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setCloudError('');
    setUnauthorizedHost('');
    await signOut(auth);
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<MutqinSettings>) => {
      setState((prev) => {
        const nextSettings = { ...prev.settings, ...patch };
        if (user) {
          setSyncing(true);
          void saveCloudSettings(user.uid, nextSettings)
            .catch((err) => setCloudError(err instanceof Error ? err.message : String(err)))
            .finally(() => setSyncing(false));
        }
        return { ...prev, settings: nextSettings };
      });
    },
    [user]
  );

  const handleUpdateMemorization = useCallback(
    (memorizedSurahIds: number[], memorizedJuzIds: number[]) => {
      setState((prev) => ({
        ...prev,
        memorizedSurahIds,
        memorizedJuzIds,
      }));
      if (user) {
        setSyncing(true);
        void saveCloudMemorization(user.uid, memorizedSurahIds, memorizedJuzIds)
          .catch((err) => setCloudError(err instanceof Error ? err.message : String(err)))
          .finally(() => setSyncing(false));
      }
    },
    [user]
  );

  const handleOpenLogModal = useCallback((type: SessionType = 'murojaah') => {
    setEditingLog(null);
    setModalInitialType(type);
    setModalOpen(true);
  }, []);

  const handleSubmitLog = useCallback(
    async (
      data: Omit<SessionLog, 'id' | 'createdAtMs' | 'updatedAtMs'>,
      options: { markSurahMemorized: boolean; editId?: string }
    ) => {
      const now = Date.now();
      const targetId =
        options.editId ?? `log_${now}_${Math.random().toString(36).slice(2, 7)}`;

      const nextLog: SessionLog = {
        ...data,
        id: targetId,
        uid: user?.uid,
        createdAtMs: editingLog?.createdAtMs ?? now,
        updatedAtMs: now,
      };

      setState((prev) => {
        const existingIndex = prev.logs.findIndex((l) => l.id === targetId);
        const updatedLogs =
          existingIndex >= 0
            ? prev.logs.map((l) => (l.id === targetId ? nextLog : l))
            : [nextLog, ...prev.logs];
        updatedLogs.sort((a, b) => {
          if (b.dateKey !== a.dateKey) return b.dateKey.localeCompare(a.dateKey);
          return b.createdAtMs - a.createdAtMs;
        });

        let nextSurahs = prev.memorizedSurahIds;
        let nextJuz = prev.memorizedJuzIds;
        if (options.markSurahMemorized) {
          const applied = applySurahRange(
            prev.memorizedSurahIds,
            data.surahId,
            data.surahId,
            'add'
          );
          nextSurahs = applied.memorizedSurahIds;
          nextJuz = applied.memorizedJuzIds;
        }

        return {
          ...prev,
          logs: updatedLogs,
          memorizedSurahIds: nextSurahs,
          memorizedJuzIds: nextJuz,
        };
      });

      if (user) {
        setSyncing(true);
        try {
          await createCloudSessionLog(user.uid, nextLog);
          if (options.markSurahMemorized) {
            const applied = applySurahRange(
              state.memorizedSurahIds,
              data.surahId,
              data.surahId,
              'add'
            );
            await saveCloudMemorization(
              user.uid,
              applied.memorizedSurahIds,
              applied.memorizedJuzIds
            );
          }
        } finally {
          setSyncing(false);
        }
      }
    },
    [editingLog?.createdAtMs, state.memorizedSurahIds, user]
  );

  const handleDeleteLog = useCallback(
    (logId: string) => {
      setState((prev) => ({
        ...prev,
        logs: prev.logs.filter((l) => l.id !== logId),
      }));
      if (user) {
        setSyncing(true);
        void deleteCloudSessionLog(user.uid, logId)
          .catch((err) => setCloudError(err instanceof Error ? err.message : String(err)))
          .finally(() => setSyncing(false));
      }
    },
    [user]
  );

  const handleSaveRecitationCheck = useCallback((result: RecitationCheckResult) => {
    setRecitationChecks((prev) => [result, ...prev].slice(0, 30));
  }, []);

  const handleToggleResolveCheck = useCallback((checkId: string) => {
    setRecitationChecks((prev) =>
      prev.map((c) => (c.id === checkId ? { ...c, resolved: !c.resolved } : c))
    );
  }, []);

  const handleDeleteRecitationCheck = useCallback((checkId: string) => {
    setRecitationChecks((prev) => prev.filter((c) => c.id !== checkId));
  }, []);

  const useDesktopShell = isDesktopViewport && viewLayout !== 'mobile';
  const unresolvedChecks = recitationChecks.filter(
    (c) => !c.resolved && c.daftarKesalahan.length > 0
  );
  const { unresolvedSessions } = countUnresolvedRecitationMistakes(recitationChecks);

  const pageContent = (
    <>
      {cloudError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--danger)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1.5">
            <p className="leading-relaxed">Sinkronisasi cloud: {cloudError}</p>
            {unauthorizedHost && (
              <div className="flex flex-wrap items-center gap-3">
                <code className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-mono-num text-[var(--text-primary)]">
                  {unauthorizedHost}
                </code>
                <a
                  href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline text-[var(--accent)] hover:opacity-80"
                >
                  Buka Authorized Domains di Firebase Console
                </a>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setCloudError('');
              setUnauthorizedHost('');
            }}
            className="font-semibold underline shrink-0 self-end sm:self-center"
          >
            Tutup
          </button>
        </div>
      )}

      {activeTab === 'beranda' && (
        <DashboardView
          user={user}
          authLoading={!authReady}
          syncing={syncing}
          settings={state.settings}
          memorizedSurahIds={state.memorizedSurahIds}
          logs={state.logs}
          onChangeTheme={(theme: ThemeMode) => handleUpdateSettings({ theme })}
          onChangeWeeklyTarget={(weeklyTargetMode: WeeklyTargetMode) =>
            handleUpdateSettings({ weeklyTargetMode })
          }
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOut()}
          onOpenLogModal={handleOpenLogModal}
          onNavigate={setActiveTab}
          isDesktopShell={useDesktopShell}
          unresolvedRecitationChecks={unresolvedChecks}
        />
      )}

      {activeTab === 'hafalan' && (
        <MemorizationPickerView
          memorizedSurahIds={state.memorizedSurahIds}
          memorizedJuzIds={state.memorizedJuzIds}
          onUpdateMemorization={handleUpdateMemorization}
          isDesktopShell={useDesktopShell}
        />
      )}

      {activeTab === 'koreksi' && (
        <RecitationCheckView
          checks={recitationChecks}
          onSaveCheckResult={handleSaveRecitationCheck}
          onToggleResolveCheck={handleToggleResolveCheck}
          onDeleteCheck={handleDeleteRecitationCheck}
          onLogSessionFromCheck={handleSubmitLog}
          isDesktopShell={useDesktopShell}
        />
      )}

      {activeTab === 'mutasyabihat' && (
        <MutasyabihatView
          memorizedSurahIds={state.memorizedSurahIds}
          onNavigate={setActiveTab}
          isDesktopShell={useDesktopShell}
        />
      )}

      {activeTab === 'statistik' && (
        <StatsAndHistoryView
          logs={state.logs}
          memorizedSurahIds={state.memorizedSurahIds}
          onEditLog={(log) => {
            setEditingLog(log);
            setModalOpen(true);
          }}
          onDeleteLog={handleDeleteLog}
          onOpenLogModal={handleOpenLogModal}
          isDesktopShell={useDesktopShell}
        />
      )}

      {activeTab === 'pengingat' && (
        <RemindersAndSettingsView
          user={user}
          syncing={syncing}
          settings={state.settings}
          viewLayout={viewLayout}
          isDesktopShell={useDesktopShell}
          isDesktopViewport={isDesktopViewport}
          onChangeViewLayout={handleChangeViewLayout}
          onUpdateSettings={handleUpdateSettings}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOut()}
        />
      )}
    </>
  );

  return (
    <>
      {useDesktopShell ? (
        <DesktopAppShell
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenLogModal={() => handleOpenLogModal('murojaah')}
          settings={state.settings}
          memorizedSurahIds={state.memorizedSurahIds}
          user={user}
          authLoading={!authReady}
          syncing={syncing}
          onChangeTheme={(theme: ThemeMode) => handleUpdateSettings({ theme })}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOut()}
          viewLayout={viewLayout}
          onChangeViewLayout={handleChangeViewLayout}
          unresolvedMistakesCount={unresolvedSessions}
        >
          {pageContent}
        </DesktopAppShell>
      ) : (
        <MobileAppShell
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenLogModal={() => handleOpenLogModal('murojaah')}
          isPreviewOnDesktop={viewLayout === 'mobile' && isDesktopViewport}
          onSwitchLayout={handleChangeViewLayout}
          unresolvedMistakesCount={unresolvedSessions}
        >
          {pageContent}
        </MobileAppShell>
      )}

      <LogSessionModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        editingLog={editingLog}
        memorizedSurahIds={state.memorizedSurahIds}
        onOpenMutasyabihat={() => setActiveTab('mutasyabihat')}
        onClose={() => {
          setModalOpen(false);
          setEditingLog(null);
        }}
        onSubmit={handleSubmitLog}
      />

      <OfflineIndicator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MutqinApp />
    </ErrorBoundary>
  );
}
