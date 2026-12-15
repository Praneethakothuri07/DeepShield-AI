import { useState } from "react";
import { Eye, Layers, Info, AlertCircle } from "lucide-react";

export default function ExplainabilityPanel({ result }) {
  const [viewMode, setViewMode] = useState("original");
  const [showGridRegions, setShowGridRegions] = useState(false);

  const hasEla = Boolean(result.ela_heatmap_base64);
  const regions = result.forensic_regions || [];
  const previewSrc = result.preview_base64;

  return (
    <div className="glass-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Eye className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Explainable Detection &amp; Visual Evidence</h3>
            <p className="text-xs text-slate-400">
              {result.localization_available
                ? "Model localization output available."
                : "No trained neural localization (Grad-CAM) active — showing signal-level forensic inspection."}
            </p>
          </div>
        </div>

        {hasEla && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("original")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "original"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50"
                  : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              Original Preview
            </button>
            <button
              type="button"
              onClick={() => setViewMode("ela")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "ela"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50"
                  : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              ELA Signal Map
            </button>
            {regions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowGridRegions((prev) => !prev)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  showGridRegions
                    ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/50"
                    : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {showGridRegions ? "Hide Residual Blocks" : `Show Residual Blocks (${regions.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Visual Preview Container */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
            {previewSrc || result.ela_heatmap_base64 ? (
              <div className="relative flex min-h-[240px] items-center justify-center">
                <img
                  src={viewMode === "ela" && hasEla ? result.ela_heatmap_base64 : previewSrc}
                  alt={viewMode === "ela" ? "ELA compression residual map" : "Analyzed media preview"}
                  className="max-h-[340px] w-full object-contain"
                />

                {showGridRegions &&
                  regions.map((region, idx) => (
                    <div
                      key={`${region.x_pct}-${region.y_pct}-${idx}`}
                      title={region.note}
                      style={{
                        left: `${region.x_pct}%`,
                        top: `${region.y_pct}%`,
                        width: `${region.w_pct}%`,
                        height: `${region.h_pct}%`,
                      }}
                      className="pointer-events-auto absolute border-2 border-amber-400/90 bg-amber-400/10"
                    >
                      <span className="absolute left-0 top-0 bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                        z={region.z_score}
                      </span>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex h-60 items-center justify-center text-sm text-slate-500">
                No visual preview available for this record.
              </div>
            )}
          </div>

          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 p-2.5 text-xs text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span>
              {viewMode === "ela"
                ? "Error Level Analysis (ELA) visualizes JPEG recompression difference magnitudes. Brighter areas indicate higher compression residuals—this is a signal-processing aid, not neural Grad-CAM."
                : result.model_info?.localization_note ||
                  "Preview shows the analyzed media. Suspicious regions are only marked when statistical signal thresholds (>2.1 sigma) are exceeded."}
            </span>
          </div>
        </div>

        {/* Pattern & Indicator Breakdown */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Detected Patterns &amp; Explanation
            </h4>
            <p className="mt-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-200">
              {result.explanation}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Observed Indicators
            </h4>
            <ul className="mt-2 space-y-2">
              {(result.suspicious_indicators || []).map((indicator, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-800/70 bg-slate-900/50 px-3 py-2 text-xs text-slate-300"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span>{indicator}</span>
                </li>
              ))}
            </ul>
          </div>

          {!result.localization_available && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <strong>Localization Note:</strong> Genuine neural manipulation localization (e.g., Grad-CAM /
              pixel-mask segmentation) requires a pretrained localization model. DeepShield AI never fabricates
              arbitrary bounding boxes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
