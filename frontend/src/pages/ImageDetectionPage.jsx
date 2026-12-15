import { useEffect, useState } from "react";
import { ScanSearch, Sparkles, Trash2, AlertTriangle } from "lucide-react";
import UploadDropzone from "../components/UploadDropzone";
import LoadingOverlay from "../components/LoadingOverlay";
import AnalysisResultView from "../components/AnalysisResultView";
import PrivacyNotice from "../components/PrivacyNotice";
import { analyzeImage, getDemoAssetUrl, runDemoSample } from "../services/api";

export default function ImageDetectionPage({ onAnalysisComplete }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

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
    try {
      const res = isDemoPreview
        ? await runDemoSample("image", "live")
        : await analyzeImage(selectedFile);
      setResult(res);
      onAnalysisComplete?.();
    } catch (err) {
      setError(err.message || "Failed to analyze image.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemoSample = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(getDemoAssetUrl("image"));
    setIsDemoPreview(true);
    setError("");
    setResult(null);
  };

  const handlePreGeneratedDemo = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await runDemoSample("image", "pregenerated");
      setPreviewUrl(getDemoAssetUrl("image"));
      setIsDemoPreview(true);
      setResult(res);
      onAnalysisComplete?.();
    } catch (err) {
      setError(err.message || "Failed to load demo analysis.");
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
            <h3 className="text-base font-semibold text-white">Upload Image for Verification</h3>
            <p className="text-xs text-slate-400">
              Supports JPG, JPEG, PNG, and WEBP up to 15 MB. Evaluates ELA compression, 2D FFT spectrum, and local noise variance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemoSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Demo Image
            </button>
            <button
              type="button"
              onClick={handlePreGeneratedDemo}
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              View Pre-Labeled Demo Result
            </button>
          </div>
        </div>

        <UploadDropzone
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          allowedExtensions={[".jpg", ".jpeg", ".png", ".webp"]}
          maxSizeMB={15}
          mediaLabel="image"
          selectedFile={selectedFile}
          onFileSelected={handleFileSelected}
          onValidationError={(msg) => setError(msg)}
        />

        {(previewUrl || selectedFile) && (
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {isDemoPreview ? "Demo Sample Portrait (PNG)" : selectedFile?.name}
                </span>
                {isDemoPreview && (
                  <span className="rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                    Demo Sample
                  </span>
                )}
                {selectedFile && (
                  <span className="font-mono text-xs text-slate-400">
                    {(selectedFile.size / 1024).toFixed(1)} KB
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

            <div className="flex max-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-slate-800/80 bg-black/40 p-2">
              <img
                src={previewUrl}
                alt="Selected preview before analysis"
                className="max-h-[340px] rounded-lg object-contain"
              />
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ScanSearch className="h-4 w-4" />
                {loading ? "Analyzing Image..." : "Analyze Image"}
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
          title="Running DeepShield Image Pipeline..."
          steps={[
            "Verifying image integrity & EXIF orientation",
            "Computing Error Level Analysis (ELA) recompression map",
            "Evaluating 2D FFT spectral distribution & Laplacian noise",
            "Persisting verification summary & preparing PDF report",
          ]}
        />
      )}

      {!loading && result && <AnalysisResultView result={result} />}
    </div>
  );
}
