import {
  LayoutDashboard,
  Image as ImageIcon,
  Video,
  History,
  FileSpreadsheet,
  Info,
  Settings,
  Shield,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "image", label: "Image Detection", icon: ImageIcon },
  { id: "video", label: "Video Detection", icon: Video },
  { id: "history", label: "Analysis History", icon: History },
  { id: "reports", label: "Reports", icon: FileSpreadsheet },
  { id: "about", label: "About DeepShield AI", icon: Info },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, isOpen, onClose, engineStatus }) {
  const isPretrained = Boolean(engineStatus?.model_info?.is_pretrained);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800/80 bg-[#070b15]/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/25">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">DeepShield AI</h1>
              <p className="text-[11px] font-medium text-cyan-400/90">Media Verification</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 text-cyan-300 ring-1 ring-cyan-500/40 shadow-md shadow-cyan-500/5"
                    : "text-slate-400 hover:bg-slate-900/80 hover:text-slate-100"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-cyan-400" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Engine Mode Footer Card */}
        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Engine Status
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {engineStatus ? "Online" : "Checking"}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-slate-200">
              {isPretrained ? "Pretrained TorchScript Model" : "Baseline Forensic Pipeline"}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-slate-400">
              {isPretrained
                ? "Neural classification active."
                : "Prototype mode (ELA / FFT / Noise). No pretrained weights loaded."}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
