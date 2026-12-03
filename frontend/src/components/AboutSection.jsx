import { motion } from "framer-motion";
import { Sprout, Eye, Sparkles } from "lucide-react";

const PILLARS = [
  {
    icon: Sprout,
    title: "Combat Post-Harvest Waste",
    text: "Roughly a third of fresh produce spoils across supply chains and kitchens. Automated visual triage helps spot early degradation before batches perish.",
  },
  {
    icon: Eye,
    title: "Transparent Computer Vision",
    text: "Built from the ground up to show real model state and tensor diagnostics instead of misleading mock scores when a neural network is not yet trained.",
  },
  {
    icon: Sparkles,
    title: "Beginner-Friendly Architecture",
    text: "Cleanly separated React frontend and Python backend make learning CNN training, preprocessing, and full-stack ML deployment intuitive.",
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="glass-card rounded-[2rem] p-8 sm:p-12 lg:p-14 relative overflow-hidden"
        >
          <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#a3ff12]/10 blur-[110px] pointer-events-none" />

          <div className="max-w-3xl space-y-4 mb-12">
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#a3ff12]">
              About FreshCheck AI
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
              Intelligent Produce Grading for{" "}
              <span className="text-emerald-300">Modern Food Systems</span>
            </h2>
            <p className="text-zinc-300/90 text-base sm:text-lg leading-relaxed">
              FreshCheck AI is a full-stack computer vision platform designed to make
              deep-learning fruit freshness classification approachable, verifiable, and
              production-structured from day one.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-black/40 border border-white/10 p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#a3ff12]/10 border border-[#a3ff12]/25 flex items-center justify-center text-[#a3ff12]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {pillar.text}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
