"use client";

import { useRef, useEffect, useState, useMemo, Suspense } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Environment, ContactShadows, Grid } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import F1Car from "./F1Car";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/* ================================================================== */
/*  Scroll state & Speed telemetry — shared for physics & camera shake*/
/* ================================================================== */
export const scroll = { progress: 0 };
export const scrollSpeed = { current: 0 };
export const lastScrollProgress = { current: 0 };

/* ================================================================== */
/*  Camera path — CatmullRom spline for buttery smooth orbiting       */
/* ================================================================== */
const CAMERA_POSITIONS = [
  new THREE.Vector3(1.3, 0.35, 2.2),   // 0% — Front-right wheel close-up
  new THREE.Vector3(3.8, 1.6, 3.5),    // 20% — Front 3/4 reveal
  new THREE.Vector3(4.5, 0.8, 0),      // 40% — Low side profile
  new THREE.Vector3(2.8, 1.8, -3.8),   // 60% — Elevated rear 3/4
  new THREE.Vector3(-3.5, 2.2, -1.5),  // 80% — Opposite side dramatic
  new THREE.Vector3(-2.5, 1.4, 3.2),   // 100% — Return to front hero
];

const LOOK_TARGETS = [
  new THREE.Vector3(0.8, 0.15, 1.7),   // staring at front-right wheel
  new THREE.Vector3(0, 0.2, 0),         // center of chassis
  new THREE.Vector3(0, 0.2, 0),
  new THREE.Vector3(0, 0.25, 0),
  new THREE.Vector3(0, 0.15, 0),
  new THREE.Vector3(0, 0.2, 0.5),
];

/* ================================================================== */
/*  Easing Function — Power4.easeInOut for weight & mechanical inertia*/
/* ================================================================== */
function easeInOutPower4(x: number): number {
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

/* ================================================================== */
/*  Camera Rig — supports scroll spline and manual CAD viewport overrides*/
/* ================================================================== */
interface CameraRigProps {
  cameraAngle: "scroll" | "cockpit" | "wheel" | "rear" | "helicopter";
}

function CameraRig({ cameraAngle }: CameraRigProps) {
  const [posCurve, lookCurve] = useMemo(() => {
    const pc = new THREE.CatmullRomCurve3(CAMERA_POSITIONS, false, "catmullrom", 0.35);
    const lc = new THREE.CatmullRomCurve3(LOOK_TARGETS, false, "catmullrom", 0.35);
    return [pc, lc];
  }, []);

  const lerpedProgress = useRef(0);
  const currentLook = useRef(new THREE.Vector3(0.8, 0.15, 1.7));
  const currentPos = useRef(new THREE.Vector3(1.3, 0.35, 2.2));

  // Preset values for CAD viewport angles
  const presets = useMemo(() => ({
    cockpit: { pos: new THREE.Vector3(0, 0.58, 0.3), look: new THREE.Vector3(0, 0.42, 2.5) },
    wheel: { pos: new THREE.Vector3(1.5, 0.22, 1.1), look: new THREE.Vector3(0.72, 0.15, 1.1) },
    rear: { pos: new THREE.Vector3(0, 0.65, -3.2), look: new THREE.Vector3(0, 0.22, -0.4) },
    helicopter: { pos: new THREE.Vector3(-1.8, 4.5, 3.8), look: new THREE.Vector3(0, 0.2, 0) },
  }), []);

  useFrame((state, delta) => {
    if (delta <= 0) return;
    const { camera, gl } = state;

    // Elegant mechanical lag
    const lerpSpeed = 1 - Math.pow(0.015, delta);
    lerpedProgress.current += (scroll.progress - lerpedProgress.current) * lerpSpeed;

    // Calculate instantaneous scroll speed for telemetry & particles
    const instantSpeed = Math.abs(scroll.progress - lastScrollProgress.current) / delta;
    scrollSpeed.current += (instantSpeed - scrollSpeed.current) * 0.12; // smooth speedometer
    lastScrollProgress.current = scroll.progress;

    const t = Math.max(0, Math.min(1, lerpedProgress.current));
    const easedT = easeInOutPower4(t);

    let targetPos = new THREE.Vector3();
    let targetLook = new THREE.Vector3();

    // Alternate between scrolling path spline and manual engineering overviews
    if (cameraAngle === "scroll") {
      targetPos.copy(posCurve.getPoint(easedT));
      targetLook.copy(lookCurve.getPoint(easedT));
    } else {
      const preset = presets[cameraAngle];
      targetPos.copy(preset.pos);
      targetLook.copy(preset.look);
    }

    // Smoothly transition between coordinates via vector LERPs
    currentPos.current.lerp(targetPos, lerpSpeed);
    currentLook.current.lerp(targetLook, lerpSpeed);

    // Apply baseline camera positioning
    camera.position.copy(currentPos.current);

    // DYNAMIC G-FORCE FOV COMPRESSION & EXPOSURE FLASH
    // FOV compresses under speed (G-Force zoom), exposure flashes on fast movement
    const speed = scrollSpeed.current;
    const fovCompress = Math.min(5.5, speed * 2.2);
    const exposureFlash = Math.min(0.3, speed * 0.08);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 48 - fovCompress;
      camera.updateProjectionMatrix();
    }
    
    gl.toneMappingExposure = 1.05 + exposureFlash;

    // DYNAMIC ENGINE TREMOR / CAMERA SHAKE REACTING TO SCROLL VELOCITY
    // High-frequency vibration simulating F1 V6 turbo engine roaring past
    const shakeIntensity = Math.min(0.09, speed * 0.055);
    if (shakeIntensity > 0.001) {
      camera.position.x += (Math.random() - 0.5) * shakeIntensity;
      camera.position.y += (Math.random() - 0.5) * shakeIntensity;
      camera.position.z += (Math.random() - 0.5) * shakeIntensity;
    }

    camera.lookAt(currentLook.current);
  });

  return null;
}

