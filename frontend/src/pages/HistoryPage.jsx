import { useEffect, useState } from "react";
import { Search, Trash2, Eye, Download, ArrowLeft, RefreshCw } from "lucide-react";
import { deleteHistoryById, getHistory, getPdfReportUrl } from "../services/api";
import { ModeBadge, PredictionBadge } from "../components/StatusBadge";
import AnalysisResultView from "../components/AnalysisResultView";

export default function HistoryPage({ selectedRecord, onSelectRecord, onDataChanged }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [mediaFilter, setMediaFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getHistory({ search, mediaType: mediaFilter, limit: 200 });
      setItems(res.items || []);
    } catch (err) {
      setError(err.message || "Unable to fetch analysis history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchHistory, 180);
    return () => clearTimeout(timer);
  }, [search, mediaFilter]);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryById(id);
      if (selectedRecord?.id === id) {
        onSelectRecord(null);
      }
      await fetchHistory();
      onDataChanged?.();
    } catch (err) {
      setError(err.message || "Failed to delete analysis record.");
    }
  };

  if (selectedRecord) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onSelectRecord(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analysis History
        </button>
        <AnalysisResultView result={selectedRecord} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Controls */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["all", "image", "video"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setMediaFilter(filter)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                mediaFilter === filter
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50"
                  : "border border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
              }`}
            >
              {filter === "all" ? "All Media" : `${filter}s`}
            </button>
          ))}

          <button
            type="button"
            onClick={fetchHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* History Table */}
      <div className="glass-card overflow-hidden">
        {items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-3.5">Filename / ID</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Prediction</th>
                  <th className="px-4 py-3.5">Confidence</th>
                  <th className="px-4 py-3.5">Mode</th>
                  <th className="px-4 py-3.5">Analyzed At</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/50">
                    <td className="px-6 py-4">
                      <p className="max-w-[240px] truncate font-medium text-white">{item.filename}</p>
                      <p className="font-mono text-[11px] text-slate-500">{item.id}</p>
                    </td>
                    <td className="px-4 py-4 text-xs uppercase text-slate-300">{item.media_type}</td>
                    <td className="px-4 py-4">
                      <PredictionBadge prediction={item.prediction} />
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-cyan-300">
                      {Number(item.confidence_score).toFixed(1)}%
                    </td>
                    <td className="px-4 py-4">
                      <ModeBadge analysisMode={item.analysis_mode} isDemo={item.is_demo} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectRecord(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </button>
                        <a
                          href={getPdfReportUrl(item.id)}
                          download
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                          title="Delete analysis record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center text-sm text-slate-400">
            {loading ? "Loading history..." : "No matching analysis records found."}
          </div>
        )}
      </div>
    </div>
  );
}
