import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  RefreshCw,
  Trash2,
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  ServerCrash,
  Sparkles,
  FileImage,
  FolderGit2,
  Loader2,
} from "lucide-react";
import { analyzeFruitImage, reloadModelService } from "../services/apiClient";
import { BACKEND_TARGET_URL } from "../config/api";
import { formatClassLabel } from "../data/fruits";

const SAMPLE_FRUITS = [
  { label: "Apple", src: "/images/apple.png", filename: "sample_apple.png" },
  { label: "Banana", src: "/images/banana.png", filename: "sample_banana.png" },
  { label: "Orange", src: "/images/orange.png", filename: "sample_orange.png" },
];

export default function ScannerSection({
  selectedFile,
  previewUrl,
  onSelectFile,
  onClearFile,
  modelStatus,
  backendReachable,
  onModelStatusUpdated,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState(null);

  const isModelReady = Boolean(modelStatus?.model_loaded);

  const handleFileChosen = (file) => {
    if (!file) return;
    setScanResult(null);
    setScanError(null);
    onSelectFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileChosen(file);
  };

  const handleLoadSample = async (sample) => {
    try {
      const res = await fetch(sample.src);
      const blob = await res.blob();
      const file = new File([blob], sample.filename, { type: blob.type || "image/png" });
      handleFileChosen(file);
    } catch {
      setScanError("Could not load sample image into scanner.");
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile || isScanning) return;
    setIsScanning(true);
    setScanError(null);
    setScanResult(null);

    try {
      const result = await analyzeFruitImage(selectedFile);
      setScanResult(result);
    } catch (err) {
      setScanError(err.message || "Failed to connect to the backend prediction API.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleReloadModel = async () => {
    setIsReloading(true);
    try {
      const updated = await reloadModelService();
      onModelStatusUpdated(updated, true);
    } catch {
      onModelStatusUpdated(null, false);
    } finally {
      setIsReloading(false);
    }
  };

  const handleRemove = () => {
    setScanResult(null);
    setScanError(null);
    onClearFile();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <section id="scanner" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Live Backend Status Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#a3ff12]">
              Live Neural Interface
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-2">
              AI Fruit <span className="text-[#a3ff12]">Scanner</span>
            </h2>
            <p className="text-zinc-400 mt-3 max-w-2xl">
              Upload an image of an <strong className="text-zinc-200">Apple, Banana, or Orange</strong>{" "}
              to test validation, 224×224 RGB tensor preprocessing, and live 6-class prediction
              against your backend at{" "}
              <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded">
                {BACKEND_TARGET_URL}
              </code>
              .
            </p>
            <div className="mt-3 inline-flex flex-wrap items-center gap-2 text-xs text-zinc-300 bg-emerald-950/40 border border-emerald-500/20 rounded-xl px-3.5 py-2">
              <span className="font-semibold text-[#a3ff12]">Supported Model Scope:</span>
              <span>
                Apples (<code>freshapples</code> / <code>rottenapples</code>), Bananas (
                <code>freshbanana</code> / <code>rottenbanana</code>), Oranges (
                <code>freshoranges</code> / <code>rottenoranges</code>)
              </span>
            </div>
          </div>

          <div className="glass-card-subtle rounded-2xl p-4 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              {!backendReachable ? (
                <ServerCrash className="w-5 h-5 text-red-400" />
              ) : isModelReady ? (
                <CheckCircle2 className="w-5 h-5 text-[#a3ff12]" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              )}
              <div>
                <p className="text-xs text-zinc-400">Backend ML Service</p>
                <p className="text-sm font-semibold text-white">
                  {!backendReachable
                    ? "Not Reachable"
                    : isModelReady
                      ? "TensorFlow CNN Connected"
                      : "Placeholder Active (Untrained)"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReloadModel}
              disabled={isReloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-lime-400/15 border border-white/10 hover:border-lime-400/35 text-xs font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReloading ? "animate-spin" : ""}`} />
              <span>Re-check Model</span>
            </button>
          </div>
        </div>

        {/* Main Scanner Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Uploader & Preview */}
          <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.bmp,image/*"
                className="hidden"
                onChange={(e) => handleFileChosen(e.target.files?.[0])}
              />

              {!previewUrl ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center transition-all ${
                    isDragging
                      ? "border-[#a3ff12] bg-[#a3ff12]/10 scale-[1.01]"
                      : "border-emerald-500/30 hover:border-[#a3ff12]/70 bg-black/30 hover:bg-emerald-950/20"
                  }`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#a3ff12]/10 border border-[#a3ff12]/30 flex items-center justify-center mx-auto mb-5 text-[#a3ff12]">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    Drop your fruit image here
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2">
                    or <span className="text-[#a3ff12] underline underline-offset-4">browse files</span> from your device
                  </p>
                  <p className="text-xs font-mono text-zinc-500 mt-4">
                    Supports JPG, PNG, WEBP, BMP · Max 10 MB
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-black/60 border border-white/10 aspect-[4/3]">
                    <img
                      src={previewUrl}
                      alt="Selected fruit for freshness analysis"
                      className="w-full h-full object-contain"
                    />

                    {/* Scanning Laser Beam Animation */}
                    <AnimatePresence>
                      {isScanning && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-emerald-950/35 backdrop-blur-[1px]"
                        >
                          <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#a3ff12] to-transparent shadow-[0_0_24px_#a3ff12] animate-scan-beam" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="px-4 py-2 rounded-full bg-black/80 border border-[#a3ff12]/40 flex items-center gap-2 text-xs font-mono text-[#a3ff12]">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>ANALYZING TENSOR...</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* File info & Replace/Remove controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-black/40 border border-white/10 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileImage className="w-4 h-4 text-[#a3ff12] shrink-0" />
                      <div className="truncate">
                        <p className="text-sm font-medium text-white truncate">
                          {selectedFile?.name}
                        </p>
                        <p className="text-xs text-zinc-400 font-mono">
                          {selectedFile
                            ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isScanning}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Replace</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRemove}
                        disabled={isScanning}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs font-medium text-red-300 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Sample Selector */}
              <div className="mt-5">
                <p className="text-xs uppercase tracking-wider text-zinc-400 mb-2.5">
                  Or load a studio sample image:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_FRUITS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => handleLoadSample(sample)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-lime-400/15 border border-white/10 hover:border-lime-400/35 text-xs font-medium text-zinc-200 transition-all cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Analyze Button */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!selectedFile || isScanning}
                className={`w-full py-4 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                  !selectedFile || isScanning
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    : "bg-[#a3ff12] text-black hover:bg-[#b6ff3f] neon-glow active:scale-[0.99]"
                }`}
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Running Backend Pipeline...</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="w-5 h-5" />
                    <span>Analyze Freshness</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Honest Prediction & Diagnostics Panel */}
          <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {isScanning ? (
                <motion.div
                  key="scanning"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="my-auto py-12 text-center space-y-5"
                >
                  <div className="w-16 h-16 rounded-full border-2 border-[#a3ff12]/30 border-t-[#a3ff12] animate-spin mx-auto" />
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-white">
                      Scanning Produce Telemetry
                    </h3>
                    <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
                      Sending image to <code className="text-[#a3ff12]">POST /api/predict</code>,
                      validating format, resizing to 224×224 RGB, and querying the active ML service.
                    </p>
                  </div>
                </motion.div>
              ) : scanError ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="my-auto rounded-2xl border border-red-400/30 bg-red-500/10 p-6 space-y-3"
                >
                  <div className="flex items-center gap-2.5 text-red-300 font-display font-semibold text-lg">
                    <ServerCrash className="w-5 h-5" />
                    <span>Request Could Not Complete</span>
                  </div>
                  <p className="text-sm text-red-200/90 leading-relaxed">{scanError}</p>
                  <p className="text-xs font-mono text-zinc-400">
                    Verify your Starlette backend is running on {BACKEND_TARGET_URL}.
                  </p>
                </motion.div>
              ) : scanResult?.kind === "prediction" ? (
                <motion.div
                  key="prediction"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/15 border border-lime-400/30 text-xs font-semibold text-[#a3ff12]">
                      <Sparkles className="w-3.5 h-3.5" />
                      LIVE CNN PREDICTION
                    </span>
                    <span className="text-xs font-mono text-zinc-400">
                      HTTP {scanResult.httpStatus}
                    </span>
                  </div>

                  {/* Top Prediction Highlight */}
                  {scanResult.payload.top_prediction && (() => {
                    const formatted = formatClassLabel(scanResult.payload.top_prediction.label);
                    return (
                      <div
                        className={`rounded-2xl bg-gradient-to-br from-emerald-950/80 to-black/70 border p-6 ${
                          formatted.isFresh ? "border-[#a3ff12]/40" : "border-red-400/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs uppercase tracking-widest text-zinc-400">
                            Top Classification
                          </p>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                              formatted.isFresh
                                ? "bg-lime-400/15 text-[#a3ff12] border border-lime-400/30"
                                : "bg-red-500/15 text-red-300 border border-red-400/30"
                            }`}
                          >
                            {formatted.freshness}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 mt-2">
                          <div>
                            <h3 className="font-display text-3xl sm:text-4xl font-bold text-white">
                              {formatted.displayName}
                            </h3>
                            <p className="text-xs font-mono text-zinc-400 mt-1">
                              Class key: <span className="text-zinc-200">{formatted.rawLabel}</span>
                            </p>
                          </div>
                          <span
                            className={`font-mono text-2xl sm:text-3xl font-bold ${
                              formatted.isFresh ? "text-[#a3ff12]" : "text-red-300"
                            }`}
                          >
                            {(scanResult.payload.top_prediction.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Full Probability Breakdown */}
                  {Array.isArray(scanResult.payload.predictions) && (
                    <div className="space-y-3">
                      <p className="text-xs uppercase tracking-wider text-zinc-400">
                        Class Confidence Breakdown
                      </p>
                      {scanResult.payload.predictions.map((item) => {
                        const pct = Math.max(0, Math.min(100, item.confidence * 100));
                        const formatted = formatClassLabel(item.label);
                        return (
                          <div key={item.label} className="space-y-1.5">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium text-zinc-200">
                                {formatted.displayName}{" "}
                                <span className="text-xs font-mono text-zinc-400">
                                  ({item.label})
                                </span>
                              </span>
                              <span className="font-mono text-zinc-300">
                                {pct.toFixed(2)}%
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.6 }}
                                className={`h-full rounded-full ${
                                  formatted.isFresh
                                    ? "bg-gradient-to-r from-emerald-400 to-[#a3ff12]"
                                    : "bg-gradient-to-r from-amber-400 to-red-400"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Tensor Metadata */}
                  {scanResult.payload.image_metadata && (
                    <MetadataBox metadata={scanResult.payload.image_metadata} />
                  )}
                </motion.div>
              ) : scanResult?.kind === "model_not_ready" ? (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-xs font-semibold text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      MODEL NOT TRAINED / NOT CONNECTED
                    </span>
                    <span className="text-xs font-mono text-zinc-400">
                      HTTP 503 · Placeholder
                    </span>
                  </div>

                  <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 space-y-2.5">
                    <h3 className="font-display text-xl font-bold text-white">
                      No Prediction Generated (Zero Fake Results)
                    </h3>
                    <p className="text-sm text-amber-100/90 leading-relaxed">
                      {scanResult.payload.message}
                    </p>
                  </div>

                  {/* Proof that image upload & preprocessing worked */}
                  {scanResult.payload.image_metadata && (
                    <MetadataBox
                      metadata={scanResult.payload.image_metadata}
                      title="Backend Preprocessing Verified"
                    />
                  )}

                  {/* Missing Model Artifacts Checklist */}
                  {Array.isArray(scanResult.payload.missing_artifacts) &&
                    scanResult.payload.missing_artifacts.length > 0 && (
                      <div className="rounded-2xl bg-black/45 border border-white/10 p-4 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                          <FolderGit2 className="w-4 h-4 text-[#a3ff12]" />
                          <span>Required Trained Artifacts Missing</span>
                        </div>
                        <ul className="space-y-1.5">
                          {scanResult.payload.missing_artifacts.map((artifact) => (
                            <li
                              key={artifact}
                              className="text-xs font-mono text-amber-300/95 bg-black/40 px-3 py-1.5 rounded-lg border border-white/5 break-all"
                            >
                              {artifact}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="my-auto py-8 space-y-6"
                >
                  <div>
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-zinc-300">
                      {isModelReady ? "READY FOR INFERENCE" : "PLACEHOLDER ML SERVICE"}
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-4">
                      {isModelReady
                        ? "Upload an image to inspect freshness"
                        : "Model is not trained yet"}
                    </h3>
                    <p className="text-sm text-zinc-400 mt-2.5 leading-relaxed">
                      {isModelReady
                        ? "Your TensorFlow CNN model is loaded. Select or drop a fruit photo and click Analyze Freshness to see real class probabilities."
                        : "You can still upload an image and click Analyze Freshness right now to verify the complete React → Backend → Image Preprocessing pipeline. No fake predictions will ever be displayed."}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-2">
                    <p className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                      Live Status From /api/model/status
                    </p>
                    <p className="text-sm text-zinc-200">
                      {modelStatus?.message ||
                        (backendReachable
                          ? "Checking model status..."
                          : "Cannot reach backend server yet.")}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function MetadataBox({ metadata, title = "Preprocessed Image Telemetry" }) {
  return (
    <div className="rounded-2xl bg-emerald-950/30 border border-emerald-400/20 p-4 space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
        <CheckCircle2 className="w-4 h-4 text-[#a3ff12]" />
        <span>{title}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-black/35 rounded-lg p-2.5">
          <span className="text-zinc-400 block">Original Size</span>
          <span className="font-mono text-white">
            {metadata.original_width} × {metadata.original_height} ({metadata.original_mode})
          </span>
        </div>
        <div className="bg-black/35 rounded-lg p-2.5">
          <span className="text-zinc-400 block">CNN Input Tensor</span>
          <span className="font-mono text-[#a3ff12]">
            [{metadata.preprocessed_shape?.join(", ")}]
          </span>
        </div>
      </div>
    </div>
  );
}
