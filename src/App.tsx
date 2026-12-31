import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  Settings,
  UtensilsCrossed,
} from 'lucide-react';
import CardioView from './components/CardioView';
import DashboardView from './components/DashboardView';
import NutritionView from './components/NutritionView';
import SettingsView, { SyncStatus } from './components/SettingsView';
import SubstituteModal from './components/SubstituteModal';
import WeeklyPrintReport from './components/WeeklyPrintReport';
import WorkoutView from './components/WorkoutView';
import {
  auth,
  db,
  ensureAnonymousAuth,
  generateSyncId,
  handleFirestoreError,
  OperationType,
  sanitizeSyncId,
  SYNC_COLLECTION,
  SYNC_ID_STORAGE_KEY,
  testConnection,
} from './firebase';
import {
  DEFAULT_NUTRITION_GOALS,
  DEFAULT_SPLITS,
  STORAGE_KEY,
} from './data/catalog';
import {
  ActiveWorkout,
  BodyMetric,
  CardioLog,
  DropReasonMap,
  ExportPayload,
  FoodItem,
  NutritionGoals,
  NutritionLog,
  SetType,
  SubstituteModalState,
  TabId,
  ToastMessage,
  WorkoutRecord,
  WorkoutSplit,
} from './types';
import {
  computeWorkoutMetrics,
  getTodayISO,
  playRestBeep,
} from './utils/metrics';

const CURRENT_SPLITS_VERSION = 2;

interface PersistedState {
  splitsVersion?: number;
  splits: WorkoutSplit[];
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  gutNotesByDate: Record<string, string>;
  customFoods: FoodItem[];
  dropReasons: DropReasonMap;
}

const buildSeedState = (): PersistedState => ({
  splitsVersion: CURRENT_SPLITS_VERSION,
  splits: DEFAULT_SPLITS,
  history: [],
  cardioLogs: [],
  bodyMetrics: [],
  nutritionLogs: [],
  nutritionGoals: DEFAULT_NUTRITION_GOALS,
  waterByDate: {},
  gutNotesByDate: {},
  customFoods: [],
  dropReasons: {},
});

const stripSplitSubtitle = (name: string): string => name.replace(/\s*\([^)]*\)\s*$/, '').trim();

const normalizeExKey = (name: string): string =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const normalizePersistedState = (parsed: Partial<PersistedState>): PersistedState => {
  const needsPdfMigration = (Number(parsed.splitsVersion) || 0) < CURRENT_SPLITS_VERSION;
  const normalizedSplits =
    !needsPdfMigration && Array.isArray(parsed.splits) && parsed.splits.length
      ? parsed.splits.map((s) => {
          const defaultSplit = DEFAULT_SPLITS.find((ds) => ds.id === s.id);
          return {
            ...s,
            name: stripSplitSubtitle(s.name),
            focus: '',
            exercises: (s.exercises || []).map((ex) => {
              const matched = defaultSplit?.exercises.find(
                (de) => normalizeExKey(de.name) === normalizeExKey(ex.name)
              );
              return {
                ...ex,
                hasWarmup: ex.hasWarmup ?? matched?.hasWarmup ?? false,
                hasAdjustments: ex.hasAdjustments ?? matched?.hasAdjustments ?? true,
              };
            }),
          };
        })
      : DEFAULT_SPLITS;
  const normalizedHistory = Array.isArray(parsed.history)
    ? parsed.history.map((h) => ({ ...h, splitName: stripSplitSubtitle(h.splitName) }))
    : [];
  return {
    splitsVersion: CURRENT_SPLITS_VERSION,
    splits: normalizedSplits,
    history: normalizedHistory,
    cardioLogs: Array.isArray(parsed.cardioLogs) ? parsed.cardioLogs : [],
    bodyMetrics: Array.isArray(parsed.bodyMetrics) ? parsed.bodyMetrics : [],
    nutritionLogs: Array.isArray(parsed.nutritionLogs) ? parsed.nutritionLogs : [],
    nutritionGoals: { ...DEFAULT_NUTRITION_GOALS, ...(parsed.nutritionGoals || {}) },
    waterByDate: parsed.waterByDate && typeof parsed.waterByDate === 'object' ? parsed.waterByDate : {},
    gutNotesByDate:
      parsed.gutNotesByDate && typeof parsed.gutNotesByDate === 'object' ? parsed.gutNotesByDate : {},
    customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
    dropReasons: parsed.dropReasons && typeof parsed.dropReasons === 'object' ? parsed.dropReasons : {},
  };
};

