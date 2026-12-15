const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = await response.json();
      if (payload?.detail) {
        message = typeof payload.detail === "string" ? payload.detail : JSON.stringify(payload.detail);
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }
  return response.json();
}

export function getHealth() {
  return request("/api/health");
}

export function getSettings() {
  return request("/api/settings");
}

export function updateSettings(payload) {
  return request("/api/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function analyzeImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/api/analyze/image", {
    method: "POST",
    body: formData,
  });
}

export function analyzeVideo(file, { sampleIntervalSec = 1.0, maxFrames = 15 } = {}) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("sample_interval_sec", String(sampleIntervalSec));
  formData.append("max_frames", String(maxFrames));
  return request("/api/analyze/video", {
    method: "POST",
    body: formData,
  });
}

export function getHistory({ search = "", mediaType = "all", limit = 100 } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (mediaType && mediaType !== "all") params.set("media_type", mediaType);
  params.set("limit", String(limit));
  return request(`/api/history?${params.toString()}`);
}

export function getHistoryById(id) {
  return request(`/api/history/${encodeURIComponent(id)}`);
}

export function deleteHistoryById(id) {
  return request(`/api/history/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function getDemoSamples() {
  return request("/api/demo/samples");
}

export function runDemoSample(sampleType, mode = "live") {
  return request(`/api/demo/run/${encodeURIComponent(sampleType)}?mode=${encodeURIComponent(mode)}`, {
    method: "POST",
  });
}

export function getDemoAssetUrl(assetKind) {
  return `${API_BASE}/api/demo/assets/${encodeURIComponent(assetKind)}`;
}

export function getPdfReportUrl(analysisId) {
  return `${API_BASE}/api/reports/${encodeURIComponent(analysisId)}/pdf`;
}
