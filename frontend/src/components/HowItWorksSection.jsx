import { motion } from "framer-motion";
import { UploadCloud, SlidersHorizontal, Cpu, BarChart3 } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Upload Produce Image",
    description:
      "Drag and drop a fruit photo (JPG, PNG, WEBP, or BMP) into the AI Scanner. Client-side preview renders instantly.",
    icon: UploadCloud,
    badge: "React + Dropzone",
  },
  {
    step: "02",
    title: "Tensor Preprocessing",
    description:
      "Your Starlette backend validates the file, converts it to RGB, resizes it to 224×224, and normalizes pixel values to [0, 1].",
    icon: SlidersHorizontal,
    badge: "Pillow + NumPy",
  },
  {
    step: "03",
    title: "CNN Feature Extraction",
    description:
      "Once your TensorFlow CNN model is trained and placed in models/, convolutional kernels inspect color, bruising, and texture.",
    icon: Cpu,
    badge: "TensorFlow / Keras",
  },
  {
    step: "04",
    title: "Honest Classification Output",
    description:
      "Returns ranked class probabilities when connected — or an explicit 'Model Not Trained' status without fabricating results.",
    icon: BarChart3,
    badge: "Zero Fake Data",
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl mb-14"
        >
          <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#a3ff12]">
            Workflow Architecture
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-3">
            From Raw Photo to{" "}
            <span className="text-emerald-300">Neural Verdict</span>
          </h2>
          <p className="text-zinc-400 mt-4 text-base sm:text-lg">
            Every stage is modular so you can test image ingestion today and drop in
            your trained TensorFlow model tomorrow with zero frontend rewrites.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                whileHover={{ y: -6 }}
                className="glass-card rounded-3xl p-6 flex flex-col justify-between group hover:border-[#a3ff12]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-[#a3ff12]/10 border border-[#a3ff12]/25 flex items-center justify-center text-[#a3ff12] group-hover:bg-[#a3ff12] group-hover:text-black transition-colors">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-display text-3xl font-bold text-white/15 group-hover:text-[#a3ff12]/35 transition-colors">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-white mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <span className="inline-block text-[11px] font-mono text-emerald-300/90 bg-emerald-500/10 border border-emerald-400/20 px-2.5 py-1 rounded-full">
                    {item.badge}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
