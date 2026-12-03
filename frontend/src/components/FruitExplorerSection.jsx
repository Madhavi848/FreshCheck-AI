import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Thermometer,
  Clock,
  Eye,
  X,
  ScanLine,
  Database,
  Lock,
} from "lucide-react";
import { SUPPORTED_FRUITS, COMING_SOON_FRUITS } from "../data/fruits";

export default function FruitExplorerSection({ onSendToScanner }) {
  const [selectedFruit, setSelectedFruit] = useState(null);

  const handleLoadIntoScanner = async (fruit) => {
    try {
      const response = await fetch(fruit.image);
      const blob = await response.blob();
      const file = new File([blob], `${fruit.id}.png`, {
        type: blob.type || "image/png",
      });
      setSelectedFruit(null);
      onSendToScanner(file);
    } catch {
      setSelectedFruit(null);
    }
  };

  return (
    <section id="explorer" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#a3ff12]">
              Trained Produce Scope · 6 Classes
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-2">
              Supported <span className="text-emerald-300">Fruit Explorer</span>
            </h2>
            <p className="text-zinc-400 mt-3 max-w-2xl">
              The current CNN model is trained specifically on{" "}
              <strong className="text-zinc-200">Apples, Bananas, and Oranges</strong>{" "}
              across <strong className="text-zinc-200">Fresh</strong> and{" "}
              <strong className="text-zinc-200">Rotten</strong> categories (6 classes total).
              Click any supported fruit to inspect dataset coverage or load it into the scanner.
            </p>
          </div>

          <div className="glass-card-subtle rounded-2xl px-4 py-2.5 text-xs font-mono text-emerald-300 shrink-0">
            10,901 Train · 2,698 Test Images
          </div>
        </div>

        {/* Supported 3-Fruit Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SUPPORTED_FRUITS.map((fruit, idx) => (
            <motion.article
              key={fruit.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              whileHover={{ y: -8 }}
              onClick={() => setSelectedFruit(fruit)}
              className="group cursor-pointer glass-card rounded-3xl overflow-hidden flex flex-col justify-between hover:border-[#a3ff12]/45 transition-all"
            >
              <div className="relative aspect-[16/11] overflow-hidden bg-black/50">
                <img
                  src={fruit.image}
                  alt={fruit.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070d09] via-transparent to-black/25" />
                <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-[#a3ff12]/30 text-[11px] font-medium text-[#a3ff12]">
                  {fruit.category}
                </span>
                <div className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-black/65 backdrop-blur-md border border-white/10 flex items-center justify-center text-zinc-300 group-hover:bg-[#a3ff12] group-hover:text-black transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>

              <div className="p-6 space-y-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white group-hover:text-[#a3ff12] transition-colors">
                    {fruit.name}
                  </h3>
                  <p className="text-xs italic text-zinc-400">{fruit.scientificName}</p>
                </div>

                <p className="text-sm text-zinc-300/90 leading-relaxed">
                  {fruit.tagline}
                </p>

                {/* Exact Backend Class Labels */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-lime-400/10 border border-lime-400/25 text-[#a3ff12]">
                    {fruit.freshClass}
                  </span>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-400/25 text-red-300">
                    {fruit.rottenClass}
                  </span>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Thermometer className="w-3.5 h-3.5 text-[#a3ff12]" />
                    {fruit.optimalTemp}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    {fruit.freshWindow}
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Coming Soon (Explicitly Marked Unsupported Fruits) */}
        <div className="mt-14 pt-10 border-t border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-zinc-400">
                Future Roadmap · Not in Training Dataset
              </span>
              <h3 className="font-display text-xl font-semibold text-zinc-200 mt-1">
                Coming Soon Fruits (Unsupported by Current Model)
              </h3>
            </div>
            <span className="text-xs text-zinc-500">
              Model cannot classify these categories yet
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {COMING_SOON_FRUITS.map((item) => (
              <div
                key={item.id}
                className="glass-card-subtle rounded-2xl p-4 flex items-center gap-4 opacity-75"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-black/50 shrink-0 relative">
                  <img
                    src={item.image}
                    alt={`${item.name} coming soon`}
                    className="w-full h-full object-cover grayscale contrast-75"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-display font-semibold text-zinc-200 truncate">
                      {item.name}
                    </h4>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-zinc-800 border border-white/10 text-zinc-300 shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-snug">{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Detail Inspector for Supported Fruits */}
      <AnimatePresence>
        {selectedFruit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedFruit(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card rounded-3xl max-w-2xl w-full overflow-hidden border border-lime-400/25"
            >
              <div className="relative aspect-[16/9] bg-black">
                <img
                  src={selectedFruit.image}
                  alt={selectedFruit.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08100b] via-transparent to-black/30" />
                <button
                  type="button"
                  onClick={() => setSelectedFruit(null)}
                  aria-label="Close modal"
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 border border-white/15 flex items-center justify-center text-white hover:bg-[#a3ff12] hover:text-black transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-6 right-6">
                  <span className="text-xs font-mono uppercase tracking-widest text-[#a3ff12]">
                    {selectedFruit.freshClass} / {selectedFruit.rottenClass}
                  </span>
                  <h3 className="font-display text-3xl font-bold text-white mt-1">
                    {selectedFruit.name}
                  </h3>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                  {selectedFruit.description}
                </p>

                <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="rounded-xl bg-black/45 border border-white/10 p-3">
                    <span className="text-zinc-400 flex items-center gap-1.5 mb-1">
                      <Database className="w-3.5 h-3.5 text-[#a3ff12]" />
                      Training Samples
                    </span>
                    <span className="text-zinc-100">{selectedFruit.trainStats}</span>
                  </div>
                  <div className="rounded-xl bg-black/45 border border-white/10 p-3">
                    <span className="text-zinc-400 flex items-center gap-1.5 mb-1">
                      <Database className="w-3.5 h-3.5 text-emerald-400" />
                      Independent Test Samples
                    </span>
                    <span className="text-zinc-100">{selectedFruit.testStats}</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-black/45 border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a3ff12]">
                    <Eye className="w-4 h-4" />
                    <span>What the CNN Inspects Visually</span>
                  </div>
                  <ul className="space-y-1.5 text-sm text-zinc-300">
                    {selectedFruit.cnnFocusMarkers.map((marker) => (
                      <li key={marker} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#a3ff12] mt-2 shrink-0" />
                        <span>{marker}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="text-xs text-zinc-400 font-mono">
                    Storage: {selectedFruit.optimalTemp} · {selectedFruit.freshWindow}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadIntoScanner(selectedFruit)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#a3ff12] text-black font-bold text-sm hover:bg-[#b5ff3b] transition-all neon-glow cursor-pointer"
                  >
                    <ScanLine className="w-4 h-4" />
                    <span>Load into AI Scanner</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
