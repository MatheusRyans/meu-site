"use client";

import { EffectComposer, Bloom, ChromaticAberration } from "@react-three/postprocessing";
import * as THREE from "three";

const OFFSET = new THREE.Vector2(0.0007, 0.0005);

/** Pós-processamento do retrato: o glow do anel e uma leve aberração nas bordas. */
export default function PortraitEffects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.2} radius={0.7} />
      <ChromaticAberration offset={OFFSET} radialModulation modulationOffset={0.35} />
    </EffectComposer>
  );
}
