import { AlertTriangle, CheckCircle2, HelpCircle, Cpu, FlaskConical, Sparkles } from "lucide-react";

export function PredictionBadge({ prediction, size = "md" }) {
  const configs = {
    "Likely Authentic": {
      icon: CheckCircle2,
      classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    },
    "Potentially Fake": {
      icon: AlertTriangle,
      classes: "bg-rose-500/15 text-rose-300 border-rose-500/40",
    },
    Inconclusive: {
      icon: HelpCircle,
      classes: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    },
  };

  const config = configs[prediction] || configs.Inconclusive;
  const Icon = config.icon;
  const padding = size === "lg" ? "px-3.5 py-1.5 text-sm" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide ${padding} ${config.classes}`}
    >
      <Icon className={size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5"} />
      {prediction}
    </span>
  );
}

export function ModeBadge({ analysisMode, isDemo = false }) {
  if (isDemo || analysisMode === "demo_sample") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-300">
        <Sparkles className="h-3.5 w-3.5" />
        Demo Mode Sample
      </span>
    );
  }

  if (analysisMode === "pretrained_model") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-300">
        <Cpu className="h-3.5 w-3.5" />
        Pretrained Model
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300">
      <FlaskConical className="h-3.5 w-3.5" />
      Baseline Prototype Pipeline
    </span>
  );
}
