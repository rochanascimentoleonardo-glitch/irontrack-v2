import {
  BodyMetric,
  CardioLog,
  CardioType,
  FoodItem,
  MealType,
  MoodOption,
  NutritionGoals,
  NutritionLog,
  SubstituteOption,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';

export const STORAGE_KEY = 'irontrack_v2_data';

export const CARDIO_METS: Record<CardioType, number> = {
  'Esteira (Caminhada)': 3.8,
  'Esteira (Corrida)': 9.0,
  'Bicicleta Ergométrica': 6.8,
  Elíptico: 5.5,
  Escada: 8.8,
  'Corrida Externa': 9.8,
  HIIT: 10.5,
  Natação: 8.0,
  'Beach Tennis': 7.5,
  Futevôlei: 8.0,
  Outro: 5.5,
};

export const MEAL_TYPES: MealType[] = [
  'Café da Manhã',
  'Lanche da Manhã',
  'Almoço',
  'Lanche da Tarde',
  'Jantar',
  'Ceia',
  'Suplementos',
];

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'tired', label: 'Cansado', emoji: '😫' },
  { id: 'low', label: 'Desanimado', emoji: '😕' },
  { id: 'neutral', label: 'Normal', emoji: '😐' },
  { id: 'good', label: 'Bem', emoji: '🙂' },
  { id: 'beast', label: 'No Talento', emoji: '🔥' },
];

export const SET_TYPE_LABELS: Record<'warmup' | 'feeder1' | 'feeder2' | 'working', string> = {
  warmup: 'Aquecimento',
  feeder1: 'Ajuste 1',
  feeder2: 'Ajuste 2',
  working: 'Trabalho',
};

export const DEFAULT_NUTRITION_GOALS: NutritionGoals = {
  goalType: 'hipertrofia',
  bmr: 1791,
  neatKcal: 250,
  calories: 2850,
  protein: 185,
  carbs: 360,
  fat: 72,
  fiber: 34,
  waterMl: 3500,
};

export const WEEKLY_SCHEDULE: Array<{ dayIndex: number; label: string; short: string; splitId: string | null; title: string }> = [
  { dayIndex: 1, label: 'Segunda', short: 'SEG', splitId: 'upper', title: 'Upper' },
  { dayIndex: 2, label: 'Terça', short: 'TER', splitId: 'lower', title: 'Lower' },
  { dayIndex: 3, label: 'Quarta', short: 'QUA', splitId: null, title: 'Descanso' },
  { dayIndex: 4, label: 'Quinta', short: 'QUI', splitId: 'pull', title: 'Pull' },
  { dayIndex: 5, label: 'Sexta', short: 'SEX', splitId: 'push', title: 'Push' },
  { dayIndex: 6, label: 'Sábado', short: 'SÁB', splitId: 'legs', title: 'Legs' },
  { dayIndex: 0, label: 'Domingo', short: 'DOM', splitId: null, title: 'Descanso' },
];

