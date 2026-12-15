import { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Timer,
  Image as ImageIcon,
  Video,
  Sparkles,
  Download,
  Eye,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import MetricCard from "../components/MetricCard";
import PrivacyNotice from "../components/PrivacyNotice";
import { ModeBadge, PredictionBadge } from "../components/StatusBadge";
import { getHistory, getPdfReportUrl } from "../services/api";

export default function DashboardPage({ onNavigate, onInspectRecord, onLaunchDemo, refreshKey }) {
  const [data, setData] = useState({ items: [], stats: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getHistory({ limit: 8 });
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load dashboard telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [refreshKey]);

  const stats = data.stats || {
    total_analyzed: 0,
    authentic_count: 0,
    manipulated_count: 0,
    inconclusive_count: 0,
    avg_processing_time_ms: 0,
    recent_series: [],
  };

  const pieData = [
    { name: "Likely Authentic", value: stats.authentic_count, color: "#10b981" },
    { name: "Potentially Fake", value: stats.manipulated_count, color: "#f43f5e" },
    { name: "Inconclusive", value: stats.inconclusive_count, color: "#f59e0b" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <PrivacyNotice compact />

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error} — Ensure the FastAPI backend is running on port 8000.
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Files Analyzed"
          value={stats.total_analyzed}
          subtitle="Images & sampled video streams"
          icon={Activity}
          accent="cyan"
        />
        <MetricCard
          title="Authentic Predictions"
          value={stats.authentic_count}
          subtitle="Within baseline normal thresholds"
          icon={CheckCircle2}
          accent="emerald"
        />
        <MetricCard
          title="Potentially Manipulated"
          value={stats.manipulated_count}
          subtitle="Flagged for elevated anomaly signals"
          icon={AlertTriangle}
          accent="rose"
        />
        <MetricCard
          title="Avg Processing Time"
          value={`${stats.avg_processing_time_ms.toFixed(0)} ms`}
          subtitle="Validation through scoring"
          icon={Timer}
          accent="blue"
        />
      </div>

      {/* Quick Launch Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate("image")}
          className="glass-card group flex items-center gap-4 p-5 text-left transition hover:border-cyan-500/50 hover:bg-slate-900/80"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-400 transition group-hover:scale-105">
            <ImageIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-white">Analyze Image</p>
            <p className="mt-0.5 text-xs text-slate-400">JPG, PNG, WEBP forensic &amp; ELA inspection</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("video")}
          className="glass-card group flex items-center gap-4 p-5 text-left transition hover:border-blue-500/50 hover:bg-slate-900/80"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-blue-400 transition group-hover:scale-105">
            <Video className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-white">Analyze Video</p>
            <p className="mt-0.5 text-xs text-slate-400">MP4, MOV, AVI OpenCV frame sampling</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onLaunchDemo}
          className="glass-card group flex items-center gap-4 p-5 text-left transition hover:border-violet-500/50 hover:bg-slate-900/80"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-400 transition group-hover:scale-105">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-white">Run Sample Demo Mode</p>
            <p className="mt-0.5 text-xs text-slate-400">Instant walkthrough with labeled demo media</p>
          </div>
        </button>
      </div>

      {/* Analytics Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Recent Detection Anomaly Telemetry</h3>
              <p className="text-xs text-slate-400">Anomaly index (%) across the most recent analyzed files</p>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {stats.recent_series.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.recent_series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                    formatter={(val, name) => [
                      `${val}%`,
                      name === "anomaly_score" ? "Anomaly Score" : "Confidence",
                    ]}
                  />
                  <Bar dataKey="anomaly_score" radius={[6, 6, 0, 0]}>
                    {stats.recent_series.map((entry) => {
                      const fill =
                        entry.prediction === "Potentially Fake"
                          ? "#f43f5e"
                          : entry.prediction === "Inconclusive"
                            ? "#f59e0b"
                            : "#22d3ee";
                      return <Cell key={entry.id} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center">
              <p className="text-sm font-medium text-slate-300">No analyses recorded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Upload an image/video or run Demo Mode to populate detection charts.
              </p>
            </div>
          )}
        </div>

        <div className="glass-card flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <h3 className="text-base font-semibold text-white">Verdict Distribution</h3>
            <p className="text-xs text-slate-400">Breakdown across stored verification records</p>
          </div>

          {pieData.length > 0 ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-52 items-center justify-center text-xs text-slate-500">
              Awaiting first scan
            </div>
          )}

          <div className="space-y-2 border-t border-slate-800/80 pt-3 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Likely Authentic
              </span>
              <span className="font-mono font-semibold">{stats.authentic_count}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                Potentially Fake
              </span>
              <span className="font-mono font-semibold">{stats.manipulated_count}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Inconclusive
              </span>
              <span className="font-mono font-semibold">{stats.inconclusive_count}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Analysis History */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-white">Recent Analysis History</h3>
            <p className="text-xs text-slate-400">Latest verification runs stored in SQLite</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("history")}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            View All History →
          </button>
        </div>

        {data.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-3">File</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Prediction</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/50">
                    <td className="px-6 py-3.5">
                      <p className="max-w-[220px] truncate font-medium text-white">{item.filename}</p>
                      <p className="font-mono text-[11px] text-slate-500">{item.id}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs uppercase text-slate-300">{item.media_type}</td>
                    <td className="px-4 py-3.5">
                      <PredictionBadge prediction={item.prediction} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-cyan-300">
                      {Number(item.confidence_score).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5">
                      <ModeBadge analysisMode={item.analysis_mode} isDemo={item.is_demo} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectRecord(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <a
                          href={getPdfReportUrl(item.id)}
                          download
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No history entries yet. Start by analyzing an image or video.
          </div>
        )}
      </div>
    </div>
  );
}
