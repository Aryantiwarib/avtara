// import { useRef, useEffect, useState } from "react";
// import { useFrame } from "@react-three/fiber";
// import { useGLTF, useAnimations } from "@react-three/drei";
// import * as THREE from "three";

// export default function Avatar({ isTalking, smile = 0 }) {
//   const group = useRef();
//   const faceMeshes = useRef([]);
//   const bones = useRef({});
//   const blinkTimer = useRef(0);
//   const talkTimer = useRef(0);
//   const mouthOpenValue = useRef(0);

//   // Animation states
//   const [animState, setAnimState] = useState('idle'); // 'idle', 'namaste'

//   // Load avatar model and animations
//   const { scene: avatar } = useGLTF("/newA.glb");
//   const { animations: idleAnims } = useGLTF("/idealANIMATION.glb");
//   const { animations: namasteAnims } = useGLTF("/praying.glb");

//   // Combine all animations for the mixer
//   const allAnimations = [...idleAnims, ...namasteAnims];
//   const { actions, mixer } = useAnimations(allAnimations, avatar);

//   // Helper to get animation clip by name (case-insensitive)
//   const findClip = (animations, name) => {
//     return animations.find(a => a.name.toLowerCase().includes(name.toLowerCase()));
//   };

//   // Start idle animation immediately after mixer is ready
//   useEffect(() => {
//     if (!mixer || !idleAnims.length) return;

//     const idleClip = findClip(idleAnims, 'idle') || idleAnims[0];
//     if (idleClip) {
//       const idleAction = mixer.clipAction(idleClip, avatar);
//       idleAction.reset().fadeIn(0.5).play();
//     }
//   }, [mixer, idleAnims, avatar]);

//   // Trigger namaste after 3 seconds
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setAnimState('namaste');
//     }, 3000);
//     return () => clearTimeout(timer);
//   }, []);

//   // Handle animation state changes
//   useEffect(() => {
//     if (!mixer || !idleAnims.length || !namasteAnims.length) return;

//     // Stop all current actions
//     Object.values(actions).forEach(action => action?.stop());

//     if (animState === 'idle') {
//       const idleClip = findClip(idleAnims, 'idle') || idleAnims[0];
//       if (idleClip) {
//         const idleAction = mixer.clipAction(idleClip, avatar);
//         idleAction.reset().fadeIn(0.5).play();
//       }
//     } else if (animState === 'namaste') {
//       const namasteClip = findClip(namasteAnims, 'namaste') || namasteAnims[0];
//       if (namasteClip) {
//         const namasteAction = mixer.clipAction(namasteClip, avatar);
//         // Make the namaste slower (0.7x speed)
//         namasteAction.timeScale = 0.7;
//         namasteAction.reset().fadeIn(0.5).setLoop(THREE.LoopOnce, 1).play();
//         namasteAction.clampWhenFinished = true;

//         // When namaste finishes, switch back to idle
//         const onFinished = (e) => {
//           if (e.action === namasteAction) {
//             mixer.removeEventListener('finished', onFinished);
//             setAnimState('idle');
//           }
//         };
//         mixer.addEventListener('finished', onFinished);
//         return () => mixer.removeEventListener('finished', onFinished);
//       } else {
//         // Fallback to idle if no namaste clip found
//         setAnimState('idle');
//       }
//     }
//   }, [animState, mixer, idleAnims, namasteAnims, avatar, actions]);

//   // Center avatar
//   useEffect(() => {
//     const box = new THREE.Box3().setFromObject(avatar);
//     const center = new THREE.Vector3();
//     box.getCenter(center);
//     avatar.position.sub(center);
//   }, [avatar]);

//   // Collect face meshes with morph targets
//   useEffect(() => {
//     const meshes = [];
//     avatar.traverse((o) => {
//       if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
//     });
//     faceMeshes.current = meshes;
//   }, [avatar]);

//   // Collect bones for future use
//   useEffect(() => {
//     avatar.traverse((obj) => {
//       if (obj.isBone) bones.current[obj.name] = obj;
//     });
//   }, [avatar]);

//   // Animation loop for facial expressions
//   useFrame((_, delta) => {
//     if (mixer) mixer.update(delta);

