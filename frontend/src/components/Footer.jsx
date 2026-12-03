import { Leaf } from "lucide-react";
import { BACKEND_TARGET_URL } from "../config/api";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#030604] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#a3ff12] flex items-center justify-center text-black">
              <Leaf className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="font-display font-bold text-lg text-white">
              FreshCheck<span className="text-[#a3ff12]"> AI</span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 max-w-md">
            Modular CNN Fruit Freshness Classification Platform. Built with React,
            Vite, Tailwind CSS, Framer Motion, and Python Starlette.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs sm:text-sm text-zinc-400">
          <a href="#home" className="hover:text-[#a3ff12] transition-colors">
            Home
          </a>
          <a href="#how-it-works" className="hover:text-[#a3ff12] transition-colors">
            How It Works
          </a>
          <a href="#scanner" className="hover:text-[#a3ff12] transition-colors">
            AI Scanner
          </a>
          <a href="#explorer" className="hover:text-[#a3ff12] transition-colors">
            Fruit Explorer
          </a>
          <a href="#technology" className="hover:text-[#a3ff12] transition-colors">
            Technology
          </a>
        </div>

        <div className="text-xs font-mono text-zinc-500">
          API Target: <span className="text-emerald-300">{BACKEND_TARGET_URL}</span>
        </div>
      </div>
    </footer>
  );
}
