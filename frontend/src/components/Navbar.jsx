import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Leaf, ScanLine, Menu, X, Cpu, AlertTriangle, CheckCircle2 } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "AI Scanner", href: "#scanner" },
  { label: "Fruit Explorer", href: "#explorer" },
  { label: "Technology", href: "#technology" },
  { label: "About", href: "#about" },
];

export default function Navbar({ modelStatus, backendReachable }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isReady = Boolean(modelStatus?.model_loaded);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#050806]/85 backdrop-blur-xl border-b border-lime-400/15 shadow-lg shadow-black/50"
          : "bg-gradient-to-b from-black/80 via-black/40 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <a href="#home" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#a3ff12] to-emerald-500 flex items-center justify-center text-black shadow-md shadow-lime-400/25 group-hover:scale-105 transition-transform">
            <Leaf className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-lg sm:text-xl tracking-tight text-white">
              FreshCheck<span className="text-[#a3ff12]"> AI</span>
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-emerald-300/70">
              Neural Produce Vision
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-300">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#a3ff12] transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#a3ff12] hover:after:w-full after:transition-all"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Live Model Status Pill */}
          <a
            href="#scanner"
            title={modelStatus?.message || "Checking backend ML service"}
            className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              !backendReachable
                ? "bg-red-500/10 border-red-400/30 text-red-300"
                : isReady
                  ? "bg-lime-400/10 border-lime-400/35 text-[#a3ff12]"
                  : "bg-amber-400/10 border-amber-400/30 text-amber-300"
            }`}
          >
            {!backendReachable ? (
              <>
                <Cpu className="w-3.5 h-3.5" />
                <span>Backend Offline</span>
              </>
            ) : isReady ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>CNN Ready</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Model Not Trained</span>
              </>
            )}
          </a>

          <a
            href="#scanner"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#a3ff12] text-black font-semibold text-sm hover:bg-[#b7ff42] transition-all neon-glow active:scale-95"
          >
            <ScanLine className="w-4 h-4" />
            <span className="hidden xs:inline">Scan Fruit</span>
            <span className="xs:hidden">Scan</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl border border-white/10 bg-white/5 text-zinc-200 hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-[#070d09]/95 backdrop-blur-xl border-b border-lime-400/15 overflow-hidden"
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-lime-400/10 hover:text-[#a3ff12] transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
