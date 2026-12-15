import { useEffect, useState } from "react";
import { Save, CheckCircle2, AlertTriangle, Server } from "lucide-react";
import { getSettings, updateSettings } from "../services/api";

export default function SettingsPage({ engineStatus }) {
  const [form, setForm] = useState({
    default_sample_interval_sec: 1.0,
    default_max_frames: 15,
    inconclusive_threshold: 0.42,
    suspicious_threshold: 0.62,
    auto_cleanup_temp: true,
    show_demo_banner: true,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getSettings()
      .then((data) => setForm((prev) => ({ ...prev, ...data })))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setError("");
    try {
      const updated = await updateSettings(form);
      setForm(updated);
      setSavedMsg("Settings saved to SQLite.");
    } catch (err) {
      setError(err.message || "Failed to update settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="glass-card space-y-5 p-6 lg:col-span-8">
        <div>
          <h3 className="text-base font-semibold text-white">Detection &amp; Sampling Preferences</h3>
          <p className="text-xs text-slate-400">
            Configure default OpenCV video sampling parameters and baseline score thresholds.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Default Video Frame Interval (seconds)
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="10"
              value={form.default_sample_interval_sec}
              onChange={(e) =>
                setForm({ ...form, default_sample_interval_sec: Number(e.target.value) })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Default Max Sampled Frames
            </label>
            <input
              type="number"
              min="3"
              max="30"
              value={form.default_max_frames}
              onChange={(e) => setForm({ ...form, default_max_frames: Number(e.target.value) })}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Inconclusive Threshold (0.10 – 0.80)
            </label>
            <input
              type="number"
              step="0.02"
              min="0.1"
              max="0.8"
              value={form.inconclusive_threshold}
              onChange={(e) =>
                setForm({ ...form, inconclusive_threshold: Number(e.target.value) })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Potentially Fake Threshold (0.20 – 0.95)
            </label>
            <input
              type="number"
              step="0.02"
              min="0.2"
              max="0.95"
              value={form.suspicious_threshold}
              onChange={(e) =>
                setForm({ ...form, suspicious_threshold: Number(e.target.value) })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-800/80 pt-4">
          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-sm">
            <div>
              <p className="font-medium text-white">Automatic Temporary File Cleanup</p>
              <p className="text-xs text-slate-400">Enforced immediately after image/video analysis completes.</p>
            </div>
            <input
              type="checkbox"
              checked={form.auto_cleanup_temp}
              onChange={(e) => setForm({ ...form, auto_cleanup_temp: e.target.checked })}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-sm">
            <div>
              <p className="font-medium text-white">Display Prototype &amp; Demo Disclosures</p>
              <p className="text-xs text-slate-400">Keep baseline limitations prominently surfaced on result pages.</p>
            </div>
            <input
              type="checkbox"
              checked={form.show_demo_banner}
              onChange={(e) => setForm({ ...form, show_demo_banner: e.target.checked })}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{savedMsg}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>

      {/* Engine Diagnostics */}
      <div className="glass-card space-y-4 p-6 lg:col-span-4">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">Backend Engine Diagnostics</h3>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="text-slate-400">Active Pipeline</span>
            <p className="mt-1 font-semibold text-white">
              {engineStatus?.model_info?.name || "Connecting..."}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="text-slate-400">PyTorch Runtime</span>
            <p className="mt-1 font-mono text-cyan-300">
              {engineStatus?.torch_available ? "Available" : "Not detected (OpenCV/NumPy fallback)"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="text-slate-400">Upload Security Limits</span>
            <p className="mt-1 font-mono text-slate-200">
              Images: {engineStatus?.limits?.max_image_size_mb ?? 15} MB · Videos:{" "}
              {engineStatus?.limits?.max_video_size_mb ?? 100} MB
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
