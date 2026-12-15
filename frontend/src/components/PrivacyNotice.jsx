import { ShieldCheck } from "lucide-react";

export default function PrivacyNotice({ compact = false }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-cyan-500/25 bg-cyan-950/20 ${
        compact ? "px-3.5 py-2.5 text-xs" : "p-4 text-sm"
      } text-slate-300`}
    >
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
      <div>
        <span className="font-semibold text-cyan-200">Security &amp; Privacy Guarantee: </span>
        Uploaded files are validated via extension, MIME, and binary header checks, never executed, never exposed
        publicly, and automatically deleted from temporary storage immediately after analysis.
      </div>
    </div>
  );
}
