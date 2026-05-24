"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useProgress } from "@react-three/drei";
import Scene3D, { scroll } from "@/components/Scene3D";
import { audio } from "@/utils/audio";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// Technical types for the F1 Dashboard
type RenderMode = "metallic" | "hologram" | "thermal";
type CameraAngle = "scroll" | "cockpit" | "wheel" | "rear" | "helicopter";
type CircuitId = "monaco" | "spa" | "austria";

interface CircuitConfig {
  name: string;
  location: string;
  coords: string;
  length: string;
  svgPath: string;
  corners: { range: [number, number]; name: string; sector: 1 | 2 | 3 }[];
}

const CIRCUITS: Record<CircuitId, CircuitConfig> = {
  monaco: {
    name: "MONACO GP",
    location: "Monte Carlo, Monaco",
    coords: "43.7384° N, 7.4246° E",
    length: "3.337 km",
    svgPath: "M 40 80 C 15 75, 10 55, 15 35 C 20 15, 55 10, 75 20 C 95 30, 90 50, 75 55 C 60 60, 55 68, 65 75 C 75 82, 105 75, 120 60 C 135 45, 125 25, 105 25 C 95 25, 90 30, 90 35 C 90 42, 110 50, 105 70 C 100 90, 70 95, 55 90 C 45 85, 42 82, 40 80 Z",
    corners: [
      { range: [0, 0.12], name: "Reta Principal / Partida", sector: 1 },
      { range: [0.12, 0.22], name: "Curva 1 - Sainte Devote", sector: 1 },
      { range: [0.22, 0.34], name: "Subida da Beau Rivage", sector: 1 },
      { range: [0.34, 0.42], name: "Curva 3 - Massenet (Apoio Lateral)", sector: 1 },
      { range: [0.42, 0.48], name: "Curva 4 - Casino Square", sector: 1 },
      { range: [0.48, 0.53], name: "Mirabeau Haute (Descida Inclinada)", sector: 2 },
      { range: [0.53, 0.58], name: "Grand Hotel Hairpin (Curva mais Lenta da F1)", sector: 2 },
      { range: [0.58, 0.64], name: "Portier & Entrada do Túnel", sector: 2 },
      { range: [0.64, 0.74], name: "Túnel (Aceleração Cega 305km/h)", sector: 2 },
      { range: [0.74, 0.81], name: "Nouvelle Chicane (Frenagem Brutal)", sector: 3 },
      { range: [0.81, 0.88], name: "Curva Tabac & Entrada da Piscina", sector: 3 },
      { range: [0.88, 0.94], name: "Chicana Louis Chiron (Piscina)", sector: 3 },
      { range: [0.94, 1.0], name: "La Rascasse & Anthony Noghes", sector: 3 },
    ]
  },
  spa: {
    name: "SPA-FRANCORCHAMPS",
    location: "Stavelot, Bélgica",
    coords: "50.4372° N, 5.9714° E",
    length: "7.004 km",
    svgPath: "M 20 60 C 20 25, 45 10, 75 22 C 90 28, 95 15, 110 22 C 125 29, 130 42, 115 62 C 100 82, 120 88, 105 108 C 90 128, 55 120, 42 100 C 30 80, 20 85, 20 60 Z",
    corners: [
      { range: [0, 0.10], name: "Reta Oposta / Grid de Largada", sector: 1 },
      { range: [0.10, 0.18], name: "Curva 1 - La Source (Grampo Fechado)", sector: 1 },
      { range: [0.18, 0.32], name: "Eau Rouge & Raidillon (Subida Vertical 5G)", sector: 1 },
      { range: [0.32, 0.46], name: "Reta de Kemmel (Vácuo Aerodinâmico)", sector: 1 },
      { range: [0.46, 0.54], name: "Chicana Chic de Les Combes", sector: 2 },
      { range: [0.54, 0.60], name: "Curva 8 - Malmedy", sector: 2 },
      { range: [0.60, 0.66], name: "Curva 9 - Bruxelles (Descida em Apoio)", sector: 2 },
      { range: [0.66, 0.76], name: "Pouhon (Curva Dupla Rápida de Pé Embaixo)", sector: 2 },
      { range: [0.76, 0.84], name: "Fagnes & Curve Campus", sector: 3 },
      { range: [0.84, 0.92], name: "Reta Blanchimont (315km/h)", sector: 3 },
      { range: [0.92, 1.0], name: "Chicana Bus Stop (Frenagem Definitiva)", sector: 3 },
    ]
  },
  austria: {
    name: "RED BULL RING",
    location: "Spielberg, Áustria",
    coords: "47.2197° N, 14.7647° E",
    length: "4.318 km",
    svgPath: "M 20 90 C 15 55, 30 20, 50 15 C 70 10, 90 28, 105 40 C 120 52, 125 78, 110 90 C 95 102, 70 95, 50 100 C 32 105, 25 105, 20 90 Z",
    corners: [
      { range: [0, 0.14], name: "Reta de Largada / Red Bull Straight", sector: 1 },
      { range: [0.14, 0.28], name: "Curva 1 - Niki Lauda (Subida Cega)", sector: 1 },
      { range: [0.28, 0.48], name: "Subida da Remus (Frenagem Crítica)", sector: 2 },
      { range: [0.48, 0.65], name: "Curva 3 - Schlossgold (Tangência Lenta)", sector: 2 },
      { range: [0.65, 0.72], name: "Curvas Rápidas 4 & 5 (Friction Zone)", sector: 2 },
      { range: [0.72, 0.82], name: "Curvas Internas 6, 7 & 8", sector: 3 },
      { range: [0.82, 0.90], name: "Curva 9 - Jochen Rindt (Apoio Lateral)", sector: 3 },
      { range: [0.90, 1.0], name: "Curva 10 - Red Bull Mobile (Entrada de Reta)", sector: 3 },
    ]
  }
};

