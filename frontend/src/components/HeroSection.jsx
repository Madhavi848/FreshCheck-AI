import { motion } from "framer-motion";
import { ArrowRight, Sparkles, ShieldCheck, Layers, Cpu } from "lucide-react";

export default function HeroSection({ modelStatus, backendReachable }) {
  const isReady = Boolean(modelStatus?.model_loaded);
  const inputShapeText = modelStatus?.input_size
    ? `${modelStatus.input_size[0]}×${modelStatus.input_size[1]}×${modelStatus.input_size[2]}`
    : "224×224×3";

  return (
    <section
      id="home"
      className="relative min-h-[92vh] flex items-center pt-24 pb-16 overflow-hidden"
    >
      {/* Background Hero Imagery + Netflix-style Vignette */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/hero-fruits.png"
          alt="Studio photography of glistening fresh fruits on dark obsidian background"
          className="w-full h-full object-cover object-center opacity-55 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040705] via-[#06110a]/88 to-[#050806]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050806] via-transparent to-[#050806]/80" />
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#a3ff12]/10 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-card-subtle border border-lime-400/25 text-xs sm:text-sm text-lime-200">
              <Sparkles className="w-4 h-4 text-[#a3ff12]" />
              <span>Deep Learning Produce Quality Inspection</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.04]">
              See Freshness{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#a3ff12] via-emerald-300 to-lime-200 neon-text-glow">
                Before One Bite.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-300/90 max-w-2xl leading-relaxed">
              FreshCheck AI pairs a TensorFlow Convolutional Neural Network with
              real-time image preprocessing to classify <strong className="text-white">Apples, Bananas, and Oranges</strong>{" "}
              into Fresh or Rotten states across 6 trained classes.
            </p>

            {/* Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#scanner"
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#a3ff12] text-black font-bold text-base hover:bg-[#b5ff3b] transition-all neon-glow active:scale-[0.98]"
              >
                <span>Launch AI Scanner</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>

              <a
                href="#explorer"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl glass-card-subtle text-zinc-100 font-semibold text-base hover:border-lime-400/40 hover:bg-emerald-950/50 transition-all"
              >
                <span>Explore Fruit Profiles</span>
              </a>
            </div>

            {/* Honest Live Telemetry Strip */}
            <div className="pt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl">
              <div className="glass-card-subtle rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                  <Cpu className="w-3.5 h-3.5 text-[#a3ff12]" />
                  <span>ML Engine</span>
                </div>
                <p className="font-display font-semibold text-sm text-white">
                  {!backendReachable
                    ? "Backend Offline"
                    : isReady
                      ? "TensorFlow CNN"
                      : "Placeholder Active"}
                </p>
              </div>

              <div className="glass-card-subtle rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                  <Layers className="w-3.5 h-3.5 text-[#a3ff12]" />
                  <span>Input Tensor</span>
                </div>
                <p className="font-mono font-semibold text-sm text-white">
                  {inputShapeText} RGB
                </p>
              </div>

              <div className="glass-card-subtle rounded-2xl p-3.5 col-span-2 sm:col-span-1">
                <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#a3ff12]" />
                  <span>Inference Policy</span>
                </div>
                <p className="font-display font-semibold text-sm text-white">
                  Zero Fake Scores
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Floating Glass Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="lg:col-span-5 hidden lg:block"
          >
            <div className="glass-card rounded-3xl p-6 relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono uppercase tracking-widest text-emerald-300/80">
                  Live Pipeline Preview
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    isReady
                      ? "bg-lime-400/15 text-[#a3ff12] border border-lime-400/30"
                      : "bg-amber-400/15 text-amber-300 border border-amber-400/30"
                  }`}
                >
                  {isReady ? "MODEL CONNECTED" : "AWAITING TRAINING"}
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] border border-white/10 bg-black/40">
                <img
                  src="/images/apple.png"
                  alt="Sample Honeycrisp apple produce scan preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-4 h-[2px] bg-gradient-to-r from-transparent via-[#a3ff12] to-transparent shadow-[0_0_15px_#a3ff12] animate-scan-beam" />
                <div className="absolute bottom-3 left-3 right-3 glass-card-subtle rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-zinc-400 uppercase tracking-wider">
                      Backend Service
                    </p>
                    <p className="text-xs font-mono text-zinc-100">
                      {modelStatus?.service_name || "PlaceholderMLService"}
                    </p>
                  </div>
                  <a
                    href="#scanner"
                    className="px-3 py-1.5 rounded-lg bg-[#a3ff12]/15 text-[#a3ff12] border border-[#a3ff12]/30 text-xs font-semibold hover:bg-[#a3ff12] hover:text-black transition-colors"
                  >
                    Try Upload
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
