import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Film, Clock } from "lucide-react";
import { PredictionBadge } from "./StatusBadge";

export default function VideoTimeline({ frameResults = [], videoMetadata }) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (!frameResults.length) {
    return null;
  }

  const activeFrame = frameResults[selectedIdx] || frameResults[0];
  const chartData = frameResults.map((fr, idx) => ({
    idx,
    timeLabel: `${fr.timestamp_sec}s`,
    anomalyPct: Number((fr.anomaly_score * 100).toFixed(1)),
    confidence: fr.confidence_score,
    prediction: fr.prediction,
    frame_index: fr.frame_index,
  }));

  return (
    <div className="glass-card space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
            <Film className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Sampled Frame Timeline &amp; Frame-by-Frame Inspection</h3>
            <p className="text-xs text-slate-400">
              {videoMetadata
                ? `${videoMetadata.sampled_frames_count} frames sampled every ${videoMetadata.sample_interval_sec}s · Resolution ${videoMetadata.resolution} · ${videoMetadata.fps} FPS`
                : `${frameResults.length} sampled frames`}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          Prototype Frame-Level Analysis
        </span>
      </div>

      {/* Anomaly Score Timeline Chart */}
      <div className="h-60 w-full rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="frameAnomalyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="timeLabel" stroke="#94a3b8" fontSize={11} />
            <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "10px",
                fontSize: "12px",
                color: "#f8fafc",
              }}
              formatter={(value) => [`${value}%`, "Frame Anomaly Score"]}
            />
            <ReferenceLine y={62} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: "Suspicious", fill: "#fda4af", fontSize: 10 }} />
            <Area
              type="monotone"
              dataKey="anomalyPct"
              stroke="#22d3ee"
              strokeWidth={2.5}
              fill="url(#frameAnomalyGrad)"
              activeDot={{ r: 6, fill: "#38bdf8" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Clickable Thumbnail Strip */}
      <div>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Select a Sampled Frame to Inspect ({frameResults.length})
        </p>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {frameResults.map((fr, idx) => {
            const isSelected = idx === selectedIdx;
            const dotColor =
              fr.prediction === "Potentially Fake"
                ? "bg-rose-400"
                : fr.prediction === "Inconclusive"
                  ? "bg-amber-400"
                  : "bg-emerald-400";

            return (
              <button
                key={`${fr.frame_index}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`group relative w-36 shrink-0 overflow-hidden rounded-xl border text-left transition ${
                  isSelected
                    ? "border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-500/30"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                }`}
              >
                {fr.thumbnail_base64 ? (
                  <img
                    src={fr.thumbnail_base64}
                    alt={`Frame ${fr.frame_index}`}
                    className="h-20 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-20 items-center justify-center text-xs text-slate-500">No thumb</div>
                )}
                <div className="p-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                    <span>#{fr.frame_index}</span>
                    <span className="flex items-center gap-1">
                      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                      {fr.timestamp_sec}s
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    Anomaly: {(fr.anomaly_score * 100).toFixed(0)}%
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inspected Frame Details */}
      {activeFrame && (
        <div className="grid gap-4 rounded-xl border border-slate-800/80 bg-slate-950/70 p-4 md:grid-cols-12">
          <div className="md:col-span-4">
            {activeFrame.thumbnail_base64 && (
              <img
                src={activeFrame.thumbnail_base64}
                alt={`Selected frame ${activeFrame.frame_index}`}
                className="w-full rounded-lg border border-slate-800 object-cover"
              />
            )}
          </div>
          <div className="flex flex-col justify-between space-y-3 md:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Clock className="h-4 w-4 text-cyan-400" />
                Frame #{activeFrame.frame_index} at {activeFrame.timestamp_sec}s
              </div>
              <PredictionBadge prediction={activeFrame.prediction} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <p className="text-[11px] text-slate-400">Anomaly Score</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {(activeFrame.anomaly_score * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <p className="text-[11px] text-slate-400">Confidence</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-cyan-300">
                  {activeFrame.confidence_score.toFixed(1)}%
                </p>
              </div>
              {(activeFrame.metrics || []).slice(0, 2).map((m) => (
                <div key={m.name} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                  <p className="truncate text-[11px] text-slate-400">{m.name}</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-200">
                    {m.value} {m.unit}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-slate-300">{activeFrame.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
}
