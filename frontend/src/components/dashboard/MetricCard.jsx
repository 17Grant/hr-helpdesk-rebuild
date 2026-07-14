import React from 'react';

export default function MetricCard({ label = 'Metric', value = '0', icon: Icon, trend }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card bg-surface px-6 py-10 text-center shadow-card">
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10">
          <Icon size={20} className="text-primary" strokeWidth={2} />
        </div>
      )}
      <p className="text-4xl font-bold text-primary tabular-nums">{value}</p>
      <p className="mt-2 text-sm font-medium text-textPrimary">{label}</p>
      {trend && <p className="mt-1 text-xs text-textMuted">{trend}</p>}
    </div>
  );
}