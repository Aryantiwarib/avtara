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
  const mouthValue = useRef(0);

  const blinkValue = useRef(0);
  const blinkDirection = useRef(0);
  const nextBlinkTime = useRef(0);

  const headBone = useRef(null);

  const hasCentered = useRef(false); 

  const { scene: avatar } = useGLTF("/newA.glb");
  const { animations } = useGLTF("/idealANIMATION.glb");

  const { mixer } = useAnimations(animations, avatar);

  // =========================
  // ▶️ Idle animation
  useEffect(() => {
    if (!mixer || !animations.length) return;
    const idle = mixer.clipAction(animations[0], avatar);
    idle.reset().fadeIn(0.5).play();
  }, [mixer, animations, avatar]);

  // =========================
  // 📍 Center avatar
  // useEffect(() => {
  //   const box = new THREE.Box3().setFromObject(avatar);
  //   const center = new THREE.Vector3();
  //   box.getCenter(center);
  //   avatar.position.sub(center);
  // }, [avatar]);

  // =========================
  // 🎭 Collect morph meshes
  useEffect(() => {
    const meshes = [];

    avatar.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary) {
        meshes.push(o);

        // 🔥 DEBUG (runs once)
        console.log("Morph Targets:", o.morphTargetDictionary);
      }
    });

    faceMeshes.current = meshes;
  }, [avatar]);

  // =========================
  // 👀 Head tracking
  useEffect(() => {
    avatar.traverse((obj) => {
      if (
        obj.isBone &&
        (obj.name.toLowerCase().includes("head") ||
          obj.name.toLowerCase().includes("neck"))
      ) {
        headBone.current = obj;
      }
    });
  }, [avatar]);

  // =========================
  // 👁️ Blink timing
  useEffect(() => {
    nextBlinkTime.current = Math.random() * 2 + 1;
  }, []);

  // =========================
  // 🔄 LOOP
  useFrame((state, delta) => {
    if (mixer) mixer.update(delta);

    // =========================
    // 🗣️ SMART MOUTH CONTROL

if (isTalking) {
  // Amplify audioLevel more aggressively
  const amplified = Math.min(1, audioLevel * 2.5);
  // Ensure at least a little opening even on quiet sounds
  const minOpen = 0.2;
  const target = Math.max(minOpen, amplified);
  // Faster reaction
  mouthValue.current = THREE.MathUtils.lerp(mouthValue.current, target, 0.9);
} else {
  // Quick close
  mouthValue.current = THREE.MathUtils.lerp(mouthValue.current, 0, 0.7);
}

    // =========================
    // 👁️ BLINK
    const time = state.clock.elapsedTime;

    if (time > nextBlinkTime.current) {
      blinkDirection.current = 1;
      nextBlinkTime.current = time + Math.random() * 3 + 2;
    }

    if (blinkDirection.current === 1) {
      blinkValue.current += delta * 10;
      if (blinkValue.current >= 1) {
        blinkValue.current = 1;
        blinkDirection.current = -1;
      }
    } else if (blinkDirection.current === -1) {
      blinkValue.current -= delta * 10;
      if (blinkValue.current <= 0) {
        blinkValue.current = 0;
        blinkDirection.current = 0;
      }
    }

    const blink = Math.sin(blinkValue.current * Math.PI);

    // =========================
    // 👀 HEAD TRACKING
    if (headBone.current) {
      const target = new THREE.Vector3();
      state.camera.getWorldPosition(target);

      const current = headBone.current.getWorldPosition(new THREE.Vector3());

      const lookAtMatrix = new THREE.Matrix4();
      lookAtMatrix.lookAt(current, target, headBone.current.up);

      const targetQuat = new THREE.Quaternion().setFromRotationMatrix(
        lookAtMatrix
      );

      headBone.current.quaternion.slerp(targetQuat, 0.05);
    }

    // =========================
    // 🎯 APPLY MORPHS
    faceMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (!dict || !influences) return;

      // 🔥 AUTO DETECT MOUTH TARGET
      const mouthIndex =
        dict.jawOpen ??
        dict.mouthOpen ??
        dict.open ??
        dict.viseme_aa ??
        dict.AA ??
        dict.Open;

      if (mouthIndex !== undefined) {
        influences[mouthIndex] = mouthValue.current;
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
      const eyeLIdx =
        dict.eyeBlinkLeft ??
        dict.eyeBlink_L ??
        dict.Blink_L;

      const eyeRIdx =
        dict.eyeBlinkRight ??
        dict.eyeBlink_R ??
        dict.Blink_R;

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