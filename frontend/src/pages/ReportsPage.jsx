import { useEffect, useState } from "react";
import { Download, FileText, ShieldCheck, ExternalLink } from "lucide-react";
import { getHistory, getPdfReportUrl } from "../services/api";
import { ModeBadge, PredictionBadge } from "../components/StatusBadge";

export default function ReportsPage({ onInspectRecord }) {
  const [records, setRecords] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getHistory({ limit: 100 })
      .then((res) => {
        const list = res.items || [];
        setRecords(list);
        if (list.length > 0) setActiveReport(list[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Reports List */}
      <div className="glass-card overflow-hidden lg:col-span-5">
        <div className="border-b border-slate-800/80 px-5 py-4">
          <h3 className="text-base font-semibold text-white">Generated Verification Reports</h3>
          <p className="text-xs text-slate-400">Select a record to preview summary or export PDF</p>
        </div>

        <div className="max-h-[620px] divide-y divide-slate-800/70 overflow-y-auto">
          {records.length > 0 ? (
            records.map((rec) => {
              const selected = activeReport?.id === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setActiveReport(rec)}
                  className={`flex w-full flex-col gap-2 px-5 py-4 text-left transition ${
                    selected ? "bg-cyan-500/10" : "hover:bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-cyan-300">{rec.id}</span>
                    <PredictionBadge prediction={rec.prediction} />
                  </div>
                  <p className="truncate text-sm font-medium text-white">{rec.filename}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="uppercase">{rec.media_type}</span>
                    <span>{new Date(rec.created_at).toLocaleString()}</span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              {loading ? "Loading reports..." : "No reports generated yet. Run an analysis first."}
            </div>
          )}
        </div>
      </div>

      {/* Report Preview */}
      <div className="glass-card p-6 lg:col-span-7">
        {activeReport ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-cyan-400" />
                  <span className="font-mono text-xs text-cyan-300">{activeReport.id}</span>
                  <ModeBadge analysisMode={activeReport.analysis_mode} isDemo={activeReport.is_demo} />
                </div>
                <h3 className="mt-2 text-lg font-bold text-white break-all">{activeReport.filename}</h3>
                <p className="text-xs text-slate-400">
                  Created {new Date(activeReport.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onInspectRecord(activeReport)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Full Analysis View
                </button>
                <a
                  href={getPdfReportUrl(activeReport.id)}
                  download
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Prediction</p>
                <div className="mt-1.5">
                  <PredictionBadge prediction={activeReport.prediction} />
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Confidence Score</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">
                  {Number(activeReport.confidence_score).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Processing Time</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  {Number(activeReport.processing_time_ms).toFixed(1)} ms
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Detection Explanation
              </h4>
              <p className="mt-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-200">
                {activeReport.explanation}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                Included in PDF Export
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                The downloadable PDF includes DeepShield AI branding, unique analysis ID, media metadata,
                prediction &amp; confidence scores, signal metrics breakdown, sampled video timeline (if applicable),
                and full scientific limitations &amp; disclaimers.
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              <strong>Disclaimer:</strong> {activeReport.limitations}
            </div>
          </div>
        ) : (
          <div className="flex h-80 items-center justify-center text-sm text-slate-500">
            Select a verification report from the left panel to preview details.
          </div>
        )}
      </div>
    </div>
  );
}
