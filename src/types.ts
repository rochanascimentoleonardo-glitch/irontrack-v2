export type TabId = 'dashboard' | 'workout' | 'cardio' | 'nutrition' | 'settings';

export type SetType = 'warmup' | 'feeder1' | 'feeder2' | 'working';

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight: string;
  reps: string;
  completed: boolean;
}

export interface ExerciseItem {
  id: string;
  name: string;
  videoUrl: string;
  imageUrl?: string;
  targetSets?: number;
  targetReps?: string;
  hasWarmup?: boolean;
  hasAdjustments?: boolean;
  substitutedFrom?: string;
}

export interface ActiveExercise extends ExerciseItem {
  sets: WorkoutSet[];
}

export interface WorkoutSplit {
  id: string;
  name: string;
  focus: string;
  exercises: ExerciseItem[];
}

export type DemandLevel = 'Leve' | 'Moderado' | 'Pesado';

export interface WorkoutDemand {
  level: DemandLevel;
  score: number;
  met: number;
  density: number;
  setsPerMin: number;
  effectiveMinutes: number;
}

export interface WorkoutMetrics {
  completedSets: number;
  workingSets: number;
  totalVolume: number;
  durationMinutes: number;
  demand: WorkoutDemand;
  estimatedCalories: number;
}

export interface ActiveWorkout {
  splitId: string;
  splitName: string;
  startTime: string;
  lastActivityAt: number;
  moodBefore: string | null;
  moodBeforeNote: string;
  exercises: ActiveExercise[];
}

export interface WorkoutRecord {
  id: string;
  splitId: string;
  splitName: string;
  date: string;
  startTime?: string;
  durationMinutes: number;
  moodBefore: string | null;
  moodBeforeNote?: string;
  moodAfter: string | null;
  notes?: string;
  totalVolume: number;
  completedSets: number;
  workingSets: number;
  demand?: WorkoutDemand;
  estimatedCalories?: number;
  exercises: ActiveExercise[];
}

export type CardioType =
  | 'Esteira (Caminhada)'
  | 'Esteira (Corrida)'
  | 'Bicicleta Ergométrica'
  | 'Elíptico'
  | 'Escada'
  | 'Corrida Externa'
  | 'HIIT'
  | 'Natação'
  | 'Beach Tennis'
  | 'Futevôlei'
  | 'Outro';

export interface CardioLog {
  id: string;
  date: string;
  type: CardioType;
  duration: number;
  distance: number;
  calories: number;
  notes?: string;
}

export interface BodyMetric {
  id: string;
  date: string;
  weight: number;
  muscleMass: number;
  bodyFat: number;
  notes?: string;
}

export type MealType =
  | 'Café da Manhã'
  | 'Lanche da Manhã'
  | 'Almoço'
  | 'Lanche da Tarde'
  | 'Jantar'
  | 'Ceia'
  | 'Suplementos';

export interface FoodItem {
  id: string;
  name: string;
  measureLabel: string;
  gramsPerMeasure: number;
  kcal: number; // per 100g
  protein: number; // per 100g
  carbs: number; // per 100g
  fat: number; // per 100g
  fiber: number; // per 100g
  isCustom?: boolean;
}

export interface NutritionLog {
  id: string;
  date: string;
  meal: MealType;
  foodId: string;
  foodName: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface NutritionGoals {
  goalType: 'hipertrofia' | 'manutencao' | 'cutting';
  bmr: number;
  neatKcal: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  waterMl: number;
}

export interface SubstituteOption {
  name: string;
  videoUrl: string;
}

export interface SubstituteModalState {
  context: 'split' | 'active';
  splitId: string;
  exIndex: number;
  exercise: ExerciseItem | ActiveExercise;
}

export interface DropReasonMap {
  [workoutId: string]: string;
}

export interface MoodOption {
  id: string;
  label: string;
  emoji: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'info' | 'error' | 'warning';
}

export interface ExportPayload {
  version: string;
  exportedAt: string;
  splits: WorkoutSplit[];
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  gutNotesByDate?: Record<string, string>;
  customFoods: FoodItem[];
  dropReasons: DropReasonMap;
}