/* ================================================================== */
/*  Loading Screen — High-fidelity telemetric loader                    */
/* ================================================================== */
function LoadingScreen() {
  const { active, progress } = useProgress();
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (!active && progress === 100) {
      const t = setTimeout(() => setShow(false), 900);
      return () => clearTimeout(t);
    }
  }, [active, progress]);

  if (!show) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040a18] transition-opacity duration-700 ${
        !active && progress === 100 ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="absolute inset-0 bg-dot-grid opacity-10 pointer-events-none" />
      <div className="absolute inset-0 visor-scanlines opacity-20 pointer-events-none" />

      <div className="w-full max-w-lg px-8 text-center relative z-10">
        <div className="mb-6 relative inline-block p-1">
          <div className="bracket-top-left text-rb-red" />
          <div className="bracket-top-right text-rb-red" />
          <p className="font-syncopate text-[9px] tracking-[0.55em] text-rb-red uppercase px-6 py-2">
            CONECTANDO TELEMETRIA 3D
          </p>
        </div>
        
        <h2 className="font-syncopate text-xl md:text-2xl font-black uppercase text-white mb-2 tracking-[0.3em]">
          ORACLE RED BULL RACING
        </h2>
        <p className="text-[9px] text-white/40 tracking-[0.25em] mb-12 uppercase font-mono">
          MONOPOSTO RB20 // RENDERIZADOR MINIMALISTA
        </p>
        
        <div className="w-full h-[2px] bg-white/5 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-gradient-to-r from-rb-red via-rb-yellow to-white transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex justify-between items-center text-[9px] text-rb-silver/30 font-mono tracking-widest uppercase">
          <span>SYS_BOOT_COMPATIBLE_R19</span>
          <span className="text-white font-bold">{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Main Home Page — Master Telemetry Dashboard                       */
/* ================================================================== */
export default function Home() {
  // WebGL Control States
  const [renderMode, setRenderMode] = useState<RenderMode>("metallic");
  const [cameraAngle, setCameraAngle] = useState<CameraAngle>("scroll");
  const [windTunnelActive, setWindTunnelActive] = useState(false); // subtle defaults
  const [laserScannerActive, setLaserScannerActive] = useState(false);
  const [windSpeed, setWindSpeed] = useState(1.0);
  const [sparksDensity, setSparksDensity] = useState(1.0);
  const [drsOpen, setDrsOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(true);

  // COLLAPSABLE MASTER DASHBOARD OVERLAY DRAWER
  // Set to FALSE by default so the interface is incredibly clean, cinematic and readable!
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);

  // Circuits track state
  const [activeCircuitId, setActiveCircuitId] = useState<CircuitId>("monaco");
  const activeCircuit = CIRCUITS[activeCircuitId];
  
  // HUD Telemetry Values
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [currentGear, setCurrentGear] = useState("N");
  const [currentGForce, setCurrentGForce] = useState(1.0);
  const [currentBpm, setCurrentBpm] = useState(115);
  const [throttlePress, setThrottlePress] = useState(0);
  const [brakePress, setBrakePress] = useState(0);
  const [ersCharge, setErsCharge] = useState(98);
  const [tireFLTemp, setTireFLTemp] = useState(90);
  const [tireFRTemp, setTireFRTemp] = useState(91);
  const [tireRLTemp, setTireRLTemp] = useState(88);
  const [tireRRTemp, setTireRRTemp] = useState(89);

  // Active track layout corner tracking
  const [activeCornerName, setActiveCornerName] = useState("Reta Principal");
  const [activeSector, setActiveSector] = useState<1 | 2 | 3>(1);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);

  // Race Engineer Radio Feed Messages
  const [radioLogs, setRadioLogs] = useState<{ time: string; msg: string; isGP: boolean }[]>([
    { time: "14:02:11", msg: "GP // Max, rádio ok. Concentração total no traçado do circuito.", isGP: true }
  ]);
  const radioContainerRef = useRef<HTMLDivElement>(null);

  // Dynamic SVG trail length calculation
  const [svgPathLength, setSvgPathLength] = useState(0);
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (pathRef.current) {
      setSvgPathLength(pathRef.current.getTotalLength());
    }
  }, [activeCircuitId]);

  // Audio Engine Volume Syncing
  const toggleMute = () => {
    const nextMuted = !audioMuted;
    setAudioMuted(nextMuted);
    audio.setMute(nextMuted);
    audio.playRadioBeep(true);
  };

  // Sound triggers on UI hover
  const playHoverSound = () => {
    if (!audioMuted) audio.playClick();
  };

  const playButtonPress = () => {
    if (!audioMuted) audio.playBeep(980, 0.05);
  };

  const toggleConsole = () => {
    playButtonPress();
    setIsConsoleOpen(!isConsoleOpen);
  };

  // Scroll logic syncing dashboard data re-lerping
  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#scroll-container",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const progress = self.progress;

          // 1. Dynamic speeds (up to 344km/h)
          const speedVal = Math.round(progress * 344);
          setCurrentSpeed(speedVal);

          // 2. ERS Charge
          const ers = Math.max(12, Math.round(100 - (progress * 85) + (Math.sin(progress * Math.PI * 4) * 8)));
          setErsCharge(ers);

          // 3. DRS auto warning flap lights
          const hasDrs = progress > 0.32 && progress < 0.46;
          setDrsOpen(hasDrs);

          // 4. Throttle vs Brake pedal simulation
          const isAccelerating = progress > 0.08 && progress < 0.45 || progress > 0.6 && progress < 0.85;
          const pedalVal = Math.min(100, Math.round(Math.abs(Math.sin(progress * Math.PI * 6.5)) * 100));
          if (isAccelerating) {
            setThrottlePress(pedalVal);
            setBrakePress(Math.max(0, Math.round(100 - pedalVal - 40)));
          } else {
            setBrakePress(pedalVal);
            setThrottlePress(Math.max(0, Math.round(100 - pedalVal - 30)));
          }

          // 5. Gear Shifts
          let gear = "N";
          if (progress > 0.02) {
            const gearNum = Math.min(8, Math.floor((progress - 0.02) * 8.8) + 1);
            gear = String(gearNum);
          }
          setCurrentGear(gear);

          // 6. G-force dynamic wave
          let g = 1.0;
          if (progress > 0.1 && progress < 0.45) {
            g = parseFloat((1.0 + (progress / 0.35) * 4.6).toFixed(1));
          } else {
            g = parseFloat((5.4 - ((progress - 0.45) / 0.55) * 3.8 + (Math.sin(progress * 40) * 0.3)).toFixed(1));
          }
          setCurrentGForce(Math.max(1.0, g));

          // 7. Max Verstappen Heart Rate
          const bpm = Math.round(115 + (progress * 38) + (Math.abs(Math.sin(progress * Math.PI)) * 8));
          setCurrentBpm(bpm);

          // 8. Tire Friction thermal calculations
          const tempFL = Math.round(88 + (progress * 36) + (Math.sin(progress * 12) * 6));
          const tempFR = Math.round(89 + (progress * 35) + (Math.cos(progress * 10) * 5));
          const tempRL = Math.round(86 + (progress * 32) + (Math.sin(progress * 8) * 4));
          const tempRR = Math.round(87 + (progress * 34) + (Math.cos(progress * 8) * 4));
          setTireFLTemp(tempFL);
          setTireFRTemp(tempFR);
          setTireRLTemp(tempRL);
          setTireRRTemp(tempRR);

          // 9. Active corner tracking from SVG arrays
          const matchingCorner = activeCircuit.corners.find(
            (c) => progress >= c.range[0] && progress <= c.range[1]
          );
          if (matchingCorner) {
            setActiveCornerName(matchingCorner.name);
            setActiveSector(matchingCorner.sector);
          }

          // Trigger RPM warning alert sound when hitting rev limiter shifts
          if (pedalVal > 94 && Math.random() < 0.08) {
            audio.playRevAlert();
          }
        }
      });

      // Track logs updating synchronizer
      const sections = ["section-intro", "section-team", "section-aero", "section-power", "section-cornering", "section-tires", "section-pitstop", "section-championship", "section-cta"];
      
      sections.forEach((secId, index) => {
        ScrollTrigger.create({
          trigger: secId === "section-intro" ? "#scroll-container" : `#${secId}`,
          start: secId === "section-intro" ? "top top" : "top 50%",
          end: secId === "section-intro" ? "10% top" : "bottom 50%",
          onToggle: (self) => {
            if (self.isActive) {
              setActiveSectionIdx(index);
              
              // Dynamic GP messages dispatch
              const timeStr = new Date().toTimeString().split(" ")[0];
              let newMsg = "";
              
              if (index === 1) {
                newMsg = "GP // Modo ataque ativado, Max. Downforce está estável. Mantenha essa linha.";
              } else if (index === 2) {
                newMsg = "GP // Ventos de cauda altos no setor 2. O chassi está reagindo perfeitamente, empurre!";
              } else if (index === 3) {
                newMsg = "GP // Carga da bateria de ERS em 100%. Pressione o botão de ultrapassagem na reta.";
              } else if (index === 4) {
                newMsg = "GP // Excelente tangência. Força G lateral em 5.2G. Pneus estão respondendo bem.";
              } else if (index === 5) {
                newMsg = "GP // Monitore as temperaturas dos pneus, Max. Resfrie se necessário.";
              } else if (index === 6) {
                newMsg = "GP // Box nesta volta, Max. Box, box, box. Confirme.";
              } else if (index === 7) {
                newMsg = "MAX // Confirmado GP. Entrando no pitlane agora.";
              } else if (index === 8) {
                newMsg = "GP // Volta de campeão, Max. Setor roxo geral. Mantenha o foco!";
              }

              if (newMsg) {
                setRadioLogs((prev) => {
                  const exists = prev.some((log) => log.msg === newMsg);
                  if (exists) return prev;
                  return [...prev, { time: timeStr, msg: newMsg, isGP: newMsg.startsWith("GP") }];
                });
                audio.playRadioBeep(newMsg.startsWith("GP"));
              }
            }
          }
        });
      });
    });

    return () => ctx.revert();
  }, [activeCircuitId, audioMuted]);

  // Scroll radio panel container auto down on update
  useEffect(() => {
    if (radioContainerRef.current) {
      radioContainerRef.current.scrollTop = radioContainerRef.current.scrollHeight;
    }
  }, [radioLogs]);

  const activeLEDs = Math.round((throttlePress / 100) * 15);

  return (
    <>
      {/* Telemetric preloader */}
      <LoadingScreen />

      {/* ================================================================== */
      /*  TOP HEADER — Elegant, clean, premium minimal navigation             */
      /* ================================================================== */}
      <header className="fixed top-0 inset-x-0 h-16 z-30 px-6 md:px-12 flex justify-between items-center select-none font-mono text-[9px] pointer-events-auto">
        <div className="flex items-center gap-6">
          <span className="font-syncopate font-black text-white tracking-[0.3em] uppercase">
            ORACLE RED BULL RACING
          </span>
          <span className="hidden md:inline text-white/20 tracking-[0.1em]">|</span>
          <span className="hidden md:inline text-white/40 tracking-[0.2em] uppercase">
            MONOPOSTO RB20 // ED-01
          </span>
        </div>

        <div className="flex items-center gap-4.5">
          {/* Subtle audio mute indicator */}
          <button
            onClick={toggleMute}
            className="text-white/40 hover:text-white transition-colors duration-200 cursor-pointer flex items-center gap-1.5 px-3 py-1.5 border border-white/5 bg-black/10 rounded-sm"
          >
            <span>{audioMuted ? "MUTED 🔇" : "AUDIO ON 🔊"}</span>
          </button>

          {/* Core toggle to show telemetry drawer */}
          <button
            onClick={toggleConsole}
            className={`px-4.5 py-1.5 border rounded-sm font-black tracking-widest uppercase transition-all duration-300 cursor-pointer ${
              isConsoleOpen
                ? "border-rb-red text-rb-red bg-rb-red/5 hover:bg-rb-red/10"
                : "border-white/10 text-white/70 hover:border-white/30 bg-white/[0.02]"
            }`}
          >
            {isConsoleOpen ? "FECHAR CONSOLE ✕" : "CONECTAR TELEMETRIA ◛"}
          </button>
        </div>
      </header>

      {/* ================================================================== */
      /*  MINIMAL HUD INDIVIDUAL WATERMARKS (Visible by default, very clean) */
      /* ================================================================== */}
      <div className="fixed bottom-6 left-8 z-20 pointer-events-none select-none font-mono text-[8px] text-white/25 flex flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-rb-red animate-pulse" />
          <span className="font-syncopate font-bold text-white/50 tracking-wider">LIVE TELEMETRY STREAM</span>
        </div>
        <span>VELOCIDADE: <strong className="text-white font-bold text-[9px]">{currentSpeed} KM/H</strong></span>
        <span>SECTOR: <strong className="text-white font-bold">{activeSector}</strong> | CURVA: <strong className="text-white font-bold truncate max-w-[120px]">{activeCornerName}</strong></span>
      </div>

      {/* ================================================================== */
      /*  SLIDING CONSOLE DRAWER — Tucked away to eliminate visual clutter    */
      /* ================================================================== */}
      <div
        className={`fixed top-0 bottom-0 right-0 w-full max-w-md z-40 bg-[#040a18]/95 border-l border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-md transition-all duration-500 ease-in-out transform flex flex-col p-6 overflow-y-auto ${
          isConsoleOpen ? "translate-x-0 pointer-events-auto" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Drawer header */}
        <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-4">
          <div className="flex flex-col gap-0.5 font-mono">
            <span className="font-syncopate font-black text-rb-red text-[8px] tracking-[0.2em]">RB20 // CONSOLE CENTRAL</span>
            <span className="text-[7px] text-white/30">MONITORAMENTO E ANÁLISE DE CORRIDA</span>
          </div>
          <button
            onClick={toggleConsole}
            className="text-white/40 hover:text-white cursor-pointer text-xs font-mono border border-white/10 px-2 py-1 rounded"
          >
            ✕ FECHAR
          </button>
        </div>

        <div className="flex flex-col gap-6 font-mono text-[9px] text-white/40">
          
          {/* HUD RPM LED Lights & Digital Odometer */}
          <div className="flex flex-col gap-2.5 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate">STEERING WHEEL RPM LIMITS</span>
            <div className="flex gap-1 justify-between items-center my-1 bg-black/40 p-1.5 rounded border border-white/5">
              {Array.from({ length: 15 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 h-2 rounded-sm transition-all duration-75 ${
                    i < activeLEDs
                      ? i < 5
                        ? "bg-[#22c55e] shadow-[0_0_6px_#22c55e]"
                        : i < 10
                        ? "bg-rb-red shadow-[0_0_6px_#f30031]"
                        : "bg-[#3b82f6] shadow-[0_0_8px_#3b82f6] blink-rpm"
                      : "bg-white/5"
                  }`}
                />
              ))}
            </div>
            <div className="flex justify-between items-center mt-1 border-t border-white/5 pt-2">
              <span>MARCHA ENGATADA</span>
              <span className="text-rb-yellow text-sm font-black font-syncopate">{currentGear}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>FORÇA G REGISTRADA</span>
              <span className="text-white text-xs font-black font-syncopate">{currentGForce.toFixed(1)} G</span>
            </div>
          </div>

          {/* Verstappen Driver Card & Heartwave */}
          <div className="flex flex-col gap-3 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate">DRIVER PROFILE & BIOMETRICS</span>
            <div className="flex gap-3 items-center">
              <div className="relative w-12 h-12 rounded overflow-hidden border border-white/10 bg-[#070b14] flex-shrink-0">
                <img 
                  src="/verstappen.jpg" 
                  alt="Max Verstappen" 
                  className="w-full h-full object-cover object-center grayscale contrast-125 opacity-70"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-rb-yellow/20 to-transparent w-full h-[2px] animate-bounce" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-white font-bold font-syncopate text-[9px]">MAX VERSTAPPEN</span>
                <span className="text-[7px] text-white/30">ORACLE RED BULL RACING // DRIVER #01</span>
              </div>
            </div>
            <div className="flex justify-between items-center border-t border-white/5 pt-2">
              <span>PILOT HEARTBEAT</span>
              <span className="text-white font-black text-xs font-syncopate">{currentBpm} BPM</span>
            </div>
            <div className="w-full h-6 bg-black/40 rounded border border-white/5 overflow-hidden flex items-center px-1">
              <svg className="w-full h-full text-rb-red/50" viewBox="0 0 100 20" preserveAspectRatio="none">
                <path
                  d={`M 0 10 L 10 10 Q 15 0, 18 10 Q 20 20, 22 10 L 35 10 Q 40 ${currentBpm > 140 ? "-2" : "2"}, 43 10 Q 45 ${currentBpm > 140 ? "22" : "18"}, 47 10 L 100 10`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>

          {/* Dynamic Track Selection & SVG Progress */}
          <div className="flex flex-col gap-3 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate font-black">CIRCUIT TRACK LAYOUT</span>
            <select
              value={activeCircuitId}
              onChange={(e) => {
                playButtonPress();
                setActiveCircuitId(e.target.value as CircuitId);
              }}
              className="w-full bg-black/60 border border-white/10 text-white rounded px-2.5 py-1.5 text-[9px] font-mono tracking-widest outline-none cursor-pointer focus:border-rb-red"
            >
              <option value="monaco">MONACO GP (MONTE CARLO)</option>
              <option value="spa">BELGIAN GP (SPA-FRANCORCHAMPS)</option>
              <option value="austria">AUSTRIAN GP (RED BULL RING)</option>
            </select>
            <div className="flex justify-center items-center py-2 bg-black/50 rounded border border-white/5">
              <svg className="w-24 h-24 text-white/10" viewBox="0 0 150 150">
                <path d={activeCircuit.svgPath} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                <path
                  ref={pathRef}
                  d={activeCircuit.svgPath}
                  fill="none"
                  stroke="url(#neon-grad)"
                  strokeWidth="2.5"
                  strokeDasharray={svgPathLength}
                  strokeDashoffset={svgPathLength - (svgPathLength * scroll.progress)}
                />
              </svg>
            </div>
            <div className="flex justify-between items-center text-[8px] pt-1">
              <span>OPERATIONAL STATUS</span>
              <span className="text-rb-yellow font-black font-syncopate uppercase">{activeCornerName}</span>
            </div>
          </div>

          {/* Tire core heat map */}
          <div className="flex flex-col gap-2.5 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate">TIRE THERMAL HEATMAP</span>
            <div className="grid grid-cols-2 gap-3 text-center text-[8px]">
              <div className="p-2 border border-white/5 rounded flex justify-between items-center" style={{ borderLeft: `3px solid ${tireFLTemp > 120 ? "#f30031" : tireFLTemp > 105 ? "#ffc906" : "#22c55e"}` }}>
                <span>FRONT LEFT</span>
                <span className="text-white font-bold">{tireFLTemp}°C</span>
              </div>
              <div className="p-2 border border-white/5 rounded flex justify-between items-center" style={{ borderLeft: `3px solid ${tireFRTemp > 120 ? "#f30031" : tireFRTemp > 105 ? "#ffc906" : "#22c55e"}` }}>
                <span>FRONT RIGHT</span>
                <span className="text-white font-bold">{tireFRTemp}°C</span>
              </div>
            </div>
          </div>

          {/* Race Engineer Radio Comms */}
          <div className="flex flex-col gap-2.5 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate">GP PITWALL COMMS LOG</span>
            <div 
              ref={radioContainerRef}
              className="h-16 overflow-y-auto flex flex-col gap-1.5 pr-1 scrollbar-thin"
            >
              {radioLogs.map((log, idx) => (
                <div key={idx} className="flex gap-2 items-start border-b border-white/[0.02] pb-1">
                  <span className="text-white/20 text-[7px]">[{log.time}]</span>
                  <p className={log.isGP ? "text-rb-yellow/80" : "text-white/70"}>{log.msg}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3D Model Rendering Adjusters */}
          <div className="flex flex-col gap-3 p-4 rounded border border-white/5 bg-black/40">
            <span className="text-[7.5px] text-white/30 tracking-widest font-syncopate font-black">WebGL ENGINE CONFIG</span>
            <div className="flex flex-col gap-1">
              <span className="text-[7px]">RENDER MODE</span>
              <div className="grid grid-cols-3 gap-1 bg-black p-[2px] rounded border border-white/5 text-center">
                {(["metallic", "hologram", "thermal"] as RenderMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => { playButtonPress(); setRenderMode(mode); }}
                    className={`py-1 text-[8px] uppercase rounded cursor-pointer transition-colors ${renderMode === mode ? "bg-rb-red text-white font-bold" : "text-white/40"}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[7px]">PRESSETE DE CÂMERA</span>
              <div className="grid grid-cols-2 gap-1 text-center font-bold">
                {(["scroll", "cockpit", "wheel", "rear", "helicopter"] as CameraAngle[]).map((cam) => (
                  <button
                    key={cam}
                    onClick={() => { playButtonPress(); setCameraAngle(cam); }}
                    className={`py-1.5 border rounded uppercase text-[7.5px] truncate cursor-pointer ${cameraAngle === cam ? "border-rb-yellow text-rb-yellow" : "border-white/5 text-white/40"}`}
                  >
                    {cam}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-1 border-t border-white/5 text-[8px]">
              <span>TÚNEL DE VENTO VOLUMÉTRICO</span>
              <input type="checkbox" checked={windTunnelActive} onChange={() => { playButtonPress(); setWindTunnelActive(!windTunnelActive); }} className="custom-checkbox" />
            </div>
            <div className="flex justify-between items-center text-[8px]">
              <span>PROJETOR LASER DO CHASSI</span>
              <input type="checkbox" checked={laserScannerActive} onChange={() => { playButtonPress(); setLaserScannerActive(!laserScannerActive); }} className="custom-checkbox" />
            </div>
          </div>

        </div>
      </div>

      {/* ================================================================== */
      /*  Main Scrolling Content Layout (Generous negative space, editorial)  */
      /* ================================================================== */}
      <div id="scroll-container" className="relative z-10 font-mono">
        
        {/* Section 0 — Cinematic Intro */}
        <div id="section-intro" className="h-screen w-full relative flex items-center justify-center select-none">
          <div className="text-center flex flex-col items-center gap-4.5 px-6">
            <p className="font-syncopate text-[9px] tracking-[0.7em] text-white/30 uppercase mb-1">
              ORACLE RED BULL RACING // RB20
            </p>
            <h1 className="font-syncopate text-3xl sm:text-5xl md:text-7xl font-black italic tracking-[0.2em] text-white uppercase skew-x-[-8deg] leading-[0.9]">
              PILOTADO <br className="md:hidden" /><span className="text-rb-red">NO LIMITE</span>
            </h1>
            <p className="text-[9px] tracking-[0.4em] text-rb-yellow/70 font-syncopate font-bold uppercase animate-pulse mt-4">
              ROLE PARA ENTRAR NO FLUXO AERODINÂMICO
            </p>
          </div>
        </div>

        {/* Section 1 — Engineering (Forjado Para Vencer) */}
        <div
          id="section-team"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          {/* Slanted card has no heavy grid backgrounds and a much cleaner minimal look */}
          <div className="slanted-container border-l-2 border-rb-red glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                CONCEPÇÃO MECÂNICA // MILTON KEYNES
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    FORJADO
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-yellow skew-x-[-8deg]">
                    PARA VENCER.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora pr-2">
                A Fórmula 1 não tolera mediocridade. O RB20 é a evolução definitiva de uma linhagem de campeões mundiais de construtores. 
                Desenvolvido nos limites computacionais de fluidodinâmica e engenharia de materiais, cada junção mecânica do monoposto é 
                esculpida para transformar energia bruta em dominância absoluta nos circuitos mais desafiadores do planeta.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2 — Aerodynamics (Desafiando a Gravidade) */}
        <div
          id="section-aero"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container border-r-2 border-rb-yellow glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300 text-right flex flex-col items-end">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                AERODINÂMICA SUPREMA // DOWNFORCE ATIVO
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    DESAFIANDO
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg]">
                    A GRAVIDADE.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora max-w-lg">
                No túnel de vento, o ar é um adversário e um aliado. O chassi do RB20 conta com assoalho venturi de efeito solo duplo, 
                laterais rebaixadas e aletas de fluxo laminar que sugam o carro contra o solo. Sob velocidades superiores a 300km/h, a 
                pressão vertical gerada equivale a 2.400 kg de downforce ativo, permitindo tangências de curva que desafiam as leis físicas convencionais.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3 — Propulsion Unit (Pura Adrenalina) */}
        <div
          id="section-power"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container border-l-2 border-rb-red glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                PROPULSÃO EXTREMA // TORQUE HÍBRIDO
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    PURA
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-yellow skew-x-[-8deg]">
                    ADRENALINA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora pr-2">
                Atrás do cockpit do piloto ruge uma obra-prima termodinâmica: o motor V6 Turbo Híbrido de 1.6 litros integrado aos 
                geradores elétricos MGU-K e MGU-H. O empuxo é instantâneo. A cada retomada de acelerador, o torque do motor elétrico preenche 
                o lag de turbo do motor a combustão, gerando aceleração explosiva de 0 a 100 km/h em menos de 2.0 segundos de pura fúria mecânica.
              </p>
            </div>
          </div>
        </div>

        {/* Section 4 — Cornering Dynamics (Tangência Milimétrica) */}
        <div
          id="section-cornering"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container border-r-2 border-rb-yellow glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300 text-right flex flex-col items-end">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                CINEMÁTICA E DINÂMICA // SUSPENSÃO ATIVA
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    TANGÊNCIA
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg]">
                    MILIMÉTRICA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora max-w-lg">
                Nas frenagens e nas curvas rápidas de Spa ou Monaco, a física testa a resistência humana e mecânica. A suspensão Pull-rod na 
                traseira e Push-rod na dianteira do RB20 foram otimizadas para conter a transferência de peso longitudinal, mantendo a 
                plataforma aerodinâmica perfeitamente plana. Isso garante downforce e tração ideal mesmo sob ondulações agressivas a 280km/h.
              </p>
            </div>
          </div>
        </div>

        {/* Section 5 — Tires & Composites (Aderência Extrema) */}
        <div
          id="section-tires"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container border-l-2 border-rb-red glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                CONTROLE TÉRMICO // ATRITO MOLECULAR
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    ADERÊNCIA
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-yellow skew-x-[-8deg]">
                    EXTREMA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora pr-2">
                Os únicos pontos de contato com o asfalto são os pneus de corrida Pirelli. Compostos slick macios geram atrito químico 
                molecular, soldando as rodas na pista. A eficiência aerodinâmica depende de manter as bandas de rodagem exatamente no centro 
                da janela térmica operacional. Deslizar os pneus sob carga de 5G superaquecerá o composto, destruindo a borracha em poucas voltas.
              </p>
            </div>
          </div>
        </div>

        {/* Section 6 — Pit Stop Symphony (Sinfonia em 1.8s) */}
        <div
          id="section-pitstop"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container border-r-2 border-rb-yellow glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300 text-right flex flex-col items-end">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                SINCRONIA HUMANA // PERFORMANCE LOGÍSTICA
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    SINFONIA EM
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg]">
                    1.8 SEGUNDOS.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora max-w-lg">
                Vencer campeonatos exige excelência fora das retas. O pit stop é um balé sincronizado de alta velocidade. Vinte e dois 
                mecânicos trabalham em perfeita coordenação neuromuscular. Em menos de dois segundos, o carro é suspenso, os quatro pneus 
                críticos são substituídos e o monoposto é ejetado de volta à pista. Qualquer erro milimétrico custa a vitória.
              </p>
            </div>
          </div>
        </div>

        {/* Section 7 — Monocoque Carbon (Chassis Indestrutível) */}
        <div
          id="section-championship"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container border-l-2 border-rb-red glass-panel px-8 md:px-14 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl relative transition-all duration-300">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                FUSELAGEM AEROESPACIAL // MONOCOQUE CARBONO
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    MILISSEGUNDOS
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-yellow skew-x-[-8deg]">
                    IMPORTAM.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/70 leading-relaxed font-light font-sora pr-2">
                O cockpit do piloto é envolto em carbono balístico estrutural. Sob o compósito leve esconde-se a célula de sobrevivência 
                indestrutível capaz de suportar impactos frontais e desacelerações de mais de 20G. O anel protetor de titânio (HALO) acima da 
                cabeça do piloto é projetado para desviar e suportar o peso de um caminhão inteiro de carga sem colapsar a estrutura física.
              </p>
            </div>
          </div>
        </div>

        {/* Section 8 — Outro / Final CTA (Asas ao Impossível) */}
        <div
          id="section-cta"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-center"
        >
          <div className="slanted-container border-l-2 border-rb-yellow glass-panel px-10 md:px-16 py-12 md:py-16 rounded-sm shadow-2xl max-w-2xl text-center flex flex-col items-center relative transition-all duration-300">
            <div className="slanted-content flex flex-col items-center w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                CONEXÃO E TRANSMISSÃO CONCLUÍDAS
              </p>
              
              <h2 className="leading-[0.85] tracking-tighter mb-4">
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-7xl font-black italic uppercase text-white skew-x-[-8deg]">
                    ASAS AO
                  </span>
                </span>
                <span className="overflow-hidden block py-0.5">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-7xl font-black italic uppercase text-rb-yellow skew-x-[-8deg]">
                    IMPOSSÍVEL.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11.5px] md:text-[12.5px] text-rb-silver/70 leading-relaxed font-light font-sora max-w-md mb-8">
                Força G. Telemetria molecular. Velocidade de fluxo laminar. O RB20 foi concebido sem concessões ou desculpas. 
                Sinta a mesma energia implacável e determinação de vitória em sua mente.
              </p>

              <a
                href="#"
                onClick={(e) => { e.preventDefault(); playButtonPress(); }}
                className="cta-btn inline-flex px-10 py-5 text-[9px] tracking-[0.4em] font-black text-black bg-rb-yellow hover:bg-white transition-all duration-300 uppercase shadow-lg shadow-rb-yellow/20 hover:scale-105 font-syncopate skew-x-[-8deg]"
              >
                <span className="block skew-x-[8deg]">DOMINAR O VORTEX</span>
              </a>
            </div>
          </div>
        </div>

        {/* Dynamic bottom telemetry footer */}
        <div className="h-[40vh] w-full flex flex-col justify-end items-center pb-12 opacity-20 select-none pointer-events-none">
          <p className="text-[7.5px] font-mono tracking-widest text-white/50">ORACLE RED BULL RACING F1 MINIMAL EXPERIENCIA v2.5</p>
          <p className="text-[7px] font-mono tracking-widest text-white/30 uppercase mt-1">LARGURA DE ESPAÇO AMPLO // DESIGN PURIFICADO</p>
        </div>

      </div>
    </>
  );
}
