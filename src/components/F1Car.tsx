"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { scroll } from "./Scene3D";

interface F1CarProps {
  renderMode?: "metallic" | "hologram" | "thermal";
  drsOpen?: boolean;
}

export default function F1Car({
  renderMode = "metallic",
  drsOpen = false,
}: F1CarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const drsMeshes = useRef<THREE.Object3D[]>([]);
  const originalMaterials = useRef<Map<string, THREE.Material | THREE.Material[]>>(new Map());
  const originalTransforms = useRef<Map<string, { rotation: THREE.Euler; position: THREE.Vector3 }>>(new Map());
  
  const { scene: originalScene } = useGLTF("/models/redbull/scene.gltf");

  // Clone the scene so we don't pollute the cached global asset
  const model = useMemo(() => {
    const obj = originalScene.clone();

    // Map to store mesh materials so we can swap them dynamically
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (mesh.material) {
          originalMaterials.current.set(mesh.uuid, mesh.material);
        }

        // Look for DRS (Rear Wing Flap) meshes
        // F1 cars in GLTF usually name these parts with wing, spoiler, drs, flap, rear_wing
        const nameLower = mesh.name.toLowerCase();
        const isRearWing = 
          nameLower.includes("wing") && 
          (nameLower.includes("rear") || nameLower.includes("flap") || nameLower.includes("spoiler") || nameLower.includes("drs"));
        
        // Secondary geometric backup: if Z is very rearward (< -0.8) and height is upper (> 0.45)
        const isGeometricRearWing = mesh.position.z < -0.8 && mesh.position.y > 0.45;

        if (isRearWing || isGeometricRearWing) {
          drsMeshes.current.push(mesh);
          originalTransforms.current.set(mesh.uuid, {
            rotation: mesh.rotation.clone(),
            position: mesh.position.clone()
          });
        }
      }
    });

    // Auto-scale and center the F1 car
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 4.2 / maxDim; // Fits to ~4.2 Three.js units
    obj.scale.setScalar(scale);

    obj.position.x = -center.x * scale;
    obj.position.y = -center.y * scale + (size.y * scale) / 2;
    obj.position.z = -center.z * scale;

    return obj;
  }, [originalScene]);

  // Handle renderMode switches (swapping materials cleanly)
  useEffect(() => {
    if (!model) return;

    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const origMat = originalMaterials.current.get(mesh.uuid);
        if (!origMat) return;

        if (renderMode === "metallic") {
          // Standard gorgeous high-contrast PBR reflections
          mesh.material = origMat;
          
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 2.5; // High HDRI reflections
              mat.wireframe = false;
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.blending = THREE.NormalBlending;
              
              if (mat.name.toLowerCase().includes("chrome") || mat.name.toLowerCase().includes("metal")) {
                mat.metalness = 1.0;
                mat.roughness = 0.04;
              } else if (mat.name.toLowerCase().includes("carbon") || mat.name.toLowerCase().includes("chassis")) {
                mat.roughness = 0.15;
                mat.metalness = 0.82;
              } else {
                mat.roughness = Math.min(mat.roughness, 0.28);
                mat.metalness = Math.max(mat.metalness, 0.5);
              }
              mat.needsUpdate = true;
            }
          });
        } 
        else if (renderMode === "hologram") {
          // Technical holographic grid wireframe
          const isRed = mesh.name.toLowerCase().includes("body") || mesh.name.toLowerCase().includes("chassis");
          
          mesh.material = new THREE.MeshBasicMaterial({
            color: isRed ? "#f30031" : "#ffc906",
            wireframe: true,
            transparent: true,
            opacity: 0.38,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
        } 
        else if (renderMode === "thermal") {
          // Procedural Aerodynamic Laminar Drag Heat Map
          // Nose and cockpit get high drag (orange/red), belly gets blue, rear wing gets warm yellow
          // We can calculate this procedurally based on vertex coordinates inside a custom shader or material properties
          
          // Let's inspect the mesh's physical Z coordinates to color them
          const zPos = mesh.position.z;
          const isFront = zPos > 0.8;
          const isRear = zPos < -0.8;
          
          const thermalColor = new THREE.Color();
          if (isFront) {
            thermalColor.set("#f30031"); // Aggressive drag nose (Red)
          } else if (isRear) {
            thermalColor.set("#ff9900"); // Rear turbulence wing (Orange-yellow)
          } else {
            // Laminar streamline flow on belly/sides (Deep Electric Blue/Cyan)
            thermalColor.set(mesh.name.toLowerCase().includes("wheel") ? "#0e3d7a" : "#00f3ff");
          }

          mesh.material = new THREE.MeshStandardMaterial({
            color: thermalColor,
            metalness: 0.9,
            roughness: 0.1,
            emissive: thermalColor.clone().multiplyScalar(0.35),
            wireframe: false,
          });
        }
      }
    });
  }, [model, renderMode]);

  // DRS Opening and Cornering animations in useFrame
  useFrame((state, delta) => {
    if (groupRef.current && model) {
      const elapsed = state.clock.getElapsedTime();
      
      // Target roll and pitch cornering banking based on scroll trajectory progress
      const targetRoll = Math.sin(scroll.progress * Math.PI * 2.0) * 0.14;
      const targetPitch = Math.cos(scroll.progress * Math.PI * 3.5) * 0.05;

      // Smooth interpolation using frame rate independent dampening
      const lerpSpeed = 1 - Math.pow(0.005, delta);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRoll, lerpSpeed);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetPitch, lerpSpeed);
      
      // Micro engine rumble breathing vibration
      groupRef.current.position.y = Math.sin(elapsed * 0.55) * 0.012;

      // PHYSICAL DRS WING ACTIVATION
      // Rotate the rear wing flap upward to "open" the drag reduction system
      drsMeshes.current.forEach((wingPart) => {
        const transforms = originalTransforms.current.get(wingPart.uuid);
        if (!transforms) return;

        if (drsOpen) {
          // Open DRS: rotate wing flap flatter (less drag, e.g. rotate around X axis)
          // Shifting rotation.x smoothly
          wingPart.rotation.x = THREE.MathUtils.lerp(wingPart.rotation.x, -0.65, 0.16);
          wingPart.position.y = THREE.MathUtils.lerp(wingPart.position.y, transforms.position.y + 0.08, 0.16);
        } else {
          // Closed DRS: return to original wind tunnel drag position
          wingPart.rotation.x = THREE.MathUtils.lerp(wingPart.rotation.x, transforms.rotation.x, 0.16);
          wingPart.position.y = THREE.MathUtils.lerp(wingPart.position.y, transforms.position.y, 0.16);
        }
      });
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={model} />
    </group>
  );
}

// Preload the gltf asset for instant cache hits
useGLTF.preload("/models/redbull/scene.gltf");
