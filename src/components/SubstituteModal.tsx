import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, X } from 'lucide-react';
import { MUSCLE_GROUP_SUBSTITUTES } from '../data/catalog';
import { SubstituteModalState } from '../types';
import { detectMuscleGroup } from '../utils/metrics';

interface SubstituteModalProps {
  modal: SubstituteModalState | null;
  onClose: () => void;
  onApply: (newName: string, newVideoUrl: string, applyToSplit: boolean) => void;
}

export default function SubstituteModal({ modal, onClose, onApply }: SubstituteModalProps) {
  const [selectedGroup, setSelectedGroup] = useState('Peitoral Superior');
  const [customName, setCustomName] = useState('');
  const [customVideo, setCustomVideo] = useState('');
  const [applyToSplit, setApplyToSplit] = useState(false);

  useEffect(() => {
    if (modal) {
      setSelectedGroup(detectMuscleGroup(modal.exercise.name));
      setCustomName('');
      setCustomVideo('');
      setApplyToSplit(false);
    }
  }, [modal]);

  if (!modal) return null;

  const currentName = modal.exercise.name;
  const options = (MUSCLE_GROUP_SUBSTITUTES[selectedGroup] || []).filter(
    (opt) => opt.name.toLowerCase() !== currentName.toLowerCase()
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-medium mb-1">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Substituir exercício</span>
            </div>
            <h3 className="text-base font-bold text-white truncate">{currentName}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Grupo detectado: {detectMuscleGroup(currentName)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div>
            <label htmlFor="sub-muscle-select" className="block text-xs font-medium text-slate-400 mb-1.5">
              Grupo muscular
            </label>
            <select
              id="sub-muscle-select"
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
            >
              {Object.keys(MUSCLE_GROUP_SUBSTITUTES).map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">
              Sugestões equivalentes para {selectedGroup}
            </div>
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
              {options.map((opt) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => onApply(opt.name, opt.videoUrl, applyToSplit)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-amber-500/10 transition-colors group"
                >
                  <span className="text-sm font-medium text-slate-100 group-hover:text-amber-300 transition-colors">
                    {opt.name}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-semibold text-amber-400 shrink-0 whitespace-nowrap">
                    Escolher
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
              {options.length === 0 && (
                <div className="px-4 py-4 text-xs text-slate-500">
                  Nenhuma outra sugestão listada neste grupo. Use o campo personalizado abaixo.
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="text-xs font-medium text-slate-400">Ou cadastre outro exercício</div>
            <input
              type="text"
              placeholder="Ex.: Supino declinado na máquina"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="w-full h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            <input
              type="url"
              placeholder="Link do vídeo no YouTube (opcional)"
              value={customVideo}
              onChange={(e) => setCustomVideo(e.target.value)}
              className="w-full h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            <button
              type="button"
              disabled={!customName.trim()}
              onClick={() => onApply(customName.trim(), customVideo.trim(), applyToSplit)}
              className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-sm font-bold transition-colors"
            >
              Aplicar exercício personalizado
            </button>
          </div>

          {modal.context === 'active' && (
            <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyToSplit}
                onChange={(e) => setApplyToSplit(e.target.checked)}
                className="mt-0.5 rounded border-slate-600 bg-slate-950 text-amber-500 focus:ring-amber-500"
              />
              <span>
                Salvar substituição também na ficha fixa (manter nos próximos treinos)
              </span>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