/* ================================================================== */
/*  Ground Plane — dark highly reflective tarmac                       */
/* ================================================================== */
function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[120, 120]} />
      <meshStandardMaterial
        color="#030814"
        metalness={0.96}
        roughness={0.08}
      />
    </mesh>
  );
}

/* ================================================================== */
/*  Race Track Neon Lines — glowing racetrack bounds & grids           */
/* ================================================================== */
function RaceTrackLines() {
  return (
    <>
      {/* Left glowing red track boundary */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.4, 0.015, 0]}>
        <planeGeometry args={[0.08, 40]} />
        <meshBasicMaterial color="#f30031" transparent opacity={0.9} />
      </mesh>
      {/* Right glowing yellow track boundary */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.4, 0.015, 0]}>
        <planeGeometry args={[0.08, 40]} />
        <meshBasicMaterial color="#ffc906" transparent opacity={0.9} />
      </mesh>

      {/* Racetrack center checkered ticks under the car */}
      {[-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10].map((zVal, idx) => (
        <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, zVal]}>
          <planeGeometry args={[4.8, 0.03]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
        </mesh>
      ))}
    </>
  );
}

/* ================================================================== */
/*  Wind Tunnel Rib Rings — giant glowing rings wrapping the tunnel    */
/* ================================================================== */
interface WindTunnelRingsProps {
  active: boolean;
}

