import { motion } from "framer-motion";
import { Cpu, Layers, Database, ShieldAlert, Terminal, CheckCircle2 } from "lucide-react";

export default function TechnologySection({ modelStatus }) {
  const inputShape = modelStatus?.input_size
    ? `[1, ${modelStatus.input_size.join(", ")}]`
    : "[1, 224, 224, 3]";

  const stackItems = [
    {
      icon: Layers,
      title: "Frontend Interface",
      detail: "React 18 + Vite + Tailwind CSS + Framer Motion",
      desc: "Responsive dark glassmorphism UI with smooth micro-interactions and real-time backend status polling.",
    },
    {
      icon: Terminal,
      title: "Backend API Gateway",
      detail: "Python Starlette + Uvicorn ASGI",
      desc: "Modular REST endpoints (/api/health, /api/model/status, /api/model/reload, /api/predict) with CORS enabled.",
    },
    {
      icon: Database,
      title: "Image Preprocessor",
      detail: `Pillow + NumPy · Tensor ${inputShape}`,
      desc: "Validates file types/size, converts uploads to RGB, resizes to 224×224, and normalizes pixel values to [0.0, 1.0].",
    },
    {
      icon: Cpu,
      title: "TensorFlow CNN Slot",
      detail: modelStatus?.model_loaded
        ? "TensorFlowCNNService Active"
        : "PlaceholderMLService Active",
      desc: "Cleanly decoupled via BaseMLService. Drop cnn_model.keras + class_names.json into models/ to activate live inference.",
    },
  ];

  return (
    <section id="technology" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left Narrative + Live Model Spec Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-5 space-y-6"
          >
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#a3ff12]">
              Technology & Model Specs
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
              Modular by Design.{" "}
              <span className="text-emerald-300">Ready for TensorFlow.</span>
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              FreshCheck AI separates UI presentation, HTTP routing, image tensor
              preparation, and model execution so beginners can inspect every layer.
              The CNN trains on 10,901 images (80/20 split) and evaluates on 2,698 held-out
              test images across 6 classes (fresh &amp; rotten apples, bananas, oranges).
            </p>

            {/* Live Integration Readiness Card */}
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Live Backend Contract
                </span>
                {modelStatus?.model_loaded ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a3ff12]">
                    <CheckCircle2 className="w-4 h-4" />
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <ShieldAlert className="w-4 h-4" />
                    Awaiting Model
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="bg-black/45 rounded-xl p-3 border border-white/5">
                  <span className="text-zinc-500 block mb-1">Expected Model Path</span>
                  <span className="text-emerald-300 break-all">
                    {modelStatus?.expected_model_path || "models/cnn_model.keras"}
                  </span>
                </div>
                <div className="bg-black/45 rounded-xl p-3 border border-white/5">
                  <span className="text-zinc-500 block mb-1">Expected Labels Path</span>
                  <span className="text-emerald-300 break-all">
                    {modelStatus?.expected_labels_path || "models/class_names.json"}
                  </span>
                </div>
                <div className="bg-black/45 rounded-xl p-3 border border-white/5 flex justify-between">
                  <span className="text-zinc-500">Expected Tensor Shape</span>
                  <span className="text-[#a3ff12]">{inputShape}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right 2x2 Stack Cards */}
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {stackItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="glass-card rounded-3xl p-6 space-y-3 hover:border-[#a3ff12]/35 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-center text-[#a3ff12]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs font-mono text-[#a3ff12]/90">{item.detail}</p>
                  <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