const loadInitialState = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    return normalizePersistedState(JSON.parse(raw) as Partial<PersistedState>);
  } catch {
    return buildSeedState();
  }
};

const loadInitialSyncId = (): string => {
  try {
    const saved = localStorage.getItem(SYNC_ID_STORAGE_KEY);
    if (saved) {
      const cleaned = sanitizeSyncId(saved);
      if (cleaned.length >= 4) return cleaned;
    }
    const created = generateSyncId();
    localStorage.setItem(SYNC_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateSyncId();
  }
};

const getFriendlyFirebaseError = (error: unknown): string => {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('operation-not-allowed') || msg.includes('admin-restricted-operation')) {
    return 'Ative o login "Anônimo" no Firebase Console (Authentication → Sign-in method) para habilitar a sincronização.';
  }
  if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'Permissão negada no Firestore. Atualize as Regras no Firebase Console (veja o arquivo firestore.rules).';
  }
  if (msg.includes('offline') || msg.includes('network')) {
    return 'Sem conexão com o Firebase no momento. Os dados continuam salvos localmente.';
  }
  return 'Não foi possível sincronizar com o Firebase agora. Verifique as configurações no Console.';
};

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
  { id: 'workout', label: 'Treino', icon: Dumbbell },
  { id: 'cardio', label: 'Cardio', icon: Activity },
  { id: 'nutrition', label: 'Nutrição', icon: UtensilsCrossed },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [splits, setSplits] = useState<WorkoutSplit[]>(initial.splits);
  const [history, setHistory] = useState<WorkoutRecord[]>(initial.history);
  const [cardioLogs, setCardioLogs] = useState<CardioLog[]>(initial.cardioLogs);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>(initial.bodyMetrics);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>(initial.nutritionLogs);
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>(initial.nutritionGoals);
  const [waterByDate, setWaterByDate] = useState<Record<string, number>>(initial.waterByDate);
  const [gutNotesByDate, setGutNotesByDate] = useState<Record<string, string>>(initial.gutNotesByDate);
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(initial.customFoods);
  const [dropReasons, setDropReasons] = useState<DropReasonMap>(initial.dropReasons);

  // Active workout & timer
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [restSeconds, setRestSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [inactiveMinutes, setInactiveMinutes] = useState(0);

  // Substitute modal
  const [substituteModal, setSubstituteModal] = useState<SubstituteModalState | null>(null);

  // Firebase cloud sync state
  const [syncId, setSyncId] = useState<string>(() => loadInitialSyncId());
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const clientIdRef = useRef<string>(`c-${Math.random().toString(36).slice(2, 10)}`);
  const hasHydratedRemoteRef = useRef<boolean>(false);
  const skipNextPushRef = useRef<boolean>(false);
  const lastPushedJsonRef = useRef<string>('');

  const toastRef = useRef<ToastMessage | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  toastRef.current = toast;

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = Date.now();
    setToast({ id, text, type });
    window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 3400);
  }, []);

  const applyPersistedState = useCallback((next: PersistedState) => {
    setSplits(next.splits);
    setHistory(next.history);
    setCardioLogs(next.cardioLogs);
    setBodyMetrics(next.bodyMetrics);
    setNutritionLogs(next.nutritionLogs);
    setNutritionGoals(next.nutritionGoals);
    setWaterByDate(next.waterByDate);
    setGutNotesByDate(next.gutNotesByDate);
    setCustomFoods(next.customFoods);
    setDropReasons(next.dropReasons);
  }, []);

  const currentPayload: PersistedState = useMemo(
    () => ({
      splitsVersion: CURRENT_SPLITS_VERSION,
      splits,
      history,
      cardioLogs,
      bodyMetrics,
      nutritionLogs,
      nutritionGoals,
      waterByDate,
      gutNotesByDate,
      customFoods,
      dropReasons,
    }),
    [
      splits,
      history,
      cardioLogs,
      bodyMetrics,
      nutritionLogs,
      nutritionGoals,
      waterByDate,
      gutNotesByDate,
      customFoods,
      dropReasons,
    ]
  );

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentPayload));
    } catch {
      // Ignore quota errors
    }
  }, [currentPayload]);

  // Initialize Firebase Auth & verify connection
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      if (user) {
        setAuthUid(user.uid);
        setSyncError(null);
      }
    });

    testConnection().then((ok) => {
      if (!active) return;
      if (!ok) {
        setSyncStatus('offline');
        setSyncError('Firebase está offline no momento. Os dados seguem salvos localmente.');
      }
    });

    ensureAnonymousAuth().catch((err) => {
      if (!active) return;
      setSyncStatus('error');
      setSyncError(getFriendlyFirebaseError(err));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Subscribe to real-time Firestore sync document for current syncId
  useEffect(() => {
    if (!authUid || !syncId) return;
    hasHydratedRemoteRef.current = false;
    setSyncStatus('connecting');
    const docPath = `${SYNC_COLLECTION}/${syncId}`;
    const ref = doc(db, SYNC_COLLECTION, syncId);

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<PersistedState> & {
            updatedAt?: string;
            updatedBy?: string;
          };
          if (data.updatedBy !== clientIdRef.current) {
            const normalized = normalizePersistedState(data);
            skipNextPushRef.current = true;
            lastPushedJsonRef.current = JSON.stringify(normalized);
            applyPersistedState(normalized);
          }
          if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        }
        hasHydratedRemoteRef.current = true;
        setSyncStatus('connected');
        setSyncError(null);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, docPath);
        setSyncStatus('error');
        setSyncError(getFriendlyFirebaseError(error));
      }
    );

    return () => unsubscribe();
  }, [authUid, syncId, applyPersistedState]);

  // Debounced push of local changes to Firestore
  useEffect(() => {
    if (!authUid || !syncId || !hasHydratedRemoteRef.current) return;

    const serialized = JSON.stringify(currentPayload);
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      lastPushedJsonRef.current = serialized;
      return;
    }
    if (lastPushedJsonRef.current === '') {
      // First local state after initial snapshot (don't auto-overwrite empty cloud doc)
      lastPushedJsonRef.current = serialized;
      return;
    }
    if (serialized === lastPushedJsonRef.current) return;

    const timer = window.setTimeout(async () => {
      const docPath = `${SYNC_COLLECTION}/${syncId}`;
      try {
        setSyncStatus('syncing');
        const updatedAt = new Date().toISOString();
        await setDoc(doc(db, SYNC_COLLECTION, syncId), {
          ...currentPayload,
          updatedAt,
          updatedBy: clientIdRef.current,
        });
        lastPushedJsonRef.current = serialized;
        setLastSyncedAt(updatedAt);
        setSyncStatus('connected');
        setSyncError(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
        setSyncStatus('error');
        setSyncError(getFriendlyFirebaseError(error));
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authUid, syncId, currentPayload]);

  const handlePushToCloud = useCallback(async () => {
    if (!authUid) {
      showToast('Aguarde a conexão com o Firebase.', 'warning');
      return;
    }
    const docPath = `${SYNC_COLLECTION}/${syncId}`;
    try {
      setSyncStatus('syncing');
      const updatedAt = new Date().toISOString();
      await setDoc(doc(db, SYNC_COLLECTION, syncId), {
        ...currentPayload,
        updatedAt,
        updatedBy: clientIdRef.current,
      });
      lastPushedJsonRef.current = JSON.stringify(currentPayload);
      setLastSyncedAt(updatedAt);
      setSyncStatus('connected');
      setSyncError(null);
      showToast('Dados enviados para a nuvem!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
      setSyncStatus('error');
      setSyncError(getFriendlyFirebaseError(error));
      showToast('Erro ao enviar dados para a nuvem.', 'error');
    }
  }, [authUid, syncId, currentPayload, showToast]);

  const handlePullFromCloud = useCallback(async () => {
    if (!authUid) {
      showToast('Aguarde a conexão com o Firebase.', 'warning');
      return;
    }
    const docPath = `${SYNC_COLLECTION}/${syncId}`;
    try {
      setSyncStatus('syncing');
      const snap = await getDoc(doc(db, SYNC_COLLECTION, syncId));
      if (!snap.exists()) {
        setSyncStatus('connected');
        showToast('Nenhum dado salvo ainda neste código na nuvem.', 'info');
        return;
      }
      const data = snap.data() as Partial<PersistedState> & { updatedAt?: string };
      const normalized = normalizePersistedState(data);
      skipNextPushRef.current = true;
      lastPushedJsonRef.current = JSON.stringify(normalized);
      applyPersistedState(normalized);
      if (data.updatedAt) setLastSyncedAt(data.updatedAt);
      setSyncStatus('connected');
      setSyncError(null);
      showToast('Dados atualizados da nuvem!');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
      setSyncStatus('error');
      setSyncError(getFriendlyFirebaseError(error));
      showToast('Erro ao baixar dados da nuvem.', 'error');
    }
  }, [authUid, syncId, applyPersistedState, showToast]);

  const handleChangeSyncId = useCallback(
    (raw: string) => {
      const cleaned = sanitizeSyncId(raw);
      if (cleaned.length < 4) {
        showToast('O código deve ter pelo menos 4 caracteres.', 'warning');
        return;
      }
      try {
        localStorage.setItem(SYNC_ID_STORAGE_KEY, cleaned);
      } catch {
        // ignore storage errors
      }
      lastPushedJsonRef.current = '';
      hasHydratedRemoteRef.current = false;
      setSyncId(cleaned);
      showToast(`Código atualizado para ${cleaned}.`, 'info');
    },
    [showToast]
  );

  // Current body weight (used for MET calorie calculation everywhere)
  const currentWeightKg = useMemo(() => {
    if (!bodyMetrics.length) return 75;
    const sorted = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date));
    return Number(sorted[sorted.length - 1].weight) || 75;
  }, [bodyMetrics]);

  // Rest timer countdown
  useEffect(() => {
    if (!isTimerRunning) return;
    if (restSeconds <= 0) {
      setIsTimerRunning(false);
      playRestBeep();
      showToast('Descanso finalizado! Hora da próxima série.', 'info');
      return;
    }
    const timer = window.setInterval(() => {
      setRestSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTimerRunning, restSeconds, showToast]);

  // Inactivity tracker during active workout
  useEffect(() => {
    if (!activeWorkout) {
      setInactiveMinutes(0);
      return;
    }
    const tick = () => {
      const mins = Math.floor((Date.now() - activeWorkout.lastActivityAt) / 60000);
      setInactiveMinutes(mins);
    };
    tick();
    const interval = window.setInterval(tick, 30000);
    return () => window.clearInterval(interval);
  }, [activeWorkout]);

  const getLastWeightForExercise = useCallback(
    (exerciseName: string, setType: SetType): string => {
      const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
      for (const w of sorted) {
        const ex = w.exercises.find(
          (item) => item.name.toLowerCase() === exerciseName.toLowerCase()
        );
        if (!ex) continue;
        const matchingSet = ex.sets.find(
          (s) => s.completed && s.type === setType && Number(s.weight) > 0
        );
        if (matchingSet) return String(matchingSet.weight);
        if (setType === 'working') {
          const anySet = ex.sets.find((s) => s.completed && Number(s.weight) > 0);
          if (anySet) return String(anySet.weight);
        }
      }
      return '';
    },
    [history]
  );

  // Workout handlers
  const handleStartWorkout = (split: WorkoutSplit, moodBefore: string | null, moodNote: string) => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now();
    const exercises = split.exercises.map((ex) => {
      const workCount = ex.targetSets || 2;
      const defaultSplit = DEFAULT_SPLITS.find((ds) => ds.id === split.id);
      const matched = defaultSplit?.exercises.find(
        (de) => normalizeExKey(de.name) === normalizeExKey(ex.name)
      );
      const includeWarmup = ex.hasWarmup ?? matched?.hasWarmup ?? false;
      const includeAdjustments = ex.hasAdjustments ?? matched?.hasAdjustments ?? true;

      const setTypes: Array<{ type: SetType; defaultReps: string }> = [];
      if (includeWarmup) {
        setTypes.push({ type: 'warmup', defaultReps: '12' });
      }
      if (includeAdjustments) {
        setTypes.push({ type: 'feeder1', defaultReps: '5' });
        setTypes.push({ type: 'feeder2', defaultReps: '3' });
      }
      for (let i = 0; i < workCount; i++) {
        setTypes.push({ type: 'working', defaultReps: '8' });
      }

      const sets = setTypes.map((st, idx) => ({
        id: `${ex.id}-s-${idx}-${stamp}`,
        type: st.type,
        weight: getLastWeightForExercise(ex.name, st.type),
        reps: st.defaultReps,
        completed: false,
      }));
      return { ...ex, sets };
    });

    setActiveWorkout({
      splitId: split.id,
      splitName: split.name,
      startTime: nowIso,
      lastActivityAt: Date.now(),
      moodBefore,
      moodBeforeNote: moodNote,
      exercises,
    });
    setRestSeconds(0);
    setIsTimerRunning(false);
    setInactiveMinutes(0);
    setActiveTab('workout');
    showToast(`Treino "${split.name}" iniciado!`, 'info');
  };

  const handleToggleSet = (exIndex: number, setIndex: number) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      let justCompleted = false;
      const exercises = prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => {
            if (j !== setIndex) return s;
            const next = !s.completed;
            if (next) justCompleted = true;
            return {
              ...s,
              completed: next,
              weight: s.weight || getLastWeightForExercise(ex.name, s.type) || '0',
              reps: s.reps || '10',
            };
          }),
        };
      });
      if (justCompleted) {
        setRestSeconds(90);
        setIsTimerRunning(true);
      }
      return { ...prev, lastActivityAt: Date.now(), exercises };
    });
  };

  const handleUpdateSet = (
    exIndex: number,
    setIndex: number,
    field: 'weight' | 'reps' | 'type',
    value: string
  ) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => (j === setIndex ? { ...s, [field]: value } : s)),
        };
      });
      return { ...prev, lastActivityAt: Date.now(), exercises };
    });
  };

  const handleAddSet = (exIndex: number) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${ex.id}-s-${Date.now()}`,
              type: 'working' as SetType,
              weight: last?.weight || getLastWeightForExercise(ex.name, 'working'),
              reps: last?.reps || '10',
              completed: false,
            },
          ],
        };
      });
      return { ...prev, lastActivityAt: Date.now(), exercises };
    });
  };

  const handleRemoveSet = (exIndex: number, setIndex: number) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        return { ...ex, sets: ex.sets.filter((_, j) => j !== setIndex) };
      });
      return { ...prev, lastActivityAt: Date.now(), exercises };
    });
  };

  const handleAddExerciseToSplit = (splitId: string, name: string, videoUrl: string) => {
    setSplits((prev) =>
      prev.map((sp) => {
        if (sp.id !== splitId) return sp;
        return {
          ...sp,
          exercises: [
            ...sp.exercises,
            {
              id: `ex-${Date.now()}`,
              name,
              videoUrl,
              targetSets: 3,
              targetReps: '8-12',
            },
          ],
        };
      })
    );
    showToast(`"${name}" adicionado à ficha.`);
  };

  const handleRemoveExerciseFromSplit = (splitId: string, exId: string) => {
    setSplits((prev) =>
      prev.map((sp) =>
        sp.id === splitId
          ? { ...sp, exercises: sp.exercises.filter((ex) => ex.id !== exId) }
          : sp
      )
    );
  };

  const handleUpdateExerciseVideo = (
    splitId: string,
    exId: string,
    newUrl: string,
    newImageUrl?: string
  ) => {
    setSplits((prev) =>
      prev.map((sp) =>
        sp.id !== splitId
          ? sp
          : {
              ...sp,
              exercises: sp.exercises.map((ex) =>
                ex.id === exId
                  ? { ...ex, videoUrl: newUrl, imageUrl: newImageUrl ?? ex.imageUrl }
                  : ex
              ),
            }
      )
    );
    if (activeWorkout && activeWorkout.splitId === splitId) {
      setActiveWorkout((prev) =>
        prev
          ? {
              ...prev,
              exercises: prev.exercises.map((ex) =>
                ex.id === exId
                  ? { ...ex, videoUrl: newUrl, imageUrl: newImageUrl ?? ex.imageUrl }
                  : ex
              ),
            }
          : prev
      );
    }
    showToast('Orientação do exercício atualizada.');
  };

  // Smart Exercise Substitution
  const handleApplySubstitution = (newName: string, newVideoUrl: string, applyToSplit: boolean) => {
    if (!substituteModal || !newName.trim()) return;
    const trimmedName = newName.trim();
    const trimmedVideo = newVideoUrl.trim();
    const oldName = substituteModal.exercise.name;

    if (substituteModal.context === 'active' && activeWorkout) {
      setActiveWorkout((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          lastActivityAt: Date.now(),
          exercises: prev.exercises.map((ex, idx) => {
            if (idx !== substituteModal.exIndex) return ex;
            return {
              ...ex,
              name: trimmedName,
              videoUrl: trimmedVideo,
              substitutedFrom: ex.substitutedFrom || oldName,
              sets: ex.sets.map((s) =>
                s.completed
                  ? s
                  : { ...s, weight: getLastWeightForExercise(trimmedName, s.type) }
              ),
            };
          }),
        };
      });
    }

    if (substituteModal.context === 'split' || applyToSplit) {
      const targetSplitId = substituteModal.splitId || activeWorkout?.splitId;
      setSplits((prev) =>
        prev.map((sp) => {
          if (sp.id !== targetSplitId) return sp;
          return {
            ...sp,
            exercises: sp.exercises.map((ex, idx) => {
              const matches =
                substituteModal.context === 'split'
                  ? idx === substituteModal.exIndex
                  : ex.id === substituteModal.exercise.id || ex.name === oldName;
              if (!matches) return ex;
              return { ...ex, name: trimmedName, videoUrl: trimmedVideo };
            }),
          };
        })
      );
    }

    setSubstituteModal(null);
    showToast(`"${oldName}" substituído por "${trimmedName}".`);
  };

  const handleFinishWorkout = (moodAfter: string | null, notes: string) => {
    if (!activeWorkout) return;
    const metrics = computeWorkoutMetrics(activeWorkout, currentWeightKg);

    const record: WorkoutRecord = {
      id: `w-${Date.now()}`,
      splitId: activeWorkout.splitId,
      splitName: activeWorkout.splitName,
      date: new Date().toISOString(),
      startTime: activeWorkout.startTime,
      durationMinutes: metrics.durationMinutes,
      moodBefore: activeWorkout.moodBefore,
      moodBeforeNote: activeWorkout.moodBeforeNote,
      moodAfter,
      notes: notes.trim(),
      totalVolume: metrics.totalVolume,
      completedSets: metrics.completedSets,
      workingSets: metrics.workingSets,
      demand: metrics.demand,
      estimatedCalories: metrics.estimatedCalories,
      exercises: activeWorkout.exercises,
    };

    setHistory((prev) => [record, ...prev]);
    setActiveWorkout(null);
    setIsTimerRunning(false);
    setRestSeconds(0);
    setActiveTab('dashboard');
    showToast(
      `Treino salvo! ${metrics.demand.level} · ~${metrics.estimatedCalories} kcal · ${metrics.totalVolume} kg`
    );
  };

  const handleCancelWorkout = () => {
    setActiveWorkout(null);
    setIsTimerRunning(false);
    setRestSeconds(0);
    showToast('Treino descartado.', 'warning');
  };

  // Export & Import JSON (full state restoration!)
  const handleExportJSON = () => {
    const payload: ExportPayload = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      splits,
      history,
      cardioLogs,
      bodyMetrics,
      nutritionLogs,
      nutritionGoals,
      waterByDate,
      gutNotesByDate,
      customFoods,
      dropReasons,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `irontrack-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado com sucesso.');
  };

  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as Partial<ExportPayload>;
        if (Array.isArray(data.splits) && data.splits.length) {
          setSplits(data.splits.map((s) => ({ ...s, name: stripSplitSubtitle(s.name), focus: '' })));
        }
        if (Array.isArray(data.history)) {
          setHistory(data.history.map((h) => ({ ...h, splitName: stripSplitSubtitle(h.splitName) })));
        }
        if (Array.isArray(data.cardioLogs)) setCardioLogs(data.cardioLogs);
        if (Array.isArray(data.bodyMetrics)) setBodyMetrics(data.bodyMetrics);
        if (Array.isArray(data.nutritionLogs)) setNutritionLogs(data.nutritionLogs);
        if (data.nutritionGoals) setNutritionGoals({ ...DEFAULT_NUTRITION_GOALS, ...data.nutritionGoals });
        if (data.waterByDate) setWaterByDate(data.waterByDate);
        if (data.gutNotesByDate) setGutNotesByDate(data.gutNotesByDate);
        if (Array.isArray(data.customFoods)) setCustomFoods(data.customFoods);
        if (data.dropReasons) setDropReasons(data.dropReasons);
        showToast('Backup completo restaurado!');
      } catch {
        showToast('Arquivo JSON inválido.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDefaults = () => {
    const seed = buildSeedState();
    setSplits(seed.splits);
    setHistory(seed.history);
    setCardioLogs(seed.cardioLogs);
    setBodyMetrics(seed.bodyMetrics);
    setNutritionLogs(seed.nutritionLogs);
    setNutritionGoals(seed.nutritionGoals);
    setWaterByDate(seed.waterByDate);
    setGutNotesByDate(seed.gutNotesByDate);
    setCustomFoods(seed.customFoods);
    setDropReasons(seed.dropReasons);
    setActiveWorkout(null);
    showToast('Registros limpos. Fichas padrão mantidas.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-800/90 bg-slate-950/70 sticky top-0 h-screen p-5">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-extrabold text-sm">
            IT
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            IronTrack
          </span>
        </div>

        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-500">
          {activeWorkout ? (
            <button
              type="button"
              onClick={() => setActiveTab('workout')}
              className="w-full text-left text-emerald-400 font-medium hover:underline"
            >
              Treino ativo: {activeWorkout.splitName.split(' ')[0]}
            </button>
          ) : (
            <span>Dados salvos localmente</span>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="no-print flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 pb-24 lg:pb-10 max-w-6xl mx-auto w-full">
        {/* Mobile Brand Header */}
        <div className="lg:hidden flex items-center justify-between mb-5 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-extrabold text-xs">
              IT
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              IronTrack
            </span>
          </div>
          {activeWorkout && activeTab !== 'workout' && (
            <button
              type="button"
              onClick={() => setActiveTab('workout')}
              className="text-xs font-semibold text-emerald-400 hover:underline whitespace-nowrap"
            >
              Voltar ao treino
            </button>
          )}
        </div>

        {activeTab === 'dashboard' && (
          <DashboardView
            splits={splits}
            history={history}
            cardioLogs={cardioLogs}
            bodyMetrics={bodyMetrics}
            nutritionLogs={nutritionLogs}
            nutritionGoals={nutritionGoals}
            waterByDate={waterByDate}
            isRefreshing={syncStatus === 'syncing' || syncStatus === 'connecting'}
            onRefresh={handlePullFromCloud}
            onStartSplit={(split) => handleStartWorkout(split, 'good', '')}
            onGoToTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutView
            splits={splits}
            history={history}
            cardioLogs={cardioLogs}
            bodyMetrics={bodyMetrics}
            nutritionLogs={nutritionLogs}
            nutritionGoals={nutritionGoals}
            waterByDate={waterByDate}
            dropReasons={dropReasons}
            activeWorkout={activeWorkout}
            currentWeightKg={currentWeightKg}
            restSeconds={restSeconds}
            isTimerRunning={isTimerRunning}
            inactiveMinutes={inactiveMinutes}
            getLastWeight={getLastWeightForExercise}
            onStartWorkout={handleStartWorkout}
            onToggleSet={handleToggleSet}
            onUpdateSet={handleUpdateSet}
            onAddSet={handleAddSet}
            onRemoveSet={handleRemoveSet}
            onAddExerciseToSplit={handleAddExerciseToSplit}
            onRemoveExerciseFromSplit={handleRemoveExerciseFromSplit}
            onOpenSubstitute={(state) => setSubstituteModal(state)}
            onUpdateExerciseVideo={handleUpdateExerciseVideo}
            onStartTimer={(sec) => {
              setRestSeconds(sec);
              setIsTimerRunning(true);
            }}
            onAdjustTimer={(delta) => setRestSeconds((s) => Math.max(0, s + delta))}
            onToggleTimerPause={() => setIsTimerRunning((r) => !r)}
            onResetTimer={() => {
              setIsTimerRunning(false);
              setRestSeconds(0);
            }}
            onFinishWorkout={handleFinishWorkout}
            onCancelWorkout={handleCancelWorkout}
            onSaveDropReason={(id, reason) =>
              setDropReasons((prev) => ({ ...prev, [id]: reason }))
            }
            onUpdateWorkout={(updated) => {
              setHistory((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
              showToast('Treino atualizado com sucesso.');
            }}
            onDeleteWorkout={(id) => {
              setHistory((prev) => prev.filter((h) => h.id !== id));
              showToast('Treino removido do histórico.', 'info');
            }}
          />
        )}

        {activeTab === 'cardio' && (
          <CardioView
            cardioLogs={cardioLogs}
            currentWeightKg={currentWeightKg}
            onAdd={(entry) => {
              setCardioLogs((prev) => [{ ...entry, id: `c-${Date.now()}` }, ...prev]);
              showToast(`Cardio salvo! ~${entry.calories} kcal`);
            }}
            onUpdate={(entry) => {
              setCardioLogs((prev) => prev.map((c) => (c.id === entry.id ? entry : c)));
              showToast('Cardio atualizado.');
            }}
            onDelete={(id) => {
              setCardioLogs((prev) => prev.filter((c) => c.id !== id));
              showToast('Sessão de cardio removida.', 'info');
            }}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionView
            history={history}
            cardioLogs={cardioLogs}
            nutritionLogs={nutritionLogs}
            nutritionGoals={nutritionGoals}
            waterByDate={waterByDate}
            gutNotesByDate={gutNotesByDate}
            customFoods={customFoods}
            bodyMetrics={bodyMetrics}
            onUpdateGoals={setNutritionGoals}
            onAddNutritionLog={(entry) => {
              setNutritionLogs((prev) => [...prev, { ...entry, id: `n-${Date.now()}` }]);
              showToast(`${entry.foodName} lançado em ${entry.meal}.`);
            }}
            onUpdateNutritionLog={(updated) => {
              setNutritionLogs((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
              showToast('Refeição atualizada.');
            }}
            onDeleteNutritionLog={(id) => {
              setNutritionLogs((prev) => prev.filter((n) => n.id !== id));
            }}
            onAddWater={(date, deltaMl) => {
              setWaterByDate((prev) => ({
                ...prev,
                [date]: Math.max(0, (prev[date] || 0) + deltaMl),
              }));
            }}
            onUpdateGutNote={(date, note) => {
              setGutNotesByDate((prev) => {
                const next = { ...prev };
                const trimmed = note.trim();
                if (trimmed) next[date] = trimmed;
                else delete next[date];
                return next;
              });
              showToast(note.trim() ? 'Observação intestinal salva.' : 'Observação removida.', 'info');
            }}
            onAddCustomFood={(food) => {
              setCustomFoods((prev) => [...prev, food]);
              showToast(`Alimento "${food.name}" cadastrado.`);
            }}
            onAddBodyMetric={(entry) => {
              setBodyMetrics((prev) => [...prev, { ...entry, id: `bm-${Date.now()}` }]);
              showToast('Avaliação corporal registrada.');
            }}
            onDeleteBodyMetric={(id) => {
              setBodyMetrics((prev) => prev.filter((b) => b.id !== id));
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            syncId={syncId}
            syncStatus={syncStatus}
            syncError={syncError}
            lastSyncedAt={lastSyncedAt}
            onChangeSyncId={handleChangeSyncId}
            onPushToCloud={handlePushToCloud}
            onPullFromCloud={handlePullFromCloud}
            onExportJSON={handleExportJSON}
            onImportJSON={handleImportJSON}
            onPrintReport={() => window.print()}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 h-16">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-amber-400' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Smart Exercise Substitution Modal */}
      <SubstituteModal
        modal={substituteModal}
        onClose={() => setSubstituteModal(null)}
        onApply={handleApplySubstitution}
      />

      {/* Print-Only Weekly Report */}
      <WeeklyPrintReport
        history={history}
        cardioLogs={cardioLogs}
        nutritionLogs={nutritionLogs}
        bodyMetrics={bodyMetrics}
        nutritionGoals={nutritionGoals}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print fixed top-4 right-4 z-[60] max-w-sm px-4 py-3 rounded-xl border text-xs font-semibold shadow-lg transition-all ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
              : toast.type === 'warning'
                ? 'bg-amber-950/95 border-amber-500/50 text-amber-200'
                : toast.type === 'info'
                  ? 'bg-slate-900/95 border-sky-500/50 text-sky-200'
                  : 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