function WindTunnelRings({ active }: WindTunnelRingsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringCount = 5;

  // Track position offsets for sliding effect in Z axis
  const ringZPositions = useMemo(() => {
    return Array.from({ length: ringCount }).map((_, i) => ({
      z: -12 + (i * 6),
      color: i % 2 === 0 ? "#f30031" : "#ffc906"
    }));
  }, []);

  useFrame((_state, delta) => {
    if (!groupRef.current || !active) return;

    // Speed of tunnel rings tracks current scroll velocity
    const speedFactor = 5.0 + Math.min(25.0, scrollSpeed.current * 12.0);

    groupRef.current.children.forEach((child, idx) => {
      const pos = ringZPositions[idx];
      pos.z -= speedFactor * delta;

      // Wrap rings back to the front
      if (pos.z < -15) {
        pos.z = 15;
      }
      child.position.z = pos.z;
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {ringZPositions.map((ring, idx) => (
        <mesh key={idx} position={[0, 0.9, ring.z]} rotation={[0, 0, 0]}>
          <torusGeometry args={[3.2, 0.012, 16, 64]} />
          <meshBasicMaterial 
            color={ring.color} 
            transparent 
            opacity={0.35} 
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ================================================================== */
/*  Grid Scanning Projector Lasers                                     */
/* ================================================================== */
interface GridProjectorsProps {
  active: boolean;
}

function GridProjectors({ active }: GridProjectorsProps) {
  const laserRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!laserRef.current || !active) return;
    const elapsed = state.clock.getElapsedTime();
    // Slide horizontal laser scanning mesh back and forth over chassis
    laserRef.current.position.z = Math.sin(elapsed * 0.8) * 2.8;
  });

  if (!active) return null;

  return (
    <group>
      {/* Moving green/cyan diagnostic laser scanner */}
      <mesh ref={laserRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[4.2, 0.05]} />
        <meshBasicMaterial 
          color="#00f3ff" 
          transparent 
          opacity={0.8} 
          blending={THREE.AdditiveBlending} 
          side={THREE.DoubleSide} 
        />
      </mesh>
      {/* Outer bounding projector lines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[5.2, 8]} />
        <meshBasicMaterial color="#0e1d35" transparent opacity={0.12} wireframe />
      </mesh>
    </group>
  );
}

/* ================================================================== */
/*  Aero Streamlines — Curving aerodynamic wind tunnel streamlines    */
/* ================================================================== */
interface StreamlinesProps {
  count?: number;
  windSpeedMultiplier?: number;
}

function AeroStreamlines({ count = 180, windSpeedMultiplier = 1.0 }: StreamlinesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, velocities, initialY, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const initY = new Float32Array(count);
    const col = new Float32Array(count * 3);
    
    const cyan = new THREE.Color("#00f3ff");
    const yellow = new THREE.Color("#ffc906");
    const red = new THREE.Color("#f30031");

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 4.4;     // X spread
      initY[i] = Math.random() * 1.5 + 0.05;         // Base Y height
      pos[i * 3 + 1] = initY[i];
      pos[i * 3 + 2] = (Math.random() - 0.5) * 16;   // Z spread

      vel[i * 3] = 0;
      vel[i * 3 + 1] = 0;
      // High baseline speed (18 to 35 units/sec)
      vel[i * 3 + 2] = -(Math.random() * 15 + 20); 

      // Streamline heat color map (nose cyan, side pods yellow, tyres/exhaust red)
      const blendColor = Math.abs(pos[i * 3]) < 0.6 ? cyan : Math.abs(pos[i * 3]) < 1.4 ? yellow : red;
      col[i * 3] = blendColor.r;
      col[i * 3 + 1] = blendColor.g;
      col[i * 3 + 2] = blendColor.b;
    }
    return [pos, vel, initY, col];
  }, [count]);

  useFrame((_state, delta) => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;

    const scrollMod = 1.0 + Math.min(3.0, scrollSpeed.current * 1.5);
    const windSpeed = windSpeedMultiplier * scrollMod;

    for (let i = 0; i < count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i) + velocities[i * 3 + 2] * windSpeed * delta;

      // Wrap back to the front of tunnel
      if (z < -8) {
        z = 8;
        x = (Math.random() - 0.5) * 4.4;
        y = initialY[i];
      }

      // Aerodynamic laminar wing drag curve simulation
      // Car centers around Z: [-2.2, 2.2], peak cockpit Y: 0.95 at Z: 0.0
      if (z > -2.2 && z < 2.2) {
        const distToCenter = Math.abs(z);
        const liftFactor = Math.cos((distToCenter / 2.2) * Math.PI / 2);
        
        if (initialY[i] < 0.95) {
          y = initialY[i] + liftFactor * (0.95 - initialY[i] * 0.42);
        }
      } else {
        // Return smoothly to base height
        y = y + (initialY[i] - y) * 0.14;
      }

      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={0.038}
        sizeAttenuation={true}
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ================================================================== */
/*  Titanium Skid Sparks — ejecting sparks from the skid block        */
/* ================================================================== */
interface SparksProps {
  count?: number;
  densityMultiplier?: number;
}

function TitaniumSparks({ count = 280, densityMultiplier = 1.0 }: SparksProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, velocities, ages, maxAges] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const ageArr = new Float32Array(count);
    const maxAgeArr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      ageArr[i] = 9999; // mark inactive initially
    }
    return [pos, vel, ageArr, maxAgeArr];
  }, [count]);

  useFrame((_state, delta) => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;

    // Sparks intensity scales dynamically with scroll speed!
    const scrollFactor = 1.0 + Math.min(4.5, scrollSpeed.current * 2.0);
    const sparkDensity = densityMultiplier * scrollFactor;

    for (let i = 0; i < count; i++) {
      ages[i] += delta;

      if (ages[i] >= maxAges[i]) {
        // Only emit if density permits or user is scrolling
        if (Math.random() < 0.15 * sparkDensity) {
          ages[i] = 0;
          maxAges[i] = Math.random() * 0.38 + 0.12; // lifespan

          // Emit from titanium skid plate underneath F1 chassis (Z: -0.6 to 0.8)
          posAttr.setXYZ(
            i,
            (Math.random() - 0.5) * 0.18,
            0.015,
            (Math.random() - 0.5) * 1.2
          );

          // Eject backwards violently
          velocities[i * 3] = (Math.random() - 0.5) * 2.8 * sparkDensity;
          velocities[i * 3 + 1] = (Math.random() * 2.4 + 0.8) * sparkDensity;
          velocities[i * 3 + 2] = -(Math.random() * 12 + 18) * sparkDensity;
        }
      } else {
        let x = posAttr.getX(i) + velocities[i * 3] * delta;
        let y = posAttr.getY(i) + velocities[i * 3 + 1] * delta;
        let z = posAttr.getZ(i) + velocities[i * 3 + 2] * delta;

        // Apply drag gravity on sparks
        velocities[i * 3 + 1] -= 9.8 * delta;

        // Bounce mechanics on ground pavement
        if (y < 0.01) {
          y = 0.01;
          velocities[i * 3 + 1] = -velocities[i * 3 + 1] * 0.42; // damping bounce
        }

        posAttr.setXYZ(i, x, y, z);
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ff5e00"
        size={0.046}
        sizeAttenuation={true}
        transparent
        opacity={0.88}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ================================================================== */
/*  Tire Smoke Particles — smoke cloud puffing on heavy scroll        */
/* ================================================================== */
function TireSmokeParticles({ count = 80 }) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, velocities, ages, maxAges] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const ageArr = new Float32Array(count);
    const maxAgeArr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      ageArr[i] = 9999; // Dead
    }
    return [pos, vel, ageArr, maxAgeArr];
  }, [count]);

  useFrame((_state, delta) => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;

    const speed = scrollSpeed.current;
    // Emit smoke under sudden massive acceleration/deceleration spikes
    const triggerSmoke = speed > 2.5;

    for (let i = 0; i < count; i++) {
      ages[i] += delta;

      if (ages[i] >= maxAges[i]) {
        if (triggerSmoke && Math.random() < 0.12) {
          ages[i] = 0;
          maxAges[i] = Math.random() * 0.8 + 0.4; // longer drift life

          // Left or Right rear tyre positions
          const isLeft = Math.random() > 0.5;
          posAttr.setXYZ(
            i,
            isLeft ? -0.92 : 0.92,
            0.28,
            -1.25 // rear axle position
          );

          // Eject slowly outwards, upwards, and backwards
          velocities[i * 3] = (Math.random() - 0.5) * 0.8 + (isLeft ? -0.4 : 0.4);
          velocities[i * 3 + 1] = Math.random() * 0.6 + 0.2;
          velocities[i * 3 + 2] = -(Math.random() * 2.0 + 1.0);
        }
      } else {
        let x = posAttr.getX(i) + velocities[i * 3] * delta;
        let y = posAttr.getY(i) + velocities[i * 3 + 1] * delta;
        let z = posAttr.getZ(i) + velocities[i * 3 + 2] * delta;

        // Smoke dissipates and drifts upwards
        velocities[i * 3] *= 0.98;
        velocities[i * 3 + 1] *= 0.98;
        velocities[i * 3 + 2] *= 0.98;

        posAttr.setXYZ(i, x, y, z);
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#a1a1aa"
        size={0.16}
        sizeAttenuation={true}
        transparent
        opacity={0.15}
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </points>
  );
}

/* ================================================================== */
/*  Light Trails — high speed neon streaks on lateral bounds          */
/* ================================================================== */
function LightTrails({ count = 10 }) {
  const meshRef = useRef<THREE.Group>(null);
  
  const trails = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => {
      const isRed = i % 2 === 0;
      const x = isRed ? -4.2 : 4.2;
      const y = Math.random() * 1.8 + 0.15;
      const z = (Math.random() - 0.5) * 24;
      const speed = -(Math.random() * 22 + 32); // fast drift speed
      return { x, y, z, speed, isRed, scale: Math.random() * 5 + 3 };
    });
  }, [count]);

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.children.forEach((child, idx) => {
      const trail = trails[idx];
      trail.z += trail.speed * delta;
      if (trail.z < -18) {
        trail.z = 18;
      }
      child.position.z = trail.z;
    });
  });

  return (
    <group ref={meshRef}>
      {trails.map((t, idx) => (
        <mesh key={idx} position={[t.x, t.y, t.z]}>
          <boxGeometry args={[0.015, 0.015, t.scale]} />
          <meshBasicMaterial color={t.isRed ? "#f30031" : "#ffc906"} transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/* ================================================================== */
/*  Studio Circuit Lighting Rig                                        */
/* ================================================================== */
function LightingRig() {
  return (
    <>
      <ambientLight intensity={0.06} color="#0c1e35" />

      {/* KEY LIGHT — Top floodlight */}
      <spotLight
        position={[6, 12, 5]}
        angle={0.42}
        penumbra={0.65}
        intensity={260}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0001}
      />

      {/* FILL LIGHT — Cyber navy blue bounce */}
      <spotLight
        position={[-7, 8, -1]}
        angle={0.5}
        penumbra={0.8}
        intensity={90}
        color="#00f3ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0001}
      />

      {/* RIM LIGHT — Dramatic yellow highlight */}
      <spotLight
        position={[0, 6, -10]}
        angle={0.45}
        penumbra={0.75}
        intensity={150}
        color="#ffc906"
      />

      {/* BRANDING NEONS */}
      <pointLight position={[-4, 2, 3]} intensity={28} distance={12} color="#f30031" />
      <pointLight position={[3.5, 1.2, -3]} intensity={22} distance={10} color="#ffc906" />

      <pointLight position={[0, -0.6, 0]} intensity={10} color="#040a18" />
    </>
  );
}

/* ================================================================== */
/*  Main Scene3D Export                                                */
/* ================================================================== */
interface Scene3DProps {
  renderMode?: "metallic" | "hologram" | "thermal";
  drsOpen?: boolean;
  cameraAngle?: "scroll" | "cockpit" | "wheel" | "rear" | "helicopter";
  windTunnelActive?: boolean;
  laserScannerActive?: boolean;
  windSpeed?: number;
  sparksDensity?: number;
}

export default function Scene3D({
  renderMode = "metallic",
  drsOpen = false,
  cameraAngle = "scroll",
  windTunnelActive = true,
  laserScannerActive = true,
  windSpeed = 1.0,
  sparksDensity = 1.0,
}: Scene3DProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // GSAP ScrollTrigger binds page scrolling height to 0.0 -> 1.0 spline values
  useEffect(() => {
    if (!mounted) return;

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#scroll-container",
        start: "top top",
        end: "bottom bottom",
        scrub: 1.4, // Mechanical inertia dampening lag
        onUpdate: (self) => {
          scroll.progress = self.progress;
        },
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 w-full h-full z-0">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [1.3, 0.35, 2.2], fov: 48, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFShadowMap;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={["#040a18"]} />
        <fog attach="fog" args={["#040a18", 6, 26]} />

        <Suspense fallback={null}>
          <Environment preset="night" />
          
          <LightingRig />
          <CameraRig cameraAngle={cameraAngle} />
          
          {/* Floor ground drop shadows */}
          <ContactShadows
            position={[0, 0.015, 0]}
            opacity={0.88}
            scale={6.6}
            blur={1.65}
            far={1.4}
            resolution={512}
          />
          
          {/* Engineering laser floor grids */}
          <Grid
            position={[0, -0.01, 0]}
            args={[12.5, 12.5]}
            cellSize={0.5}
            cellThickness={0.8}
            cellColor="#0c1424"
            sectionSize={2.5}
            sectionThickness={1.2}
            sectionColor="#f30031"
            fadeDistance={25}
            infiniteGrid
          />

          {/* Core telemetrical centering calibration hoops */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[1.92, 1.94, 64]} />
            <meshBasicMaterial color="#ffc906" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[2.32, 2.33, 64]} />
            <meshBasicMaterial color="#f30031" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
          
          {/* Render 3D Car with current control overrides */}
          <F1Car renderMode={renderMode} drsOpen={drsOpen} />
          
          <Ground />
          <RaceTrackLines />
          
          {/* Custom volumetric particles and tunnels */}
          <WindTunnelRings active={windTunnelActive} />
          <GridProjectors active={laserScannerActive} />
          <AeroStreamlines count={180} windSpeedMultiplier={windSpeed} />
          <TitaniumSparks count={280} densityMultiplier={sparksDensity} />
          <TireSmokeParticles count={80} />
          <LightTrails count={10} />
          
          {/* High-fidelity Post processing neon bloom glow */}
          <EffectComposer>
            <Bloom
              luminanceThreshold={0.16}
              luminanceSmoothing={0.85}
              intensity={0.85}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
