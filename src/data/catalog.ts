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
    id: 'pull',
    name: 'Pull',
    focus: '',
    exercises: [
      { id: 'pu1', name: 'Remada curvada', videoUrl: 'https://www.youtube.com/watch?v=kBWAon7ItDw', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'pu2', name: 'Remada baixa pegada aberta', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'pu3', name: 'Serrote', videoUrl: 'https://www.youtube.com/watch?v=pYcpY20QaE8', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'pu4', name: 'Pulley frente triângulo', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'pu5', name: 'Rosca direta cabo', videoUrl: 'https://www.youtube.com/watch?v=NFzTWp2qpiE', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
    ],
  },
  {
    id: 'push',
    name: 'Push',
    focus: '',
    exercises: [
      { id: 'ps1', name: 'Supino inclinado máquina ou halteres', videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'ps2', name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'ps3', name: 'Voador', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'ps4', name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'ps5', name: 'Elevação lateral máquina ou cabo unilateral', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'ps6', name: 'Tríceps polia alta', videoUrl: 'https://www.youtube.com/watch?v=2-LAMcpzODU', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
    ],
  },
  {
    id: 'legs',
    name: 'Legs',
    focus: '',
    exercises: [
      { id: 'lg1', name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'lg2', name: 'Agachamento Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'lg3', name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'lg4', name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'lg5', name: 'Stiff', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
    ],
  },
  {
    id: 'upper',
    name: 'Upper',
    focus: '',
    exercises: [
      { id: 'u1', name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'u2', name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'u3', name: 'Pulley frente aberto', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'u4', name: 'Remada baixa triângulo', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'u5', name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'u6', name: 'Rosca direta banco 45 graus', videoUrl: 'https://www.youtube.com/watch?v=soxrZlIl35U', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'u7', name: 'Tríceps francês com corda', videoUrl: 'https://www.youtube.com/watch?v=YbX7Wd8jQ-Q', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
    ],
  },
  {
    id: 'lower',
    name: 'Lower',
    focus: '',
    exercises: [
      { id: 'l1', name: 'Flexor sentado', videoUrl: 'https://www.youtube.com/watch?v=Orxowest56U', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'l2', name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'l3', name: 'Elevação de quadril', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM', targetSets: 2, targetReps: '6-10', hasWarmup: true, hasAdjustments: true },
      { id: 'l4', name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
      { id: 'l5', name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ', targetSets: 2, targetReps: '6-10', hasWarmup: false, hasAdjustments: true },
    ],
  },
];

export { DEFAULT_FOODS } from './foodsDatabase';

export const createInitialBodyMetrics = (): BodyMetric[] => [];

export const createInitialHistory = (): WorkoutRecord[] => [];

export const createInitialCardio = (): CardioLog[] => [];

export const createInitialNutrition = (): NutritionLog[] => [];

