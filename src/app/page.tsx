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
      {/* Background CAD grid inside loader */}
      <div className="absolute inset-0 bg-cad-grid opacity-15 pointer-events-none" />
      <div className="absolute inset-0 bg-dot-grid opacity-10 pointer-events-none" />
      
      {/* Scanline overlay */}
      <div className="absolute inset-0 visor-scanlines opacity-20 pointer-events-none" />

      <div className="w-full max-w-lg px-8 text-center relative z-10">
        <div className="mb-6 relative inline-block p-1">
          <div className="bracket-top-left text-rb-red" />
          <div className="bracket-top-right text-rb-red" />
          <div className="bracket-bottom-left text-rb-red" />
          <div className="bracket-bottom-right text-rb-red" />
          <p className="font-syncopate text-[9px] tracking-[0.55em] text-rb-red uppercase px-6 py-2 animate-pulse">
            CALIBRANDO SISTEMAS DE COMUNICACAO 3D
          </p>
        </div>
        
        <h2 className="font-syncopate text-xl md:text-2xl font-black uppercase text-white mb-2 tracking-[0.3em]">
          ORACLE RED BULL RACING
        </h2>
        <p className="text-[9px] text-white/40 tracking-[0.25em] mb-12 uppercase font-mono">
          MONOPOSTO RB20 // DETECTANDO ASSETS DE TRANSMISSAO
        </p>
        
        {/* Modern progressive loading track */}
        <div className="w-full h-[3px] bg-white/5 rounded-full overflow-hidden mb-4 p-[1px] border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-rb-red via-rb-yellow to-white transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex justify-between items-center text-[9px] text-rb-silver/30 font-mono tracking-widest uppercase">
          <span>GP_SYSTEM_BOOT_INIT_V2.0</span>
          <span className="text-white font-bold">{Math.round(progress)}%</span>
        </div>

        {/* Dynamic telemetry codes flashing during boot */}
        <div className="mt-10 font-mono text-[8px] text-rb-silver/15 text-left h-20 overflow-hidden leading-relaxed">
          <p>&gt; loading kernel: core_webgl_drei.bin ... OK</p>
          <p>&gt; reading model: public/models/redbull/scene.gltf ({Math.round(progress * 19.5)} KB) ...</p>
          <p>&gt; building mesh standard PBR materials ... [envIntensity: 2.5] ...</p>
          <p>&gt; deploying particles buffer: TitaniumSparks (n=280) ... OK</p>
          <p>&gt; connecting telemetry stream on max_verstappen_driver_01 ... ACTIVE</p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Main Home Page — Master Telemetry Dashboard                       */
