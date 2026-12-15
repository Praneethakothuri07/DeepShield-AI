import { Download, Clock, FileText, Cpu, ShieldAlert } from "lucide-react";
import { getPdfReportUrl } from "../services/api";
import { ModeBadge, PredictionBadge } from "./StatusBadge";
import ExplainabilityPanel from "./ExplainabilityPanel";
import VideoTimeline from "./VideoTimeline";

export default function AnalysisResultView({ result }) {
  if (!result) return null;

  const sizeKB = (result.file_size_bytes / 1024).toFixed(1);
  const anomalyPct = Math.round((result.anomaly_score || 0) * 100);

  const barColor =
    result.prediction === "Potentially Fake"
      ? "from-rose-500 to-orange-500"
      : result.prediction === "Inconclusive"
        ? "from-amber-400 to-yellow-500"
        : "from-emerald-400 to-cyan-500";

  return (
    <div className="space-y-6">
      {/* Prototype / Demo Disclosure Banner */}
      {(result.is_demo || !result.model_info?.is_pretrained) && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-amber-300">
              {result.is_demo ? "Demonstration Mode Output: " : "Prototype Baseline Notice: "}
            </span>
            {result.model_info?.disclaimer ||
              "This analysis reflects baseline signal heuristics rather than verified pretrained deepfake model accuracy."}
          </div>
        </div>
      )}

      {/* Primary Verdict Card */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-800/90 px-2.5 py-1 font-mono text-xs text-cyan-300">
                {result.id}
              </span>
              <ModeBadge analysisMode={result.analysis_mode} isDemo={result.is_demo} />
              <span className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs uppercase text-slate-400">
                {result.media_type}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white break-all">{result.filename}</h2>
            <p className="text-xs text-slate-400">
              Analyzed {new Date(result.created_at).toLocaleString()} · {sizeKB} KB · {result.mime_type}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PredictionBadge prediction={result.prediction} size="lg" />
            <a
              href={getPdfReportUrl(result.id)}
              download
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
            >
              <Download className="h-4 w-4" />
              Download PDF Report
            </a>
          </div>
        </div>

        {/* Quantitative Metrics Row */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <p className="text-xs text-slate-400">
              {result.model_info?.is_pretrained ? "Model Confidence" : "Baseline Signal Confidence"}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-white">{result.confidence_score.toFixed(1)}%</p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                style={{ width: `${Math.min(100, Math.max(4, result.confidence_score))}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <p className="text-xs text-slate-400">Aggregate Anomaly Index</p>
            <p className="mt-1.5 text-2xl font-bold text-white">{anomalyPct}%</p>
            <p className="mt-1.5 font-mono text-xs text-slate-400">Raw score: {result.anomaly_score.toFixed(3)}</p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              Processing Time
            </div>
            <p className="mt-1.5 text-2xl font-bold text-white">{result.processing_time_ms.toFixed(1)} ms</p>
            <p className="mt-1.5 text-xs text-slate-400">
              {result.image_metadata
                ? `${result.image_metadata.width} × ${result.image_metadata.height}px`
                : result.video_metadata
                  ? `${result.video_metadata.duration_sec}s · ${result.video_metadata.sampled_frames_count} frames`
                  : "Media inspected"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Cpu className="h-3.5 w-3.5 text-blue-400" />
              Detection Engine
            </div>
            <p className="mt-1.5 truncate text-sm font-semibold text-white">
              {result.model_info?.name || "DeepShield Pipeline"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {result.model_info?.backend_framework || "Python / OpenCV"}
            </p>
          </div>
        </div>
      </div>

      {/* Signal Breakdown Grid */}
      {result.signal_metrics?.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="mb-4 text-base font-semibold text-white">Forensic Signal &amp; Feature Breakdown</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {result.signal_metrics.map((metric) => {
              const badgeColor =
                metric.status === "anomalous"
                  ? "text-rose-300 bg-rose-500/15 border-rose-500/35"
                  : metric.status === "elevated"
                    ? "text-amber-300 bg-amber-500/15 border-amber-500/35"
                    : "text-emerald-300 bg-emerald-500/15 border-emerald-500/35";

              return (
                <div
                  key={metric.name}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">{metric.name}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase ${badgeColor}`}>
                      {metric.status}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xl font-bold text-cyan-300">
                    {metric.value} {metric.unit}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{metric.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Explainability Section */}
      <ExplainabilityPanel result={result} />

      {/* Video Frame Timeline if video */}
      {result.media_type === "video" && result.frame_results?.length > 0 && (
        <VideoTimeline frameResults={result.frame_results} videoMetadata={result.video_metadata} />
      )}

      {/* Limitations & Scientific Disclaimer */}
      <div className="glass-card p-5">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <div>
            <h4 className="text-sm font-semibold text-white">Limitations &amp; Responsible Interpretation</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{result.limitations}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
