import { useRef, useState } from "react";
import { UploadCloud, FileWarning, FileCheck2 } from "lucide-react";

export default function UploadDropzone({
  accept,
  allowedExtensions,
  maxSizeMB,
  mediaLabel,
  selectedFile,
  onFileSelected,
  onValidationError,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState("");

  const validateAndSelect = (file) => {
    if (!file) return;
    setLocalError("");

    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      const msg = `Invalid file format (${ext}). Supported formats: ${allowedExtensions.join(", ").toUpperCase()}.`;
      setLocalError(msg);
      onValidationError?.(msg);
      return;
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      const msg = `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the ${maxSizeMB} MB limit.`;
      setLocalError(msg);
      onValidationError?.(msg);
      return;
    }

    if (file.size === 0) {
      const msg = "Selected file is empty.";
      setLocalError(msg);
      onValidationError?.(msg);
      return;
    }

    onFileSelected(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndSelect(file);
  };

  return (
    <div className="space-y-2.5">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
          isDragging
            ? "border-cyan-400 bg-cyan-500/10 shadow-lg shadow-cyan-500/10"
            : "border-slate-700/90 bg-slate-950/40 hover:border-cyan-500/60 hover:bg-slate-900/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            validateAndSelect(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-transform duration-200 group-hover:scale-105">
          {selectedFile ? <FileCheck2 className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
        </div>

        <p className="text-base font-semibold text-white">
          {selectedFile ? selectedFile.name : `Drag & drop your ${mediaLabel} here`}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          or <span className="font-medium text-cyan-400 underline decoration-cyan-500/40 underline-offset-4">browse files</span> from your device
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span className="rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1 font-mono">
            {allowedExtensions.map((ext) => ext.replace(".", "").toUpperCase()).join(" · ")}
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1 font-mono">
            Max {maxSizeMB} MB
          </span>
        </div>
      </div>

      {localError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
          <FileWarning className="h-4 w-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
}
