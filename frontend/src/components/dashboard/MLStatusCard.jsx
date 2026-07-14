import React from 'react';
import { BrainCircuit } from 'lucide-react';

export default function MLStatusCard({
  healthy = true,
  accuracy = 0.87,
  lastTrained = '2 days ago',
  onRetrain,
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-card bg-surface p-6">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
          <BrainCircuit size={20} className="text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-textPrimary">Smart categorization</p>
            <span
              className={`h-1.5 w-1.5 rounded-full ${healthy ? 'bg-emerald-400' : 'bg-red-400'}`}
              aria-hidden="true"
            />
            <span className="text-xs text-textMuted">{healthy ? 'Online' : 'Offline'}</span>
          </div>
          <p className="mt-0.5 text-xs text-textMuted">
            {Math.round(accuracy * 100)}% accuracy · trained {lastTrained}
          </p>
        </div>
      </div>
      <button
        onClick={onRetrain}
        className="flex-shrink-0 rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-textPrimary
          transition-all duration-200 ease-out hover:border-white/25 hover:bg-background hover:-translate-y-0.5
          active:translate-y-0 active:scale-[0.97]"
      >
        Retrain
      </button>
    </div>
  );
}