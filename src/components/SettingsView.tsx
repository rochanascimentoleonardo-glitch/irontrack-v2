import { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Flame,
  Printer,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { WorkoutRecord } from '../types';
import {
  computeWorkoutMetrics,
  formatDateBR,
  getDemandBadgeClass,
} from '../utils/metrics';

export type SyncStatus = 'connecting' | 'connected' | 'syncing' | 'offline' | 'error';

interface SettingsViewProps {
  history: WorkoutRecord[];
  currentWeightKg: number;
  syncId: string;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  onChangeSyncId: (newCode: string) => void;
  onPushToCloud: () => void;
  onPullFromCloud: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onPrintReport: () => void;
  onDeleteWorkout: (id: string) => void;
  onResetDefaults: () => void;
}

export default function SettingsView({
  history,
  currentWeightKg,
  syncId,
  syncStatus,
  syncError,
  lastSyncedAt,
  onChangeSyncId,
  onPushToCloud,
  onPullFromCloud,
  onExportJSON,
  onImportJSON,
  onPrintReport,
  onDeleteWorkout,
  onResetDefaults,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [codeInput, setCodeInput] = useState(syncId);
  const [copied, setCopied] = useState(false);
  const sortedHistory = [...history].sort((a, b) => b.date.localeCompare(a.date));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(syncId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (cleaned.length < 4) return;
    onChangeSyncId(cleaned);
    setCodeInput(cleaned);
  };

  const statusMeta: Record<SyncStatus, { label: string; badgeClass: string }> = {
    connecting: {
      label: 'Conectando...',
      badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    },
    connected: {
      label: 'Sincronizado',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    },
    syncing: {
      label: 'Salvando na nuvem...',
      badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    },
    offline: {
      label: 'Modo local',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    },
    error: {
      label: 'Atenção',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    },
  };

  const badge = statusMeta[syncStatus];

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Ajustes
        </h1>
      </div>

      {/* Firebase Cloud Sync */}
      <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {syncStatus === 'error' || syncStatus === 'offline' ? (
              <CloudOff className="w-5 h-5 text-amber-400" />
            ) : (
              <Cloud className="w-5 h-5 text-emerald-400" />
            )}
            <h2 className="text-base font-bold text-white">Sincronização (Firebase)</h2>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.badgeClass}`}>
            {badge.label}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Use o mesmo código no computador e no celular para manter treinos, cardio, dieta e peso sincronizados automaticamente.
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-slate-500">Código atual</div>
            <div className="font-mono text-base font-bold text-amber-400 tracking-wider mt-0.5">
              {syncId}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar código'}
          </button>
        </div>

        <form onSubmit={handleConnect} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Colar código de outro aparelho (ex: IRON-AB12CD)"
            className="flex-1 h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={codeInput.trim().length < 4}
            className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold whitespace-nowrap transition-colors"
          >
            Conectar código
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onPushToCloud}
            className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            Enviar dados deste aparelho
          </button>
          <button
            type="button"
            onClick={onPullFromCloud}
            className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            Baixar da nuvem
          </button>
          {lastSyncedAt && (
            <span className="text-[11px] text-slate-500 ml-auto tabular-nums">
              Última sincronização:{' '}
              {new Date(lastSyncedAt).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>

        {syncError && (
          <div className="text-xs text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 leading-relaxed">
            {syncError}
          </div>
        )}
      </section>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onPrintReport}
          className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 rounded-2xl p-4 text-left transition-colors space-y-1.5"
        >
          <Printer className="w-5 h-5 text-amber-400" />
          <div className="text-sm font-bold text-white">Relatório Semanal (PDF)</div>
          <div className="text-xs text-slate-400">Gera visão pronta para impressão</div>
        </button>

        <button
          type="button"
          onClick={onExportJSON}
          className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 rounded-2xl p-4 text-left transition-colors space-y-1.5"
        >
          <Download className="w-5 h-5 text-emerald-400" />
          <div className="text-sm font-bold text-white">Exportar backup JSON</div>
          <div className="text-xs text-slate-400">Salva treinos, cardio, dieta e corpo</div>
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 rounded-2xl p-4 text-left transition-colors space-y-1.5"
        >
          <Upload className="w-5 h-5 text-sky-400" />
          <div className="text-sm font-bold text-white">Restaurar backup JSON</div>
          <div className="text-xs text-slate-400">Restaura todos os módulos salvos</div>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportJSON(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={onResetDefaults}
          className="bg-slate-900/90 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 rounded-2xl p-4 text-left transition-colors space-y-1.5"
        >
          <RotateCcw className="w-5 h-5 text-rose-400" />
          <div className="text-sm font-bold text-white">Limpar registros</div>
          <div className="text-xs text-slate-400">Zera histórico e mantém as fichas</div>
        </button>
      </div>

      {/* Workout History */}
      <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-white">Histórico de treinos</h2>
          <span className="text-xs text-slate-400 tabular-nums">{sortedHistory.length} sessões</span>
        </div>

        {sortedHistory.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">Nenhum treino salvo no histórico.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {sortedHistory.map((item) => {
              const m = computeWorkoutMetrics(item, currentWeightKg);
              const demand = item.demand || m.demand;
              const kcal =
                Number(item.estimatedCalories) > 0
                  ? Number(item.estimatedCalories)
                  : m.estimatedCalories;

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{item.splitName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getDemandBadgeClass(
                          demand.level
                        )}`}
                      >
                        {demand.level} ({demand.score}/100)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                      <span>{formatDateBR(item.date)}</span>
                      <span>·</span>
                      <span>{item.totalVolume.toLocaleString('pt-BR')} kg</span>
                      <span>·</span>
                      <span>{item.completedSets} séries</span>
                      <span>·</span>
                      <span>{item.durationMinutes} min</span>
                      <span>·</span>
                      <span className="text-amber-400 font-semibold inline-flex items-center gap-0.5">
                        <Flame className="w-3 h-3" />~{kcal} kcal
                      </span>
                    </div>
                    {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteWorkout(item.id)}
                    aria-label="Excluir treino"
                    className="w-9 h-9 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center self-end sm:self-auto shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