/* ================================================================== */
export default function Home() {
  // WebGL Interactive States
  const [renderMode, setRenderMode] = useState<RenderMode>("metallic");
  const [cameraAngle, setCameraAngle] = useState<CameraAngle>("scroll");
  const [windTunnelActive, setWindTunnelActive] = useState(true);
  const [laserScannerActive, setLaserScannerActive] = useState(true);
  const [windSpeed, setWindSpeed] = useState(1.0);
  const [sparksDensity, setSparksDensity] = useState(1.2);
  const [drsOpen, setDrsOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(true);

  // Circuits track state
  const [activeCircuitId, setActiveCircuitId] = useState<CircuitId>("monaco");
  const activeCircuit = CIRCUITS[activeCircuitId];
  
  // HUD Telemetry Dynamic Values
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
    { time: "14:02:11", msg: "GP // Max, teste de rádio. Rádio ok. Confirme status dos sistemas.", isGP: true },
    { time: "14:02:15", msg: "MAX // Tudo pronto, carro está excelente. Saindo da garagem.", isGP: false }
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

  // Scroll logic syncing dashboard data re-lerping
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Dynamic updates using GSAP ScrollTrigger bound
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

          // 2. ERS Charge depletes on hard roll, re-harvests on deceleration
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

          // 5. Gear Shifts based on progress ratios
          let gear = "N";
          if (progress > 0.02) {
            const gearNum = Math.min(8, Math.floor((progress - 0.02) * 8.8) + 1);
            gear = String(gearNum);
          }
          setCurrentGear(gear);

          // 6. G-force dynamic wave (peaking on high-banking corners)
          let g = 1.0;
          if (progress > 0.1 && progress < 0.45) {
            g = parseFloat((1.0 + (progress / 0.35) * 4.6).toFixed(1));
          } else {
            g = parseFloat((5.4 - ((progress - 0.45) / 0.55) * 3.8 + (Math.sin(progress * 40) * 0.3)).toFixed(1));
          }
          setCurrentGForce(Math.max(1.0, g));

          // 7. Max Verstappen Heart Rate (climbs with physical effort / scroll velocity spikes)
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

  // 15-LED RPM lights mapping calculated from throttle
  const activeLEDs = Math.round((throttlePress / 100) * 15);

  return (
    <>
      <LoadingScreen />

      {/* Broadcast CRT Cathode TV Visor lines */}
      <div className="fixed inset-0 visor-scanlines opacity-[0.22] pointer-events-none z-30" />

      {/* Viewport Frame CAD Borders */}
      <div className="fixed inset-0 border border-white/5 pointer-events-none z-30 select-none">
        {/* Tech markings on outer screen edges */}
        <div className="absolute top-4 left-6 text-[8px] font-mono text-white/30 tracking-[0.2em] flex items-center gap-2">
          <span>SYS_CONNECTED // VERSTAPPEN_01</span>
          <div className="w-1.5 h-1.5 rounded-full bg-rb-red animate-ping" />
        </div>
        <div className="absolute top-4 right-6 text-[8px] font-mono text-white/30 tracking-[0.2em]">
          <span>CAM_CHASSIS_WIRE_ACTIVE</span>
        </div>
        
        {/* Dynamic bottom corner viewfinders */}
        <div className="absolute bottom-4 left-6 text-[8px] font-mono text-white/20">
          <span>[ 43.7384° N, 7.4246° E ]</span>
        </div>
        <div className="absolute bottom-4 right-6 text-[8px] font-mono text-white/20 tracking-widest">
          <span>SEC_{activeSector} // CORNER_{activeCornerName.toUpperCase().slice(0, 10)}</span>
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 1 — Pilot Realtime Telemetry HUD (Left)                       */
      /* ================================================================== */}
      <div
        className="fixed bottom-6 left-6 md:left-10 z-20 pointer-events-none select-none font-mono text-[9px] text-white/40 glass-panel px-5 py-4.5 rounded border border-white/5 flex flex-col gap-2.5 min-w-[240px] shadow-2xl overflow-hidden grid-laser-scanner"
        onMouseEnter={playHoverSound}
      >
        {/* Tech brackets */}
        <div className="bracket-top-left text-rb-red/50" />
        <div className="bracket-top-right text-rb-red/50" />
        <div className="bracket-bottom-left text-rb-red/50" />
        <div className="bracket-bottom-right text-rb-red/50" />

        <div className="flex justify-between items-center border-b border-white/5 pb-2 text-[8px] tracking-[0.2em] text-rb-red font-syncopate font-black">
          <span>TELEMETRIA AO VIVO // RB20</span>
          <span className="flex h-1.5 w-1.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rb-yellow opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rb-yellow"></span>
          </span>
        </div>

        {/* 15-LED Shift Light RPM steering rev limiter bar */}
        <div className="flex gap-1 justify-between items-center my-1 bg-black/40 p-1.5 rounded border border-white/5">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className={`w-1.5 h-2 rounded-sm transition-all duration-75 ${
                i < activeLEDs
                  ? i < 5
                    ? "bg-[#22c55e] shadow-[0_0_6px_#22c55e]" // Green
                    : i < 10
                    ? "bg-rb-red shadow-[0_0_6px_#f30031]" // Red
                    : "bg-[#3b82f6] shadow-[0_0_8px_#3b82f6] blink-rpm" // Flashing Blue shift warning!
                  : "bg-white/5"
              }`}
            />
          ))}
        </div>

        <div className="flex justify-between items-end border-b border-white/5 pb-1">
          <span>VELOCIDADE</span>
          <span className="text-white text-base font-black font-syncopate tracking-tighter">
            {String(currentSpeed).padStart(3, "0")}{" "}
            <span className="text-[9px] text-white/40 font-normal">KM/H</span>
          </span>
        </div>

        <div className="flex justify-between items-center border-b border-white/5 pb-1">
          <span>MARCHA ENGATADA</span>
          <span className={`text-sm font-black font-syncopate ${currentGear === "8" ? "text-rb-red blink-rpm" : "text-rb-yellow"}`}>
            {currentGear}
          </span>
        </div>

        <div className="flex justify-between items-center border-b border-white/5 pb-1">
          <span>ACELERAÇÃO // FREIO</span>
          <div className="flex flex-col gap-1.5 w-[110px]">
            {/* Throttle slider bar */}
            <div className="flex justify-between items-center">
              <span className="text-[7px]">THR</span>
              <div className="w-[85px] h-1.5 bg-black/50 border border-white/5 rounded-sm overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-100 ease-out" style={{ width: `${throttlePress}%` }} />
              </div>
            </div>
            {/* Brake slider bar */}
            <div className="flex justify-between items-center">
              <span className="text-[7px]">BRK</span>
              <div className="w-[85px] h-1.5 bg-black/50 border border-white/5 rounded-sm overflow-hidden">
                <div className="h-full bg-rb-red transition-all duration-100 ease-out" style={{ width: `${brakePress}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center border-b border-white/5 pb-1">
          <span>BATERIA HÍBRIDA (ERS)</span>
          <span className="text-white font-bold">{ersCharge}%</span>
        </div>

        <div className="flex justify-between items-center border-b border-white/5 pb-1">
          <span>FORÇA G REGISTRADA</span>
          <span className="text-white text-[11px] font-black font-syncopate flex items-center gap-1.5">
            {currentGForce.toFixed(1)} G
            {currentGForce > 3.8 && (
              <span className="text-[7px] text-rb-red bg-rb-red/10 px-1 py-[1px] border border-rb-red/20 rounded animate-pulse">LATERALE_LOAD</span>
            )}
          </span>
        </div>

        <div className="flex justify-between items-center pt-1 text-[8px] font-bold">
          <span>DRS FLAPS</span>
          <span className={drsOpen ? "text-[#22c55e] animate-pulse" : "text-white/20"}>
            {drsOpen ? "DRS_ATIVO" : "DRS_STANDBY"}
          </span>
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 2 — Verstappen Pilot Profile & Biometrics (Right Top)        */
      /* ================================================================== */}
      <div
        className="fixed top-6 right-6 z-20 pointer-events-none select-none font-mono text-[9px] text-white/40 glass-panel px-5 py-4 rounded border border-white/5 flex flex-col gap-2.5 min-w-[250px] shadow-2xl"
        onMouseEnter={playHoverSound}
      >
        <div className="bracket-top-left text-rb-yellow/40" />
        <div className="bracket-top-right text-rb-yellow/40" />
        <div className="bracket-bottom-left text-rb-yellow/40" />
        <div className="bracket-bottom-right text-rb-yellow/40" />

        <div className="flex justify-between items-center border-b border-white/5 pb-1.5 font-syncopate font-black text-rb-yellow text-[8px] tracking-wider">
          <span>DRIV_PROFILE // MAX_VERSTAPPEN</span>
          <span>#01</span>
        </div>

        {/* F1 Driver Profile Headshot portrait */}
        <div className="flex gap-3.5 items-center my-1">
          <div className="relative w-16 h-16 rounded overflow-hidden border border-white/10 bg-[#070b14] flex-shrink-0">
            {/* Verstappen local visual copied */}
            <img 
              src="/verstappen.jpg" 
              alt="Max Verstappen" 
              className="w-full h-full object-cover object-center grayscale contrast-125 opacity-80"
              onError={(e) => {
                // fallback if image not copied
                e.currentTarget.style.display = 'none';
              }}
            />
            {/* Scanning line indicator */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-rb-yellow/20 to-transparent w-full h-[2px] animate-bounce" />
          </div>
          
          <div className="flex flex-col gap-1">
            <span className="text-white text-xs font-black font-syncopate tracking-wider">M. VERSTAPPEN</span>
            <span className="text-[7px] text-rb-silver/50 tracking-wider">3X WORLD CHAMPION // ORACLE RED BULL</span>
            <div className="flex gap-2.5 mt-1">
              <div className="flex flex-col">
                <span className="text-[7px] text-white/30">VITORIAS</span>
                <span className="text-white font-bold">59</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[7px] text-white/30">PODIOS</span>
                <span className="text-white font-bold">103</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[7px] text-white/30">POLES</span>
                <span className="text-white font-bold">39</span>
              </div>
            </div>
          </div>
        </div>

        {/* Verstappen Live heart rate biometrics */}
        <div className="flex justify-between items-center border-t border-white/5 pt-2">
          <span>PILOT_BPM // ADRENALINA</span>
          <span className={`text-[11px] font-black font-syncopate flex items-center gap-1.5 transition-colors duration-150 ${currentBpm > 140 ? "text-rb-red" : "text-white"}`}>
            {currentBpm} BPM
            <div className={`w-2 h-2 bg-rb-red rounded-full ${currentBpm > 140 ? "animate-ping" : "animate-pulse"}`} />
          </span>
        </div>
        
        {/* Heartwave SVG path simulator */}
        <div className="w-full h-7 bg-black/40 rounded border border-white/5 overflow-hidden flex items-center px-1">
          <svg className="w-full h-full text-rb-red/50" viewBox="0 0 100 20" preserveAspectRatio="none">
            <path
              d={`M 0 10 L 10 10 Q 15 0, 18 10 Q 20 20, 22 10 L 35 10 Q 40 ${currentBpm > 140 ? "-2" : "2"}, 43 10 Q 45 ${currentBpm > 140 ? "22" : "18"}, 47 10 L 60 10 L 70 10 Q 75 0, 78 10 Q 80 20, 82 10 L 100 10`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="transition-all duration-300"
            />
          </svg>
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 3 — Live Track Selector & SVG Trail Progress Tracker (Left)    */
      /* ================================================================== */}
      <div
        className="fixed top-6 left-6 z-20 font-mono text-[9px] text-white/40 glass-panel px-5 py-4 rounded border border-white/5 flex flex-col gap-2.5 min-w-[245px] shadow-2xl pointer-events-auto"
        onMouseEnter={playHoverSound}
      >
        <div className="bracket-top-left text-white/20" />
        <div className="bracket-top-right text-white/20" />
        <div className="bracket-bottom-left text-white/20" />
        <div className="bracket-bottom-right text-white/20" />

        <div className="flex justify-between items-center border-b border-white/5 pb-1.5 font-syncopate font-black text-white text-[8px] tracking-wider">
          <span>MAP_RASTER_ACTIVE</span>
          <span className="text-rb-yellow flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rb-yellow animate-ping" />
            TRACKER
          </span>
        </div>

        {/* Dropdown track picker selection */}
        <div className="flex flex-col gap-1 pointer-events-auto">
          <label className="text-[7px] text-white/30 tracking-widest uppercase">MUDAR TRAÇADO DE TELEMETRIA</label>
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
        </div>

        {/* Dynamic track stats */}
        <div className="flex flex-col gap-0.5 border-b border-white/5 pb-2">
          <div className="flex justify-between text-[8px]">
            <span>LOCALIZAÇÃO:</span>
            <span className="text-white font-bold">{activeCircuit.location}</span>
          </div>
          <div className="flex justify-between text-[8px]">
            <span>EXTENSÃO DA VOLTA:</span>
            <span className="text-white font-bold">{activeCircuit.length}</span>
          </div>
        </div>

        {/* Live SVG Track visualizer with scroll-linked cursor marker! */}
        <div className="flex justify-center items-center py-2.5 bg-black/50 rounded border border-white/5 relative">
          <svg className="w-36 h-36 text-white/10" viewBox="0 0 150 150">
            {/* Background static map stroke */}
            <path
              d={activeCircuit.svgPath}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Progressive neon trail */}
            <path
              ref={pathRef}
              d={activeCircuit.svgPath}
              fill="none"
              stroke="url(#neon-grad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={svgPathLength}
              // Progresses cleanly from 0 to path length on scroll
              strokeDashoffset={svgPathLength - (svgPathLength * scroll.progress)}
              className="transition-all duration-75"
            />
            <defs>
              <linearGradient id="neon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f30031" />
                <stop offset="100%" stopColor="#ffc906" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Current Active sector and corners display */}
        <div className="flex flex-col gap-0.5 pt-1">
          <div className="flex justify-between text-[8px]">
            <span>SETOR DE CORRIDA:</span>
            <span className="text-rb-yellow font-black font-syncopate">SETOR {activeSector}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[7px] text-white/30">CURVA CORRENTE DO CIRCUITO</span>
            <span className="text-white font-bold font-syncopate text-[8px] truncate tracking-wider">
              {activeCornerName.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 4 — Tire Core Temperature Heatmap Widget (Right Bottom)        */
      /* ================================================================== */}
      <div
        className="fixed bottom-6 right-6 z-20 pointer-events-none select-none font-mono text-[9px] text-white/40 glass-panel px-5 py-4 rounded border border-white/5 flex flex-col gap-2.5 min-w-[230px] shadow-2xl"
        onMouseEnter={playHoverSound}
      >
        <div className="bracket-top-left text-white/20" />
        <div className="bracket-top-right text-white/20" />
        <div className="bracket-bottom-left text-white/20" />
        <div className="bracket-bottom-right text-white/20" />

        <div className="flex justify-between items-center border-b border-white/5 pb-1.5 font-syncopate font-black text-white text-[8px] tracking-wider">
          <span>TIRE_CORE_THERMAL // CAR</span>
          <span className="text-rb-yellow font-bold uppercase">SEC_TEMPS</span>
        </div>

        {/* Visual 2D Tyre grid diagram layout */}
        <div className="flex justify-between items-center px-4.5 py-2.5 bg-black/40 rounded border border-white/5">
          {/* Left Tires Column */}
          <div className="flex flex-col gap-4 items-center">
            {/* Front Left Tire */}
            <div className="flex flex-col items-center">
              <span className="text-[6.5px] text-white/30 mb-0.5">F. LEFT</span>
              <div 
                className="w-7 h-10 border rounded-sm flex items-center justify-center font-bold text-black text-[9px] transition-colors duration-300"
                style={{ 
                  backgroundColor: tireFLTemp > 120 ? "#f30031" : tireFLTemp > 105 ? "#ffc906" : "#22c55e",
                  boxShadow: tireFLTemp > 120 ? "0 0 10px #f30031" : "none"
                }}
              >
                FL
              </div>
              <span className="text-[8px] text-white font-bold mt-0.5">{tireFLTemp}°C</span>
            </div>
            
            {/* Rear Left Tire */}
            <div className="flex flex-col items-center">
              <span className="text-[6.5px] text-white/30 mb-0.5">R. LEFT</span>
              <div 
                className="w-8 h-10 border rounded-sm flex items-center justify-center font-bold text-black text-[9px] transition-colors duration-300"
                style={{ 
                  backgroundColor: tireRLTemp > 116 ? "#f30031" : tireRLTemp > 102 ? "#ffc906" : "#22c55e",
                  boxShadow: tireRLTemp > 116 ? "0 0 10px #f30031" : "none"
                }}
              >
                RL
              </div>
              <span className="text-[8px] text-white font-bold mt-0.5">{tireRLTemp}°C</span>
            </div>
          </div>

          {/* Center Chassis Tech outlines */}
          <div className="w-9 h-24 border border-white/10 rounded-lg flex items-center justify-center bg-white/2 relative">
            <div className="w-[1px] h-full bg-white/10" />
            <div className="w-full h-[1px] bg-white/10 absolute top-1/2" />
            <span className="absolute text-[6px] text-white/15 tracking-widest font-syncopate uppercase">RB20</span>
          </div>

          {/* Right Tires Column */}
          <div className="flex flex-col gap-4 items-center">
            {/* Front Right Tire */}
            <div className="flex flex-col items-center">
              <span className="text-[6.5px] text-white/30 mb-0.5">F. RIGHT</span>
              <div 
                className="w-7 h-10 border rounded-sm flex items-center justify-center font-bold text-black text-[9px] transition-colors duration-300"
                style={{ 
                  backgroundColor: tireFRTemp > 120 ? "#f30031" : tireFRTemp > 105 ? "#ffc906" : "#22c55e",
                  boxShadow: tireFRTemp > 120 ? "0 0 10px #f30031" : "none"
                }}
              >
                FR
              </div>
              <span className="text-[8px] text-white font-bold mt-0.5">{tireFRTemp}°C</span>
            </div>
            
            {/* Rear Right Tire */}
            <div className="flex flex-col items-center">
              <span className="text-[6.5px] text-white/30 mb-0.5">R. RIGHT</span>
              <div 
                className="w-8 h-10 border rounded-sm flex items-center justify-center font-bold text-black text-[9px] transition-colors duration-300"
                style={{ 
                  backgroundColor: tireRRTemp > 116 ? "#f30031" : tireRRTemp > 102 ? "#ffc906" : "#22c55e",
                  boxShadow: tireRRTemp > 116 ? "0 0 10px #f30031" : "none"
                }}
              >
                RR
              </div>
              <span className="text-[8px] text-white font-bold mt-0.5">{tireRRTemp}°C</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center text-[7.5px] text-white/30 mt-0.5 leading-relaxed">
          <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm bg-[#22c55e]" /> IDEAL (90-100)</span>
          <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm bg-[#ffc906]" /> HIGH (100-115)</span>
          <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm bg-[#f30031]" /> CRITICAL (115+)</span>
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 5 — Race Engineer Pitwall Radio Log Simulator (Middle Bottom)  */
      /* ================================================================== */}
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-auto select-none font-mono text-[8px] text-white/30 glass-panel px-4 py-3 rounded border border-white/5 flex flex-col gap-1.5 w-full max-w-sm shadow-2xl"
        onMouseEnter={playHoverSound}
      >
        <div className="flex justify-between items-center border-b border-white/5 pb-1 font-syncopate font-black text-rb-red text-[7.5px] tracking-wider">
          <span>CANAL PIT_WALL // RÁDIO TRANSMISSÃO</span>
          <span className="text-white/20">COMMS_LINK_OK</span>
        </div>

        {/* Scrollable chat log feed container */}
        <div 
          ref={radioContainerRef}
          className="h-16 overflow-y-auto flex flex-col gap-1 text-[8px] tracking-wide pr-1 scrollbar-thin scrollbar-color-transparent"
        >
          {radioLogs.map((log, idx) => (
            <div key={idx} className="flex gap-2 items-start border-b border-white/[0.02] pb-1">
              <span className="text-white/20 text-[7px] flex-shrink-0">[{log.time}]</span>
              <p className={log.isGP ? "text-rb-yellow/80" : "text-white/70"}>
                {log.msg}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ================================================================== */
      /*  HUD 6 — Interactive CAD Control Panel Console (Center Float Right) */
      /* ================================================================== */}
      <div
        className="fixed right-6 top-64 z-20 pointer-events-auto font-mono text-[9px] text-white/40 glass-panel px-5 py-4 rounded border border-white/5 flex flex-col gap-3 min-w-[245px] shadow-2xl"
        onMouseEnter={playHoverSound}
      >
        <div className="bracket-top-left text-white/20" />
        <div className="bracket-top-right text-white/20" />
        <div className="bracket-bottom-left text-white/20" />
        <div className="bracket-bottom-right text-white/20" />

        <div className="flex justify-between items-center border-b border-white/5 pb-1.5 font-syncopate font-black text-white text-[8px] tracking-wider">
          <span>CAD_CONSOLE // DIREÇÃO 3D</span>
          <div className="w-2.5 h-2.5 border border-white/10 rounded flex items-center justify-center text-[7px] text-white/30 font-bold">X</div>
        </div>

        {/* Mute controls */}
        <button
          onClick={toggleMute}
          className={`w-full py-1 rounded border font-mono text-[9px] font-black tracking-widest uppercase transition-all duration-200 cursor-pointer ${
            audioMuted
              ? "border-rb-red/20 text-rb-red/70 bg-rb-red/5 hover:bg-rb-red/10"
              : "border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.15)]"
          }`}
        >
          {audioMuted ? "ATIVAR ÁUDIO TELEMETRIA 🔊" : "ÁUDIO TELEMETRIA LIGADO 🔊"}
        </button>

        {/* Mode Render selections */}
        <div className="flex flex-col gap-1">
          <label className="text-[7.5px] text-white/30 tracking-widest uppercase">MODO DE RENDERIZAÇÃO</label>
          <div className="grid grid-cols-3 gap-1 bg-black/50 p-[2px] rounded border border-white/5">
            {(["metallic", "hologram", "thermal"] as RenderMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  playButtonPress();
                  setRenderMode(mode);
                }}
                className={`py-1 text-[8px] font-black uppercase rounded cursor-pointer transition-all duration-150 ${
                  renderMode === mode 
                    ? "bg-rb-red text-white font-bold" 
                    : "text-white/40 hover:text-white/70"
                }`}
              >
                {mode.slice(0, 4)}
              </button>
            ))}
          </div>
        </div>

        {/* Camera viewpoint angle selections */}
        <div className="flex flex-col gap-1">
          <label className="text-[7.5px] text-white/30 tracking-widest uppercase">PRESSETE DE CÂMERA CAD</label>
          <div className="grid grid-cols-2 gap-1 font-bold">
            {(["scroll", "cockpit", "wheel", "rear", "helicopter"] as CameraAngle[]).map((cam) => (
              <button
                key={cam}
                onClick={() => {
                  playButtonPress();
                  setCameraAngle(cam);
                }}
                className={`py-1 border rounded uppercase text-[7.5px] text-center transition-all duration-200 cursor-pointer truncate ${
                  cameraAngle === cam
                    ? "border-rb-yellow text-rb-yellow bg-rb-yellow/5"
                    : "border-white/5 text-white/40 hover:border-white/20 hover:text-white/70 bg-black/20"
                }`}
              >
                {cam}
              </button>
            ))}
          </div>
        </div>

        {/* WebGL toggles */}
        <div className="flex flex-col gap-1.5 border-t border-white/5 pt-2">
          <div className="flex justify-between items-center pointer-events-auto">
            <span className="text-[8px]">TÚNEL DE VENTO VOLUMÉTRICO</span>
            <input
              type="checkbox"
              checked={windTunnelActive}
              onChange={() => { playButtonPress(); setWindTunnelActive(!windTunnelActive); }}
              className="custom-checkbox"
            />
          </div>
          <div className="flex justify-between items-center pointer-events-auto">
            <span className="text-[8px]">PROJETOR LASER DO ASSOALHO</span>
            <input
              type="checkbox"
              checked={laserScannerActive}
              onChange={() => { playButtonPress(); setLaserScannerActive(!laserScannerActive); }}
              className="custom-checkbox"
            />
          </div>
        </div>

        {/* Sliders adjustments */}
        <div className="flex flex-col gap-2 border-t border-white/5 pt-2 font-mono">
          <div className="flex flex-col gap-0.5 pointer-events-auto">
            <div className="flex justify-between text-[8px]">
              <span>VELOCIDADE FLUXO DE VENTO</span>
              <span className="text-white font-bold">{windSpeed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.1"
              value={windSpeed}
              onChange={(e) => setWindSpeed(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/5 rounded-sm appearance-none outline-none accent-rb-red cursor-pointer"
            />
          </div>
          
          <div className="flex flex-col gap-0.5 pointer-events-auto">
            <div className="flex justify-between text-[8px]">
              <span>DENSIDADE FAÍSCAS TITÂNIO</span>
              <span className="text-white font-bold">{sparksDensity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={sparksDensity}
              onChange={(e) => setSparksDensity(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/5 rounded-sm appearance-none outline-none accent-rb-yellow cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* ================================================================== */
      /*  Narrative Scrolling Layout Content Panels                         */
      /* ================================================================== */}
      
      {/* Fixed 3D WebGL Monoposto canvas behind overlay divs */}
      <Scene3D
        renderMode={renderMode}
        drsOpen={drsOpen}
        cameraAngle={cameraAngle}
        windTunnelActive={windTunnelActive}
        laserScannerActive={laserScannerActive}
        windSpeed={windSpeed}
        sparksDensity={sparksDensity}
      />

      {/* Scroll Trigger Container — triggers the camera splines and telemetry HUD metrics */}
      <div id="scroll-container" className="relative z-10 font-mono">
        
        {/* Section 0 — Cinematic Intro (No text, allows full-screen rotation preview) */}
        <div id="section-intro" className="h-screen w-full relative flex items-center justify-center select-none">
          <div className="absolute top-1/3 text-center flex flex-col items-center gap-3">
            <div className="bracket-top-left text-white/10" />
            <div className="bracket-top-right text-white/10" />
            <div className="bracket-bottom-left text-white/10" />
            <div className="bracket-bottom-right text-white/10" />
            
            <p className="font-syncopate text-[9px] md:text-[10px] tracking-[0.6em] text-white/40 uppercase mb-1">
              ORACLE RED BULL RACING // RB20
            </p>
            <h1 className="font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic tracking-[0.25em] text-white uppercase text-neon-glow-red skew-x-[-8deg]">
              VÓRTICE DE VELOCIDADE
            </h1>
            <p className="text-[10px] tracking-[0.35em] text-rb-yellow/60 font-syncopate font-bold uppercase animate-pulse mt-1">
              ROLE PARA ENTRAR NO LIMITE DO TÚNEL DE VENTO
            </p>
          </div>
        </div>

        {/* Section 1 — Engineering (Forjado Para Vencer) */}
        <div
          id="section-team"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 interactive-hover-glow">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                ORACLE RED BULL RACING // A ALMA DA EQUIPE
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>CONSTRUCTION // DEPT_MILTON_KEYNES</span>
                <span>CHASSIS_NO // RB20_01_PROT</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-white skew-x-[-8deg] text-neon-glow-red">
                    FORJADO
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-rb-yellow skew-x-[-8deg] text-neon-glow-yellow">
                    PARA VENCER.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora pr-2">
                A Fórmula 1 não tolera mediocridade. O RB20 é a evolução definitiva de uma linhagem de campeões mundiais de construtores. 
                Desenvolvido nos limites computacionais de fluidodinâmica e engenharia de materiais, cada junção mecânica do monoposto é 
                esculpida para transformar energia bruta em dominância absoluta nos circuitos mais desafiadores do planeta.
              </p>
              
              {/* Internal telemetry data checklist details */}
              <div className="mt-8 grid grid-cols-2 gap-4.5 border-t border-white/5 pt-6 font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">ENGENHEIRO DESIGN</span>
                  <span className="text-white font-bold">ADRIAN NEWEY // CORE DESIGN</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">OBJETIVO DO CHASSI</span>
                  <span className="text-rb-yellow font-bold">DRAG REDUCTION // DOWNFORCE MAX</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2 — Aerodynamics (Desafiando a Gravidade) */}
        <div
          id="section-aero"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 text-right flex flex-col items-end interactive-hover-glow-yellow">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                DINAMICA MOLECULAR // AERO DESIGN
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>WIND_TUNNEL_TESTS // SIM_093</span>
                <span>DRAG_COEF // 0.082_ACTIVE</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    DESAFIANDO
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg] text-neon-glow-red">
                    A GRAVIDADE.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora max-w-lg">
                No túnel de vento, o ar é um adversário e um aliado. O chassi do RB20 conta com assoalho venturi de efeito solo duplo, 
                laterais rebaixadas e aletas de fluxo laminar que sugam o carro contra o solo. Sob velocidades superiores a 300km/h, a 
                pressão vertical gerada equivale a 2.400 kg de downforce ativo, permitindo tangências de curva que desafiam as leis físicas convencionais.
              </p>

              {/* Aero spec details table */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 w-full text-right font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">DRS RANGE DEPLETION</span>
                  <span className="text-white font-bold">+28.5 KM/H NA RETAS</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">AERODYNAMIC PRESSURE</span>
                  <span className="text-rb-red font-bold">5.2G ACELERAÇÃO LATERAL</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3 — Propulsion Unit (Pura Adrenalina) */}
        <div
          id="section-power"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 interactive-hover-glow">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                1000 CAVALOS // UNIDADE DE FORÇA HIBRIDA
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>PROPULSION_CORE // HONDA_RBP_H001</span>
                <span>RPM_LIMIT // 15000_MAX_LIMIT</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-white skew-x-[-8deg]">
                    PURA
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-rb-yellow skew-x-[-8deg] text-neon-glow-yellow">
                    ADRENALINA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora pr-2">
                Atrás do cockpit do piloto ruge uma obra-prima termodinâmica: o motor V6 Turbo Híbrido de 1.6 litros integrado aos 
                geradores elétricos MGU-K e MGU-H. O empuxo é instantâneo. A cada retomada de acelerador, o torque do motor elétrico preenche 
                o lag de turbo do motor a combustão, gerando aceleração explosiva de 0 a 100 km/h em menos de 2.0 segundos de pura fúria mecânica.
              </p>

              {/* Propulsion specifics details */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">ERS HARVEST ENERGY</span>
                  <span className="text-white font-bold">120 KW RECUPERADOS / VOLTA</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">TURBO CHARGER POWER</span>
                  <span className="text-rb-yellow font-bold">1.6 BAR PRESSURE AT 15000 RPM</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4 — Cornering Dynamics (Curvas Extremas) */}
        <div
          id="section-cornering"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 text-right flex flex-col items-end interactive-hover-glow-yellow">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                DINAMICA CINEMATICA // ANGULO DE APOIO
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>DAMPERS // ACTIVE_RBP_V4</span>
                <span>CORNER_MAX_LATERAL // 5.6_G_LIMIT</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    TANGÊNCIA
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg] text-neon-glow-red">
                    MILIMÉTRICA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora max-w-lg">
                Nas frenagens e nas curvas rápidas de Spa ou Monaco, a física testa a resistência humana e mecânica. A suspensão Pull-rod na 
                traseira e Push-rod na dianteira do RB20 foram otimizadas para conter a transferência de peso longitudinal, mantendo a 
                plataforma aerodinâmica perfeitamente plana. Isso garante downforce e tração ideal mesmo sob ondulações agressivas a 280km/h.
              </p>

              {/* Suspen Specs table */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 w-full text-right font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">FRONT SUSPENSION SYSTEM</span>
                  <span className="text-white font-bold">PUSH-ROD OVERALL ANGLE 12°</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">REAR SUSPENSION SYSTEM</span>
                  <span className="text-rb-red font-bold">PULL-ROD INTEGRATED TO CHASSIS</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 5 — Tires & Composites (Temperatura e Aderência) */}
        <div
          id="section-tires"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 interactive-hover-glow">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                PNEUS E COMPOSTOS // PIRELLI F1 RADIAL
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>TIRE_COMPOUND // C3_YELLOW_MEDIUM</span>
                <span>OPTIMAL_TEMP_WINDOW // 90C-110C</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-white skew-x-[-8deg]">
                    ADERÊNCIA
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-rb-yellow skew-x-[-8deg] text-neon-glow-yellow">
                    EXTREMA.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora pr-2">
                Os únicos pontos de contato com o asfalto são os pneus de corrida Pirelli. Compostos slick macios geram atrito químico 
                molecular, soldando as rodas na pista. A eficiência aerodinâmica depende de manter as bandas de rodagem exatamente no centro 
                da janela térmica operacional. Deslizar os pneus sob carga de 5G superaquecerá o composto, destruindo a borracha em poucas voltas.
              </p>

              {/* Tires Specs details */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">FRONT WHEEL RADIAL</span>
                  <span className="text-white font-bold">305/670-13 RADIAL SLICK</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">REAR WHEEL RADIAL</span>
                  <span className="text-rb-yellow font-bold">405/670-13 EXTREME SLICK</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 6 — Pit Stop Symphony (Pit Stop em 1.8s) */}
        <div
          id="section-pitstop"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-end"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 text-right flex flex-col items-end interactive-hover-glow-yellow">
            <div className="slanted-content flex flex-col items-end w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-yellow uppercase font-black mb-3 font-syncopate">
                PERFORMANCE LOGISTICA // PIT STOP CREW
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>CREW_MEMBERS // 22_MECHANICS</span>
                <span>WORLD_RECORD // 1.82_SECONDS_OK</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-white skew-x-[-8deg]">
                    SINFONIA EM
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-3xl sm:text-4xl md:text-5xl font-black italic uppercase text-rb-red skew-x-[-8deg] text-neon-glow-red">
                    1.8 SEGUNDOS.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora max-w-lg">
                Vencer campeonatos exige excelência fora das retas. O pit stop é um balé sincronizado de alta velocidade. Vinte e dois 
                mecânicos trabalham em perfeita coordenação neuromuscular. Em menos de dois segundos, o carro é suspenso, os quatro pneus 
                críticos são substituídos e o monoposto é ejetado de volta à pista. Qualquer erro milimétrico custa a vitória.
              </p>

              {/* Pit stop data table specs */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 w-full text-right font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">PNEUMATIC GUN SPEED</span>
                  <span className="text-white font-bold">10000 RPM DRIVE SYSTEM</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">PIT LANE RELEASE SIGNAL</span>
                  <span className="text-rb-red font-bold">AUTOMATED HUD LED GREEN LINK</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 7 — Monocoque Carbon (Chassis Indestrutível) */}
        <div
          id="section-championship"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-8 md:px-14 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid relative transition-all duration-300 interactive-hover-glow">
            <div className="slanted-content">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                FUSELAGEM ESTRUTURAL // MONOCOQUE FIBRA CARBONO
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>MATERIAL // EXP_MIL_AERO_CARBON</span>
                <span>SAFETY_CELL // HALO_TITANIUM_20G_OK</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-6">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-white skew-x-[-8deg]">
                    MILISSEGUNDOS
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-6xl font-black italic uppercase text-rb-yellow skew-x-[-8deg] text-neon-glow-yellow">
                    IMPORTAM.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11px] md:text-[12px] text-rb-silver/80 leading-relaxed font-light font-sora pr-2">
                O cockpit do piloto é envolto em carbono balístico estrutural. Sob o compósito leve esconde-se a célula de sobrevivência 
                indestrutível capaz de suportar impactos frontais e desacelerações de mais de 20G. O anel protetor de titânio (HALO) acima da 
                cabeça do piloto é projetado para desviar e suportar o peso de um caminhão inteiro de carga sem colapsar a estrutura física.
              </p>

              {/* Structural specs details */}
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/5 pt-6 font-mono text-[8.5px]">
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">MONOCOQUE CORE MATERIAL</span>
                  <span className="text-white font-bold">HONEYCOMB KEVLAR INTEGRATED</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white/30 uppercase tracking-widest">HALO TENSILE STRENGTH</span>
                  <span className="text-rb-yellow font-bold">125 KILONEWTONS RESISTANCE</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 8 — Outro / Final CTA (Asas ao Impossível) */}
        <div
          id="section-cta"
          className="min-h-screen flex items-center px-6 md:px-24 select-none relative z-10 w-full justify-center"
        >
          <div className="slanted-container clip-aero-wing border border-white/5 glass-panel px-10 md:px-16 py-10 md:py-14 rounded-lg shadow-2xl max-w-2xl bg-cad-grid text-center flex flex-col items-center relative transition-all duration-300 interactive-hover-glow">
            <div className="slanted-content flex flex-col items-center w-full">
              <p className="category-tag text-[9px] tracking-[0.45em] text-rb-red uppercase font-black mb-3 font-syncopate">
                CONCLUINDO RODA DE DADOS DE CIRCUITO
              </p>
              
              <div className="flex justify-between items-center text-[8px] text-white/20 font-mono tracking-widest mb-6 pb-2.5 border-b border-white/5 w-full">
                <span>CONNECTED // TOTAL_DUMP_COMPLETE</span>
                <span>SYSTEMS // STANDBY_LOCK</span>
              </div>
              
              <h2 className="leading-[0.85] tracking-tighter mb-4">
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-7xl font-black italic uppercase text-white skew-x-[-8deg] text-neon-glow-red">
                    ASAS AO
                  </span>
                </span>
                <span className="overflow-hidden block py-1">
                  <span className="title-line block font-syncopate text-4xl sm:text-5xl md:text-7xl font-black italic uppercase text-rb-yellow skew-x-[-8deg] text-neon-glow-yellow">
                    IMPOSSÍVEL.
                  </span>
                </span>
              </h2>

              <p className="body-text text-[11.5px] md:text-[12.5px] text-rb-silver/80 leading-relaxed font-light font-sora max-w-md mb-8">
                Força G. Telemetria molecular. Velocidade de fluxo laminar. O RB20 foi concebido sem concessões ou desculpas. 
                Agora que você pilotou pelo vórtice aerodinâmico da Red Bull Racing, sinta a mesma energia implacável em sua mente.
              </p>

              {/* Call to action button */}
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
        <div className="h-[40vh] w-full flex flex-col justify-end items-center pb-12 opacity-30 select-none pointer-events-none">
          <p className="text-[7.5px] font-mono tracking-widest text-white/50">ORACLE RED BULL RACING F1 WEBGL SCI-FI PORTAL v2.1</p>
          <p className="text-[7px] font-mono tracking-widest text-white/30 uppercase mt-1">DEVELOPED FOR MAX SPEED // ADRIAN NEWEY APPROVED</p>
        </div>

      </div>
    </>
  );
}
