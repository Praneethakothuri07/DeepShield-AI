import { Shield, ArrowRight, Cpu, Lock, AlertTriangle, Code2 } from "lucide-react";

const PIPELINE_STEPS = [
  "Uploaded Media",
  "File Validation",
  "Preprocessing",
  "Image / Video Frame Extraction",
  "AI Detection Model / Baseline Engine",
  "Feature Analysis (ELA · FFT · Noise)",
  "Classification",
  "Confidence Assessment",
  "Results & PDF Report",
];

export default function AboutPage() {
  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="glass-card p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">DeepShield AI</h2>
            <p className="text-sm font-medium text-cyan-400">Detect Deception. Protect Digital Trust.</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              DeepShield AI is a modular digital media verification prototype built to help analysts and everyday
              users inspect images and videos for compression anomalies, frequency-domain artifacts, and potential
              synthetic manipulation while maintaining strict scientific transparency.
            </p>
          </div>
        </div>
      </div>

      {/* Modular Detection Architecture */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">Modular Detection Pipeline Architecture</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE_STEPS.map((step, idx) => (
            <div key={step} className="flex items-center gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-200">
                <span className="mr-1.5 font-mono text-cyan-400">0{idx + 1}</span>
                {step}
              </div>
              {idx < PIPELINE_STEPS.length - 1 && <ArrowRight className="h-4 w-4 text-slate-600" />}
            </div>
          ))}
        </div>
      </div>

      {/* Baseline vs Pretrained Model Honesty */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-3 flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="text-base font-semibold text-white">Scientific Integrity &amp; Baseline Mode</h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            Out of the box, DeepShield AI runs a deterministic <strong>Baseline Forensic Signal Pipeline</strong>{" "}
            combining Error Level Analysis (ELA), 2D FFT high-frequency energy ratios, local Laplacian noise
            variance, and chroma-luma gradient coupling. It does <strong>not</strong> fabricate random predictions
            or claim heuristic signals equal a trained neural benchmark.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Video analysis samples frames via OpenCV and assesses frame-level signals plus temporal luminance
            stability, labeled explicitly as a prototype rather than verified spatio-temporal deepfake detection.
          </p>
        </div>

        <div className="glass-card p-6">
          <div className="mb-3 flex items-center gap-2 text-cyan-300">
            <Code2 className="h-5 w-5" />
            <h3 className="text-base font-semibold text-white">Integrating Pretrained PyTorch Weights</h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            The backend <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">DeepfakeDetectionEngine</code>{" "}
            automatically upgrades to neural inference when a TorchScript model is provided:
          </p>
          <ol className="mt-2.5 list-inside list-decimal space-y-1.5 text-xs text-slate-400">
            <li>Export a trained binary classifier (e.g. XceptionNet / EfficientNet) via <code className="text-slate-200">torch.jit.save</code> expecting <code className="text-slate-200">(1, 3, 224, 224)</code> ImageNet-normalized tensors.</li>
            <li>Place the file at <code className="text-slate-200">backend/weights/deepfake_detector.pt</code> (or set <code className="text-slate-200">DEEPSHIELD_MODEL_PATH</code>).</li>
            <li>Restart FastAPI — the dashboard and PDF reports automatically reflect Pretrained Model mode.</li>
          </ol>
        </div>
      </div>

      {/* Security & Privacy */}
      <div className="glass-card p-6">
        <div className="mb-3 flex items-center gap-2 text-emerald-400">
          <Lock className="h-5 w-5" />
          <h3 className="text-base font-semibold text-white">Security &amp; Privacy Controls</h3>
        </div>
        <ul className="grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
          <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            Strict extension, MIME type, file size (15 MB image / 100 MB video), and binary container signature validation.
          </li>
          <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            Randomized UUID temporary filenames inside an isolated directory; uploaded files are never executed.
          </li>
          <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            Immediate temporary file cleanup inside <code className="text-cyan-300">try...finally</code> blocks after processing.
          </li>
          <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            No uploaded personal media is exposed via public static URLs; SQLite stores local verification records only.
          </li>
        </ul>
      </div>
    </div>
  );
}