export const MUSCLE_GROUP_SUBSTITUTES: Record<string, SubstituteOption[]> = {
  'Peitoral Superior': [
    { name: 'Crossover na polia baixa', videoUrl: 'https://www.youtube.com/watch?v=M1N804yWA-8' },
    { name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ' },
    { name: 'Crucifixo inclinado com halteres', videoUrl: 'https://www.youtube.com/watch?v=89Y2g0W0E9o' },
    { name: 'Supino inclinado máquina ou halteres', videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8' },
    { name: 'Supino inclinado no Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ' },
    { name: 'Voador (Peck Deck)', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA' },
  ],
  Peitoral: [
    { name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ' },
    { name: 'Supino reto com halteres', videoUrl: 'https://www.youtube.com/watch?v=VmB1G1K7v94' },
    { name: 'Supino reto com barra', videoUrl: 'https://www.youtube.com/watch?v=rT7DgCr-3pg' },
    { name: 'Voador', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA' },
    { name: 'Crossover na polia média', videoUrl: 'https://www.youtube.com/watch?v=taI4XduLpTk' },
    { name: 'Crucifixo reto com halteres', videoUrl: 'https://www.youtube.com/watch?v=eozdVDA78K0' },
  ],
  'Costas (Largura)': [
    { name: 'Pulley frente aberto', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Pulley frente triângulo', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Barra fixa / Graviton', videoUrl: 'https://www.youtube.com/watch?v=eGo4IYlbE5g' },
    { name: 'Puxador articulado', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Pulldown na polia com corda', videoUrl: 'https://www.youtube.com/watch?v=wcVDItawocI' },
  ],
  'Costas (Espessura)': [
    { name: 'Remada baixa triângulo', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
    { name: 'Remada curvada', videoUrl: 'https://www.youtube.com/watch?v=kBWAon7ItDw' },
    { name: 'Remada baixa pegada aberta', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
    { name: 'Serrote', videoUrl: 'https://www.youtube.com/watch?v=pYcpY20QaE8' },
    { name: 'Remada cavalinho (T-Bar)', videoUrl: 'https://www.youtube.com/watch?v=j3Igk5nyZE4' },
    { name: 'Remada máquina articulada', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
  ],
  'Ombro Lateral': [
    { name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo' },
    { name: 'Elevação lateral máquina ou cabo unilateral', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA' },
    { name: 'Elevação lateral em pé com halteres', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo' },
    { name: 'Elevação lateral na polia', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA' },
    { name: 'Desenvolvimento com halteres', videoUrl: 'https://www.youtube.com/watch?v=qEwKCR5JCog' },
  ],
  Bíceps: [
    { name: 'Rosca direta banco 45 graus', videoUrl: 'https://www.youtube.com/watch?v=soxrZlIl35U' },
    { name: 'Rosca direta cabo', videoUrl: 'https://www.youtube.com/watch?v=NFzTWp2qpiE' },
    { name: 'Rosca direta com barra W', videoUrl: 'https://www.youtube.com/watch?v=kwG2ipFRgfo' },
    { name: 'Rosca alternada com halteres', videoUrl: 'https://www.youtube.com/watch?v=sAq_ocpRh_I' },
    { name: 'Rosca Scott máquina ou barra', videoUrl: 'https://www.youtube.com/watch?v=fIWP-FRFNU0' },
    { name: 'Rosca martelo', videoUrl: 'https://www.youtube.com/watch?v=zC3nLlEvin4' },
  ],
  Tríceps: [
    { name: 'Tríceps francês com corda', videoUrl: 'https://www.youtube.com/watch?v=YbX7Wd8jQ-Q' },
    { name: 'Tríceps polia alta', videoUrl: 'https://www.youtube.com/watch?v=2-LAMcpzODU' },
    { name: 'Tríceps testa com barra W', videoUrl: 'https://www.youtube.com/watch?v=d_KZxkY_0cM' },
    { name: 'Tríceps corda na polia', videoUrl: 'https://www.youtube.com/watch?v=vB5OHsJ3EME' },
    { name: 'Tríceps mergulho na máquina', videoUrl: 'https://www.youtube.com/watch?v=6kALZikXxLc' },
  ],
  Quadríceps: [
    { name: 'Agachamento no Smith', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Agachamento Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ' },
    { name: 'Agachamento livre com barra', videoUrl: 'https://www.youtube.com/watch?v=ultWZbUMPL8' },
    { name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0' },
    { name: 'Agachamento búlgaro', videoUrl: 'https://www.youtube.com/watch?v=2C-uNgKwPLE' },
    { name: 'Leg Press horizontal', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ' },
  ],
  'Posterior de Coxa': [
    { name: 'Flexor sentado', videoUrl: 'https://www.youtube.com/watch?v=Orxowest56U' },
    { name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs' },
    { name: 'Stiff', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
    { name: 'Levantamento terra romeno (RDL)', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
    { name: 'Flexor em pé unilateral', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs' },
  ],
  Glúteos: [
    { name: 'Elevação de quadril', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM' },
    { name: 'Elevação pélvica máquina', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM' },
    { name: 'Cadeira abdutora', videoUrl: 'https://www.youtube.com/watch?v=G_8LItOiZ0Q' },
    { name: 'Afundo / Avanço com halteres', videoUrl: 'https://www.youtube.com/watch?v=QOVaHwm-Q6U' },
    { name: 'Stiff com halteres', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
  ],
};

export const DEFAULT_SPLITS: WorkoutSplit[] = [
  {
    id: 'upper',
    name: 'Upper',
    focus: '',
    exercises: [
      { id: 'u1', name: 'Supino inclinado máquina ou halteres', videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8', targetSets: 3, targetReps: '8-10' },
      { id: 'u2', name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ', targetSets: 3, targetReps: '10-12' },
      { id: 'u3', name: 'Pulley frente aberto', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 3, targetReps: '8-12' },
      { id: 'u4', name: 'Remada baixa triângulo', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74', targetSets: 3, targetReps: '10-12' },
      { id: 'u5', name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo', targetSets: 3, targetReps: '12-15' },
      { id: 'u6', name: 'Rosca direta cabo', videoUrl: 'https://www.youtube.com/watch?v=NFzTWp2qpiE', targetSets: 2, targetReps: '10-12' },
      { id: 'u7', name: 'Tríceps francês com corda', videoUrl: 'https://www.youtube.com/watch?v=YbX7Wd8jQ-Q', targetSets: 2, targetReps: '10-12' },
    ],
  },
  {
    id: 'lower',
    name: 'Lower',
    focus: '',
    exercises: [
      { id: 'l1', name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 3, targetReps: '8-10' },
      { id: 'l2', name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ', targetSets: 3, targetReps: '10-12' },
      { id: 'l3', name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0', targetSets: 3, targetReps: '12-15' },
      { id: 'l4', name: 'Flexor sentado', videoUrl: 'https://www.youtube.com/watch?v=Orxowest56U', targetSets: 3, targetReps: '10-12' },
      { id: 'l5', name: 'Stiff', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA', targetSets: 3, targetReps: '8-10' },
      { id: 'l6', name: 'Elevação de quadril', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM', targetSets: 3, targetReps: '10-12' },
    ],
  },
  {
    id: 'pull',
    name: 'Pull',
    focus: '',
    exercises: [
      { id: 'pu1', name: 'Pulley frente triângulo', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 3, targetReps: '8-12' },
      { id: 'pu2', name: 'Remada curvada', videoUrl: 'https://www.youtube.com/watch?v=kBWAon7ItDw', targetSets: 3, targetReps: '8-10' },
      { id: 'pu3', name: 'Serrote', videoUrl: 'https://www.youtube.com/watch?v=pYcpY20QaE8', targetSets: 3, targetReps: '10-12' },
      { id: 'pu4', name: 'Pulldown na polia com corda', videoUrl: 'https://www.youtube.com/watch?v=wcVDItawocI', targetSets: 3, targetReps: '12-15' },
      { id: 'pu5', name: 'Rosca direta banco 45 graus', videoUrl: 'https://www.youtube.com/watch?v=soxrZlIl35U', targetSets: 3, targetReps: '10-12' },
      { id: 'pu6', name: 'Rosca martelo', videoUrl: 'https://www.youtube.com/watch?v=zC3nLlEvin4', targetSets: 2, targetReps: '10-12' },
    ],
  },
  {
    id: 'push',
    name: 'Push',
    focus: '',
    exercises: [
      { id: 'ps1', name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ', targetSets: 3, targetReps: '6-10' },
      { id: 'ps2', name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ', targetSets: 3, targetReps: '10-12' },
      { id: 'ps3', name: 'Voador', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA', targetSets: 3, targetReps: '12-15' },
      { id: 'ps4', name: 'Desenvolvimento com halteres', videoUrl: 'https://www.youtube.com/watch?v=qEwKCR5JCog', targetSets: 3, targetReps: '8-10' },
      { id: 'ps5', name: 'Elevação lateral máquina ou cabo unilateral', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA', targetSets: 3, targetReps: '12-15' },
      { id: 'ps6', name: 'Tríceps polia alta', videoUrl: 'https://www.youtube.com/watch?v=2-LAMcpzODU', targetSets: 3, targetReps: '10-12' },
    ],
  },
  {
    id: 'legs',
    name: 'Legs',
    focus: '',
    exercises: [
      { id: 'lg1', name: 'Levantamento terra romeno (RDL)', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA', targetSets: 3, targetReps: '8-10' },
      { id: 'lg2', name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs', targetSets: 3, targetReps: '10-12' },
      { id: 'lg3', name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 3, targetReps: '8-12' },
      { id: 'lg4', name: 'Agachamento búlgaro', videoUrl: 'https://www.youtube.com/watch?v=2C-uNgKwPLE', targetSets: 2, targetReps: '10-12' },
      { id: 'lg5', name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0', targetSets: 3, targetReps: '12-15' },
      { id: 'lg6', name: 'Cadeira abdutora', videoUrl: 'https://www.youtube.com/watch?v=G_8LItOiZ0Q', targetSets: 3, targetReps: '12-15' },
    ],
  },
];

export const DEFAULT_FOODS: FoodItem[] = [
  { id: 'frango', name: 'Peito de frango grelhado', measureLabel: '1 filé médio (120g)', gramsPerMeasure: 120, kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
  { id: 'arroz', name: 'Arroz branco cozido', measureLabel: '1 col. servir (45g)', gramsPerMeasure: 45, kcal: 128, protein: 2.5, carbs: 28, fat: 0.3, fiber: 1.6 },
  { id: 'feijao', name: 'Feijão carioca cozido', measureLabel: '1 concha (80g)', gramsPerMeasure: 80, kcal: 76, protein: 4.8, carbs: 13.6, fat: 0.5, fiber: 8.5 },
  { id: 'ovo', name: 'Ovo inteiro cozido', measureLabel: '1 unidade (50g)', gramsPerMeasure: 50, kcal: 146, protein: 13, carbs: 0.6, fat: 9.5, fiber: 0 },
  { id: 'whey', name: 'Whey Protein concentrado', measureLabel: '1 scoop (30g)', gramsPerMeasure: 30, kcal: 400, protein: 80, carbs: 8, fat: 5, fiber: 0 },
  { id: 'aveia', name: 'Aveia em flocos', measureLabel: '1 col. sopa (15g)', gramsPerMeasure: 15, kcal: 394, protein: 13.9, carbs: 66.6, fat: 8.5, fiber: 9.1 },
  { id: 'banana', name: 'Banana prata', measureLabel: '1 unidade (70g)', gramsPerMeasure: 70, kcal: 98, protein: 1.3, carbs: 26, fat: 0.1, fiber: 2.0 },
  { id: 'pao', name: 'Pão integral', measureLabel: '1 fatia (25g)', gramsPerMeasure: 25, kcal: 253, protein: 9.4, carbs: 49.9, fat: 3.7, fiber: 6.9 },
  { id: 'patinho', name: 'Patinho moído cozido', measureLabel: '1 col. servir (100g)', gramsPerMeasure: 100, kcal: 219, protein: 35.9, carbs: 0, fat: 7.3, fiber: 0 },
  { id: 'batata', name: 'Batata doce cozida', measureLabel: '1 unidade média (130g)', gramsPerMeasure: 130, kcal: 77, protein: 0.6, carbs: 18.4, fat: 0.1, fiber: 2.2 },
  { id: 'azeite', name: 'Azeite de oliva extra virgem', measureLabel: '1 col. sopa (13g)', gramsPerMeasure: 13, kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 },
  { id: 'iogurte', name: 'Iogurte natural desnatado', measureLabel: '1 pote (170g)', gramsPerMeasure: 170, kcal: 41, protein: 3.8, carbs: 5.8, fat: 0.3, fiber: 0 },
  { id: 'pasta', name: 'Pasta de amendoim integral', measureLabel: '1 col. sopa (15g)', gramsPerMeasure: 15, kcal: 588, protein: 25, carbs: 20, fat: 50, fiber: 6 },
  { id: 'salada', name: 'Brócolis cozido', measureLabel: '1 xícara (90g)', gramsPerMeasure: 90, kcal: 35, protein: 2.4, carbs: 7.2, fat: 0.4, fiber: 3.3 },
];

const isoDaysAgo = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
};

const dateDaysAgo = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

export const createInitialBodyMetrics = (): BodyMetric[] => [
  { id: 'bm-1', date: dateDaysAgo(28), weight: 80.2, muscleMass: 36.4, bodyFat: 18.4, notes: 'Medição inicial' },
  { id: 'bm-2', date: dateDaysAgo(21), weight: 79.8, muscleMass: 36.6, bodyFat: 17.9, notes: 'Boa aderência à dieta' },
  { id: 'bm-3', date: dateDaysAgo(14), weight: 79.5, muscleMass: 36.9, bodyFat: 17.4, notes: 'Mais força nos compostos' },
  { id: 'bm-4', date: dateDaysAgo(7), weight: 79.1, muscleMass: 37.1, bodyFat: 16.9, notes: 'Recomposição consistente' },
  { id: 'bm-5', date: dateDaysAgo(0), weight: 78.8, muscleMass: 37.3, bodyFat: 16.5, notes: 'Avaliação atual' },
];

export const createInitialHistory = (): WorkoutRecord[] => [
  {
    id: 'w-seed-1',
    splitId: 'upper',
    splitName: 'Upper',
    date: isoDaysAgo(6),
    durationMinutes: 58,
    moodBefore: 'good',
    moodAfter: 'beast',
    totalVolume: 8420,
    completedSets: 20,
    workingSets: 14,
    demand: { level: 'Pesado', score: 71, met: 6.5, density: 145.2, setsPerMin: 0.34, effectiveMinutes: 58 },
    estimatedCalories: 495,
    notes: 'Boa progressão no supino inclinado.',
    exercises: [
      {
        id: 'u1',
        name: 'Supino inclinado máquina ou halteres',
        videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8',
        sets: [
          { id: 's1', type: 'warmup', weight: '18', reps: '12', completed: true },
          { id: 's2', type: 'working', weight: '32', reps: '10', completed: true },
          { id: 's3', type: 'working', weight: '34', reps: '8', completed: true },
          { id: 's4', type: 'working', weight: '34', reps: '8', completed: true },
        ],
      },
      {
        id: 'u2',
        name: 'Crucifixo inclinado cabo',
        videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ',
        sets: [
          { id: 's5', type: 'working', weight: '15', reps: '12', completed: true },
          { id: 's6', type: 'working', weight: '15', reps: '12', completed: true },
        ],
      },
      {
        id: 'u3',
        name: 'Pulley frente aberto',
        videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc',
        sets: [
          { id: 's7', type: 'working', weight: '65', reps: '10', completed: true },
          { id: 's8', type: 'working', weight: '65', reps: '10', completed: true },
        ],
      },
    ],
  },
  {
    id: 'w-seed-2',
    splitId: 'lower',
    splitName: 'Lower',
    date: isoDaysAgo(4),
    durationMinutes: 64,
    moodBefore: 'neutral',
    moodAfter: 'good',
    totalVolume: 11240,
    completedSets: 19,
    workingSets: 14,
    demand: { level: 'Pesado', score: 77, met: 6.5, density: 175.6, setsPerMin: 0.3, effectiveMinutes: 64 },
    estimatedCalories: 547,
    notes: 'Hack firme, boa profundidade.',
    exercises: [
      {
        id: 'l1',
        name: 'Hack',
        videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo',
        sets: [
          { id: 's1', type: 'warmup', weight: '60', reps: '10', completed: true },
          { id: 's2', type: 'working', weight: '110', reps: '9', completed: true },
          { id: 's3', type: 'working', weight: '115', reps: '8', completed: true },
        ],
      },
      {
        id: 'l2',
        name: 'Leg 45',
        videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ',
        sets: [
          { id: 's4', type: 'working', weight: '220', reps: '10', completed: true },
          { id: 's5', type: 'working', weight: '220', reps: '10', completed: true },
        ],
      },
    ],
  },
  {
    id: 'w-seed-3',
    splitId: 'push',
    splitName: 'Push',
    date: isoDaysAgo(1),
    durationMinutes: 46,
    moodBefore: 'good',
    moodAfter: 'good',
    totalVolume: 5980,
    completedSets: 15,
    workingSets: 11,
    demand: { level: 'Moderado', score: 57, met: 5.0, density: 130.0, setsPerMin: 0.33, effectiveMinutes: 46 },
    estimatedCalories: 302,
    notes: 'Treino objetivo com boa densidade.',
    exercises: [
      {
        id: 'ps1',
        name: 'Supino reto máquina ou Smith',
        videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ',
        sets: [
          { id: 's1', type: 'working', weight: '72', reps: '9', completed: true },
          { id: 's2', type: 'working', weight: '76', reps: '8', completed: true },
        ],
      },
      {
        id: 'ps2',
        name: 'Crucifixo inclinado cabo',
        videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ',
        sets: [
          { id: 's3', type: 'working', weight: '17', reps: '12', completed: true },
          { id: 's4', type: 'working', weight: '17', reps: '11', completed: true },
        ],
      },
    ],
  },
  {
    id: 'w-seed-4',
    splitId: 'upper',
    splitName: 'Upper',
    date: isoDaysAgo(0),
    durationMinutes: 54,
    moodBefore: 'beast',
    moodAfter: 'beast',
    totalVolume: 9120,
    completedSets: 21,
    workingSets: 15,
    demand: { level: 'Pesado', score: 75, met: 6.5, density: 168.9, setsPerMin: 0.39, effectiveMinutes: 54 },
    estimatedCalories: 461,
    notes: 'Recorde no supino inclinado!',
    exercises: [
      {
        id: 'u1',
        name: 'Supino inclinado máquina ou halteres',
        videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8',
        sets: [
          { id: 's1', type: 'warmup', weight: '20', reps: '10', completed: true },
          { id: 's2', type: 'working', weight: '36', reps: '9', completed: true },
          { id: 's3', type: 'working', weight: '36', reps: '8', completed: true },
        ],
      },
      {
        id: 'u2',
        name: 'Crossover na polia baixa',
        substitutedFrom: 'Crucifixo inclinado cabo',
        videoUrl: 'https://www.youtube.com/watch?v=M1N804yWA-8',
        sets: [
          { id: 's4', type: 'working', weight: '18', reps: '12', completed: true },
          { id: 's5', type: 'working', weight: '18', reps: '12', completed: true },
        ],
      },
    ],
  },
];

export const createInitialCardio = (): CardioLog[] => [
  { id: 'c-1', date: dateDaysAgo(5), type: 'Esteira (Caminhada)', duration: 30, distance: 2.8, calories: 150 },
  { id: 'c-2', date: dateDaysAgo(3), type: 'Bicicleta Ergométrica', duration: 25, distance: 8.5, calories: 223 },
  { id: 'c-3', date: dateDaysAgo(1), type: 'Escada', duration: 20, distance: 1.1, calories: 231 },
  { id: 'c-4', date: dateDaysAgo(0), type: 'Esteira (Caminhada)', duration: 25, distance: 2.4, calories: 125 },
];

export const createInitialNutrition = (): NutritionLog[] => {
  const today = dateDaysAgo(0);
  return [
    { id: 'n-1', date: today, meal: 'Café da Manhã', foodId: 'ovo', foodName: 'Ovo inteiro cozido', grams: 150, kcal: 219, protein: 19.5, carbs: 0.9, fat: 14.3, fiber: 0 },
    { id: 'n-2', date: today, meal: 'Café da Manhã', foodId: 'pao', foodName: 'Pão integral', grams: 50, kcal: 127, protein: 4.7, carbs: 25.0, fat: 1.9, fiber: 3.5 },
    { id: 'n-3', date: today, meal: 'Almoço', foodId: 'frango', foodName: 'Peito de frango grelhado', grams: 180, kcal: 297, protein: 55.8, carbs: 0, fat: 6.5, fiber: 0 },
    { id: 'n-4', date: today, meal: 'Almoço', foodId: 'arroz', foodName: 'Arroz branco cozido', grams: 220, kcal: 282, protein: 5.5, carbs: 61.6, fat: 0.7, fiber: 3.5 },
    { id: 'n-5', date: today, meal: 'Almoço', foodId: 'feijao', foodName: 'Feijão carioca cozido', grams: 100, kcal: 76, protein: 4.8, carbs: 13.6, fat: 0.5, fiber: 8.5 },
    { id: 'n-6', date: today, meal: 'Lanche da Tarde', foodId: 'whey', foodName: 'Whey Protein concentrado', grams: 30, kcal: 120, protein: 24, carbs: 2.4, fat: 1.5, fiber: 0 },
    { id: 'n-7', date: today, meal: 'Lanche da Tarde', foodId: 'banana', foodName: 'Banana prata', grams: 140, kcal: 137, protein: 1.8, carbs: 36.4, fat: 0.1, fiber: 2.8 },
    { id: 'n-8', date: today, meal: 'Jantar', foodId: 'patinho', foodName: 'Patinho moído cozido', grams: 150, kcal: 329, protein: 53.9, carbs: 0, fat: 11.0, fiber: 0 },
    { id: 'n-9', date: today, meal: 'Jantar', foodId: 'batata', foodName: 'Batata doce cozida', grams: 220, kcal: 169, protein: 1.3, carbs: 40.5, fat: 0.2, fiber: 4.8 },
  ];
};
