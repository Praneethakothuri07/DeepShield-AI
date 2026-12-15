import { Menu, Sparkles, Upload } from "lucide-react";

const PAGE_TITLES = {
  dashboard: {
    title: "Security Operations Dashboard",
    subtitle: "Detect Deception. Protect Digital Trust.",
  },
  image: {
    title: "Image Deepfake & Manipulation Detection",
    subtitle: "Upload JPG, JPEG, PNG, or WEBP for signal-level forensic inspection.",
  },
  video: {
    title: "Video Frame Sampling & Deepfake Analysis",
    subtitle: "Extract and inspect sampled OpenCV frames across MP4, MOV, or AVI streams.",
  },
  history: {
    title: "Analysis History",
    subtitle: "Search, filter, inspect, and manage persisted SQLite verification records.",
  },
  reports: {
    title: "Verification Reports Center",
    subtitle: "Review findings and export branded PDF forensic reports.",
  },
  about: {
    title: "About DeepShield AI",
    subtitle: "Modular detection pipeline, scientific integrity, and privacy safeguards.",
  },
  settings: {
    title: "Platform Settings",
    subtitle: "Configure sampling intervals, threshold sensitivity, and engine preferences.",
  },
};

export default function Header({ activePage, onOpenMenu, onQuickUpload, onLaunchDemo }) {
  const info = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b15]/85 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:text-white lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">{info.title}</h2>
            <p className="text-xs text-slate-400">{info.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onLaunchDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            Demo Mode
          </button>
          <button
            type="button"
            onClick={onQuickUpload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <Upload className="h-3.5 w-3.5" />
            Quick Upload
          </button>
        </div>
      </div>
    </header>
  );
}
