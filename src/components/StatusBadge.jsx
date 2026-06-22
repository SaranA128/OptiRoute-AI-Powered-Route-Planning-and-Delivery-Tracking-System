import React from 'react';

const MAP = {
  pending:     { label: 'Pending',     cls: 'bg-amber-950/40 text-amber-400 border border-amber-900/40' },
  assigned:    { label: 'Assigned',    cls: 'bg-sky-950/40 text-sky-400 border border-sky-900/40' },
  in_progress: { label: 'In Progress', cls: 'bg-purple-950/40 text-purple-400 border border-purple-900/40' },
  delivered:   { label: 'Delivered',   cls: 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' },
  failed:      { label: 'Failed',      cls: 'bg-rose-950/40 text-rose-400 border border-rose-900/40' },
};

export default function StatusBadge({ status }) {
  const { label, cls } = MAP[status] || { label: status, cls: 'bg-zinc-800 text-zinc-300 border border-zinc-700' };
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cls}`}>{label}</span>
  );
}
