import { useGLTF } from "@react-three/drei";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Avatar({ visemes, audio }) {
  const { scene } = useGLTF("/newA.glb"); // your model path
  const meshRef = useRef();

  // find face mesh
  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && child.morphTargetDictionary) {
        meshRef.current = child;
      }
    });
  }, [scene]);

  // viseme mapping
  const visemeMap = {
    p: "viseme_PP",
    b: "viseme_PP",
    m: "viseme_PP",
    f: "viseme_FF",
    v: "viseme_FF",
    t: "viseme_TT",
    d: "viseme_TT",
    a: "viseme_AA",
    e: "viseme_EE",
    o: "viseme_OO",
    u: "viseme_UU",
    silence: "viseme_sil"
  };

  // apply viseme
  const applyViseme = (viseme) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const morphName = visemeMap[viseme];
    if (!morphName) return;

    const index = mesh.morphTargetDictionary[morphName];
    if (index === undefined) return;

    // smooth reset
    mesh.morphTargetInfluences.forEach((_, i) => {
      mesh.morphTargetInfluences[i] *= 0.3;
    });

    // activate viseme
    mesh.morphTargetInfluences[index] = THREE.MathUtils.lerp(
      mesh.morphTargetInfluences[index],
      1,
      0.6
    );
  };

  // play lip sync
  useEffect(() => {
    if (!visemes || !audio || !meshRef.current) return;

    let index = 0;
    const startTime = Date.now();

    audio.play();

    const interval = setInterval(() => {
      const currentTime = Date.now() - startTime;

      while (
        index < visemes.length &&
        visemes[index].time <= currentTime
      ) {
        applyViseme(visemes[index].value);
        index++;
      }

      if (index >= visemes.length) {
        clearInterval(interval);
      }
    }, 16);

    return () => clearInterval(interval);
  }, [visemes, audio]);

  return <primitive object={scene} scale={2} position={[0, -1.5, 0]} />;
}