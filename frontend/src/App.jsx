import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import HowItWorksSection from "./components/HowItWorksSection";
import ScannerSection from "./components/ScannerSection";
import FruitExplorerSection from "./components/FruitExplorerSection";
import TechnologySection from "./components/TechnologySection";
import AboutSection from "./components/AboutSection";
import Footer from "./components/Footer";
import { fetchModelStatus } from "./services/apiClient";

export default function App() {
  const [modelStatus, setModelStatus] = useState(null);
  const [backendReachable, setBackendReachable] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const data = await fetchModelStatus();
        if (active) {
          setModelStatus(data);
          setBackendReachable(true);
        }
      } catch {
        if (active) {
          setModelStatus(null);
          setBackendReachable(false);
        }
      }
    }
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  // Revoke previous object URL when file changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (file) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
  };

  const handleSendFromExplorer = (file) => {
    handleSelectFile(file);
    const scannerEl = document.getElementById("scanner");
    if (scannerEl) {
      scannerEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleModelStatusUpdated = (updated, reachable) => {
    setModelStatus(updated);
    setBackendReachable(reachable);
  };

  return (
    <div className="min-h-screen bg-fresh-radial text-zinc-100">
      <Navbar modelStatus={modelStatus} backendReachable={backendReachable} />

      <main>
        <HeroSection
          modelStatus={modelStatus}
          backendReachable={backendReachable}
        />

        <HowItWorksSection />

        <ScannerSection
          selectedFile={selectedFile}
          previewUrl={previewUrl}
          onSelectFile={handleSelectFile}
          onClearFile={handleClearFile}
          modelStatus={modelStatus}
          backendReachable={backendReachable}
          onModelStatusUpdated={handleModelStatusUpdated}
        />

        <FruitExplorerSection onSendToScanner={handleSendFromExplorer} />

        <TechnologySection modelStatus={modelStatus} />

        <AboutSection />
      </main>

      <Footer />
    </div>
  );
}
