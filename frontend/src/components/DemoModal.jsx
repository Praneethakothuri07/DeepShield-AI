import { useEffect, useState } from "react";
import { Sparkles, X, Image as ImageIcon, Video, Play, Loader2 } from "lucide-react";
import { getDemoSamples, runDemoSample } from "../services/api";

export default function DemoModal({ open, onClose, onDemoCompleted }) {
  const [catalog, setCatalog] = useState(null);
  const [runningKey, setRunningKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    getDemoSamples()
      .then(setCatalog)
      .catch((err) => setError(err.message || "Unable to load demo samples."));
  }, [open]);

  if (!open) return null;

  const handleRun = async (sampleType, mode) => {
    const key = `${sampleType}-${mode}`;
    setRunningKey(key);
    setError("");
    try {
      const record = await runDemoSample(sampleType, mode);
      onDemoCompleted(record);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to execute demo sample.");
    } finally {
      setRunningKey("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="glass-card relative w-full max-w-2xl border-violet-500/35 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close demo modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-500/15 text-violet-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Hackathon &amp; Presentation Demo Mode</h3>
            <p className="text-xs text-slate-400">
              Launch an end-to-end verification walkthrough using synthetic demo media.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
          {catalog?.notice ||
            "DEMO MODE: Sample media and demonstration results are provided strictly for walkthroughs and are clearly distinguished from real uploaded media."}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {/* Image Sample */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ImageIcon className="h-4 w-4 text-cyan-400" />
              Sample Image (PNG)
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Synthetic portrait target with an injected compression/noise patch for ELA testing.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={Boolean(runningKey)}
                onClick={() => handleRun("image", "live")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                {runningKey === "image-live" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Run Live Analysis on Demo Image
              </button>
              <button
                type="button"
                disabled={Boolean(runningKey)}
                onClick={() => handleRun("image", "pregenerated")}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
              >
                {runningKey === "image-pregenerated" ? "Loading..." : "Load Pre-Generated Image Demo"}
              </button>
            </div>
          </div>

          {/* Video Sample */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Video className="h-4 w-4 text-blue-400" />
              Sample Video Clip
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              4-second synthetic clip with a localized distortion window to showcase OpenCV frame sampling.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={Boolean(runningKey)}
                onClick={() => handleRun("video", "live")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                {runningKey === "video-live" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Run Live Analysis on Demo Video
              </button>
              <button
                type="button"
                disabled={Boolean(runningKey)}
                onClick={() => handleRun("video", "pregenerated")}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
              >
                {runningKey === "video-pregenerated" ? "Loading..." : "Load Pre-Generated Video Demo"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
