export default function MetricCard({ title, value, subtitle, icon: Icon, accent = "cyan" }) {
  const accentMap = {
    cyan: "from-cyan-500/20 to-blue-500/5 text-cyan-400 border-cyan-500/20",
    emerald: "from-emerald-500/20 to-teal-500/5 text-emerald-400 border-emerald-500/20",
    rose: "from-rose-500/20 to-orange-500/5 text-rose-400 border-rose-500/20",
    blue: "from-blue-500/20 to-indigo-500/5 text-blue-400 border-blue-500/20",
  };

  const style = accentMap[accent] || accentMap.cyan;

  return (
    <div className="glass-card relative overflow-hidden p-5 transition-all duration-200 hover:border-slate-700">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {subtitle && <p className="mt-1.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${style}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
