import { Shield, Cpu } from "lucide-react";

export default function LoadingOverlay({ title = "Analyzing Media...", steps = [] }) {
  const defaultSteps = steps.length
    ? steps
    : [
        "Validating file signature & security constraints",
        "Preprocessing & normalizing color channels",
        "Running forensic signal / model feature extraction",
        "Computing confidence & generating verification report",
      ];

  return (
    <div className="glass-card relative overflow-hidden border-cyan-500/30 p-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-pulse" />
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
          <Shield className="h-8 w-8 animate-pulse" />
          <Cpu className="absolute -bottom-1.5 -right-1.5 h-6 w-6 rounded-lg bg-slate-950 p-1 text-blue-400 ring-1 ring-blue-500/40" />
        </div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="mt-1 text-sm text-slate-400">
          Please wait while DeepShield AI inspects the media stream securely.
        </p>

        <div className="mt-6 w-full max-w-md space-y-2.5 text-left">
          {defaultSteps.map((step, index) => (
            <div
              key={step}
              className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" style={{ animationDelay: `${index * 150}ms` }} />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
