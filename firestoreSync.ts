import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { MutqinSettings, MutqinState, SessionLog } from '../types/mutqin';
import { DEFAULT_SETTINGS } from '../utils/mutqinLogic';

function toValidSurahArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  return Array.from(
    new Set(val.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 114))
  )
    .slice(0, 114)
    .sort((a, b) => a - b);
}

function toValidJuzArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  return Array.from(
    new Set(val.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 30))
  )
    .slice(0, 30)
    .sort((a, b) => a - b);
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return Date.now();
}

export async function ensureAndLoadUserWorkspace(
  user: User,
  seedFallback: MutqinState
): Promise<{
  settings: MutqinSettings;
  memorizedSurahIds: number[];
  memorizedJuzIds: number[];
}> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const batch = writeBatch(db);
      const safeSurahs = toValidSurahArray(seedFallback.memorizedSurahIds);
      const safeJuz = toValidJuzArray(seedFallback.memorizedJuzIds);
      const safeSettings: MutqinSettings = {
        ...DEFAULT_SETTINGS,
        ...seedFallback.settings,
      };

      batch.set(userRef, {
        uid: user.uid,
        theme: safeSettings.theme,
        weeklyTargetMode: safeSettings.weeklyTargetMode,
        murojaahReminderEnabled: safeSettings.murojaahReminderEnabled,
        murojaahReminderTime: safeSettings.murojaahReminderTime,
        hafalanReminderEnabled: safeSettings.hafalanReminderEnabled,
        hafalanReminderTime: safeSettings.hafalanReminderTime,
        memorizedSurahIds: safeSurahs,
        memorizedJuzIds: safeJuz,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(privateRef, {
        uid: user.uid,
        email: (user.email ?? 'user@mutqin.app').slice(0, 200),
        displayName: (user.displayName ?? 'Hafizh').slice(0, 100),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      return {
        settings: safeSettings,
        memorizedSurahIds: safeSurahs,
        memorizedJuzIds: safeJuz,
      };
    }

    const data = snap.data();
    return {
      settings: {
        theme: ['light', 'mushaf', 'dark', 'emerald'].includes(String(data.theme))
          ? data.theme
          : DEFAULT_SETTINGS.theme,
        weeklyTargetMode:
          data.weeklyTargetMode === 'two_pages' ? 'two_pages' : 'one_surah',
        murojaahReminderEnabled: Boolean(data.murojaahReminderEnabled),
        murojaahReminderTime:
          typeof data.murojaahReminderTime === 'string' &&
          /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(data.murojaahReminderTime)
            ? data.murojaahReminderTime
            : DEFAULT_SETTINGS.murojaahReminderTime,
        hafalanReminderEnabled: Boolean(data.hafalanReminderEnabled),
        hafalanReminderTime:
          typeof data.hafalanReminderTime === 'string' &&
          /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(data.hafalanReminderTime)
            ? data.hafalanReminderTime
            : DEFAULT_SETTINGS.hafalanReminderTime,
      },
      memorizedSurahIds: toValidSurahArray(data.memorizedSurahIds),
      memorizedJuzIds: toValidJuzArray(data.memorizedJuzIds),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${userPath} | ${privatePath}`);
  }
}

export function subscribeUserLogs(
  uid: string,
  onLogs: (logs: SessionLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const logsPath = `users/${uid}/logs`;
  const logsQuery = query(collection(db, 'users', uid, 'logs'), where('uid', '==', uid), limit(200));

  return onSnapshot(
    logsQuery,
    (snapshot) => {
      const items: SessionLog[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          uid: String(d.uid),
          type: d.type === 'hafalan_baru' ? 'hafalan_baru' : 'murojaah',
          surahId: Number(d.surahId) || 1,
          surahName: String(d.surahName || 'Al-Fatihah'),
          juzNumber: Number(d.juzNumber) || 1,
          ayahFrom: Number(d.ayahFrom) || 1,
          ayahTo: Number(d.ayahTo) || 1,
          pagesCount: Number(d.pagesCount) || 1,
          quality:
            d.quality === 'mutqin' || d.quality === 'lancar' || d.quality === 'perlu_ulang'
              ? d.quality
              : 'lancar',
          dateKey: String(d.dateKey || ''),
          notes: String(d.notes || ''),
          createdAtMs: timestampToMs(d.createdAt),
          updatedAtMs: timestampToMs(d.updatedAt),
        };
      });
      items.sort((a, b) => {
        if (b.dateKey !== a.dateKey) return b.dateKey.localeCompare(a.dateKey);
        return b.createdAtMs - a.createdAtMs;
      });
      onLogs(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, logsPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCloudSettings(uid: string, settings: MutqinSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme: settings.theme,
      weeklyTargetMode: settings.weeklyTargetMode,
      murojaahReminderEnabled: settings.murojaahReminderEnabled,
      murojaahReminderTime: settings.murojaahReminderTime,
      hafalanReminderEnabled: settings.hafalanReminderEnabled,
      hafalanReminderTime: settings.hafalanReminderTime,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudMemorization(
  uid: string,
  memorizedSurahIds: number[],
  memorizedJuzIds: number[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      memorizedSurahIds: toValidSurahArray(memorizedSurahIds),
      memorizedJuzIds: toValidJuzArray(memorizedJuzIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudSessionLog(uid: string, log: SessionLog): Promise<void> {
  const safeId = log.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `log_${Date.now()}`;
  const path = `users/${uid}/logs/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'logs', safeId), {
      uid,
      type: log.type,
      surahId: Math.min(114, Math.max(1, Math.floor(log.surahId))),
      surahName: log.surahName.slice(0, 60),
      juzNumber: Math.min(30, Math.max(1, Math.floor(log.juzNumber))),
      ayahFrom: Math.max(1, Math.floor(log.ayahFrom)),
      ayahTo: Math.max(Math.floor(log.ayahFrom), Math.floor(log.ayahTo)),
      pagesCount: Math.min(604, Math.max(0.25, Number(log.pagesCount))),
      quality: log.quality,
      dateKey: log.dateKey.slice(0, 10),
      notes: log.notes.slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudSessionLog(uid: string, logId: string): Promise<void> {
  const path = `users/${uid}/logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'logs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
