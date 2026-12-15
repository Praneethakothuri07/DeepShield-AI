import { useEffect, useState } from "react";
import { Film, Sparkles, Trash2, AlertTriangle, Sliders } from "lucide-react";
import UploadDropzone from "../components/UploadDropzone";
import LoadingOverlay from "../components/LoadingOverlay";
import AnalysisResultView from "../components/AnalysisResultView";
import PrivacyNotice from "../components/PrivacyNotice";
import { analyzeVideo, getDemoAssetUrl, getSettings, runDemoSample } from "../services/api";

export default function VideoDetectionPage({ onAnalysisComplete }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [sampleInterval, setSampleInterval] = useState(1.0);
  const [maxFrames, setMaxFrames] = useState(15);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    getSettings()
      .then((cfg) => {
        if (cfg?.default_sample_interval_sec) setSampleInterval(cfg.default_sample_interval_sec);
        if (cfg?.default_max_frames) setMaxFrames(cfg.default_max_frames);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelected = (file) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setIsDemoPreview(false);
    setError("");
    setResult(null);
  };

  const handleClear = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl("");
    setIsDemoPreview(false);
    setError("");
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile && !isDemoPreview) return;
    setLoading(true);
    setError("");
    setStatusMessage("Extracting frames with OpenCV & evaluating temporal stability...");
    try {
      const res = isDemoPreview
        ? await runDemoSample("video", "live")
        : await analyzeVideo(selectedFile, { sampleIntervalSec: sampleInterval, maxFrames });
      setResult(res);
      setStatusMessage("Frame extraction and prototype assessment complete.");
      onAnalysisComplete?.();
    } catch (err) {
      setError(err.message || "Failed to analyze video.");
      setStatusMessage("");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemoVideo = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(getDemoAssetUrl("video"));
    setIsDemoPreview(true);
    setError("");
    setResult(null);
  };

  const handlePreGeneratedDemo = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await runDemoSample("video", "pregenerated");
      setPreviewUrl(getDemoAssetUrl("video"));
      setIsDemoPreview(true);
      setResult(res);
      onAnalysisComplete?.();
    } catch (err) {
      setError(err.message || "Failed to run video demo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PrivacyNotice compact />

      <div className="glass-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">Upload Video for Frame-Sampled Prototype Analysis</h3>
            <p className="text-xs text-slate-400">
              Supports MP4, MOV, and AVI up to 100 MB. Extracts frames with OpenCV at configurable intervals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemoVideo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Demo Video
            </button>
            <button
              type="button"
              onClick={handlePreGeneratedDemo}
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              View Pre-Labeled Video Demo
            </button>
          </div>
        </div>

        <UploadDropzone
          accept=".mp4,.mov,.avi,video/mp4,video/quicktime,video/x-msvideo"
          allowedExtensions={[".mp4", ".mov", ".avi"]}
          maxSizeMB={100}
          mediaLabel="video"
          selectedFile={selectedFile}
          onFileSelected={handleFileSelected}
          onValidationError={(msg) => setError(msg)}
        />

        {/* Sampling Configuration */}
        <div className="mt-5 grid gap-4 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Sliders className="h-3.5 w-3.5 text-cyan-400" />
              Frame Sampling Interval
            </label>
            <select
              value={sampleInterval}
              onChange={(e) => setSampleInterval(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value={0.5}>Every 0.5 seconds (High density)</option>
              <option value={1.0}>Every 1.0 second (Balanced)</option>
              <option value={2.0}>Every 2.0 seconds (Fast)</option>
              <option value={5.0}>Every 5.0 seconds (Long clips)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Maximum Sampled Frames
            </label>
            <select
              value={maxFrames}
              onChange={(e) => setMaxFrames(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value={8}>Up to 8 frames</option>
              <option value={15}>Up to 15 frames</option>
              <option value={20}>Up to 20 frames</option>
              <option value={30}>Up to 30 frames</option>
            </select>
          </div>
        </div>

        {(previewUrl || selectedFile) && (
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {isDemoPreview ? "Demo Synthetic Video Clip" : selectedFile?.name}
                </span>
                {isDemoPreview && (
                  <span className="rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                    Demo Sample
                  </span>
                )}
                {selectedFile && (
                  <span className="font-mono text-xs text-slate-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-black/50">
              <video
                key={previewUrl}
                src={previewUrl}
                controls
                className="mx-auto max-h-[340px] w-full"
              >
                Your browser cannot play this video codec inline; OpenCV on the backend will still extract frames.
              </video>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {statusMessage || "Ready to extract frames via OpenCV."}
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Film className="h-4 w-4" />
                {loading ? "Extracting & Analyzing Frames..." : "Analyze Video"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {loading && (
        <LoadingOverlay
          title="Extracting & Inspecting Video Frames..."
          steps={[
            "Validating container signature & readable video stream",
            `Sampling frames at ${sampleInterval}s intervals via OpenCV`,
            "Running frame-by-frame baseline signal checks & temporal delta",
            "Building interactive timeline & PDF verification report",
          ]}
        />
      )}

      {!loading && result && <AnalysisResultView result={result} />}
    </div>
  );
}