//     if (isTalking) {
//       talkTimer.current += delta * 15;
//       mouthOpenValue.current = 0.2 + 0.5 * Math.abs(Math.sin(talkTimer.current));
//     } else {
//       mouthOpenValue.current = 0;
//       talkTimer.current = 0;
//     }

//     blinkTimer.current += delta;
//     const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

//     faceMeshes.current.forEach((mesh) => {
//       const dict = mesh.morphTargetDictionary;
//       const influences = mesh.morphTargetInfluences;

//       const jawIdx = dict.jawOpen ?? dict.mouthOpen;
//       if (jawIdx !== undefined) influences[jawIdx] = mouthOpenValue.current;

//       const smileIdx = dict.mouthSmile ?? dict.mouthSmileLeft ?? dict.mouthSmileRight;
//       if (smileIdx !== undefined) influences[smileIdx] = smile;

//       const eyeLIdx = dict.eyeBlinkLeft ?? dict.eyeBlink_L;
//       const eyeRIdx = dict.eyeBlinkRight ?? dict.eyeBlink_R;
//       if (eyeLIdx !== undefined) influences[eyeLIdx] = blink;
//       if (eyeRIdx !== undefined) influences[eyeRIdx] = blink;
//     });
//   });

//   return (
//     <group ref={group} scale={[2.6, 2.6, 2.6]}>
//       <primitive object={avatar} />
//     </group>
//   );
// }









/////////// with out namaste 

import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

export default function Avatar({ isTalking, audioLevel = 0, smile = 0 }) {
  const group = useRef();
  const faceMeshes = useRef([]);
  const blinkTimer = useRef(0);
  const talkTimer = useRef(0);
  const mouthOpenValue = useRef(0);

  const { scene: avatar } = useGLTF("/newA.glb");
  const { animations } = useGLTF("/idealANIMATION.glb");

  const { mixer } = useAnimations(animations, avatar);

  // ▶️ Play idle animation
  useEffect(() => {
    if (!mixer || !animations.length) return;

    const idleAction = mixer.clipAction(animations[0], avatar);
    idleAction.reset().fadeIn(0.5).play();
  }, [mixer, animations, avatar]);

  // 📍 Center avatar
  useEffect(() => {
    const box = new THREE.Box3().setFromObject(avatar);
    const center = new THREE.Vector3();
    box.getCenter(center);
    avatar.position.sub(center);
  }, [avatar]);

  // 🎭 Collect morph meshes
  useEffect(() => {
    const meshes = [];
    avatar.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
    });
    faceMeshes.current = meshes;
  }, [avatar]);

  // 🔄 Animation loop
  useFrame((_, delta) => {
    if (mixer) mixer.update(delta);

    // 🗣️ Lip sync (fake but smooth)
    if (isTalking) {
  // 🔥 Smooth audio-driven movement
  const smooth = THREE.MathUtils.lerp(
    mouthOpenValue.current,
    audioLevel * 1.2, // amplify
    0.4
  );

  mouthOpenValue.current = smooth;
} else {
  mouthOpenValue.current = 0;
}

    // 👁️ Blink
    blinkTimer.current += delta;
    const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

    faceMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (!dict || !influences) return;

      // 👄 Mouth (robust mapping)
      const jawIdx =
        dict.jawOpen ??
        dict.mouthOpen ??
        dict.viseme_aa ??
        dict.viseme_A ??
        dict.open;

      if (jawIdx !== undefined) {
        influences[jawIdx] = mouthOpenValue.current;
      }

      // 🙂 Smile
      const smileIdx =
        dict.mouthSmile ??
        dict.mouthSmileLeft ??
        dict.mouthSmileRight;

      if (smileIdx !== undefined) {
        influences[smileIdx] = smile;
      }

      // 👁️ Eyes
      const eyeLIdx = dict.eyeBlinkLeft ?? dict.eyeBlink_L;
      const eyeRIdx = dict.eyeBlinkRight ?? dict.eyeBlink_R;

      if (eyeLIdx !== undefined) influences[eyeLIdx] = blink;
      if (eyeRIdx !== undefined) influences[eyeRIdx] = blink;
    });
  });

  return (
    <group ref={group} scale={[2.6, 2.6, 2.6]}>
      <primitive object={avatar} />
    </group>
  );
}