// import { Canvas, useFrame } from "@react-three/fiber";
// import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
// import { Suspense, useEffect, useRef, useState } from "react";
// import * as THREE from "three";

// /* ---------- GLOBAL FACE STATE (simple + fast) ---------- */
// let mouthOpenValue = 0;
// let smileValue = 0;
// let talking = false;

// /* ------------------- AVATAR COMPONENT ------------------ */
// function Avatar({ avatarUrl, animUrl }) {
//   const group = useRef();
//   const faceMeshes = useRef([]);
//   const blinkTimer = useRef(0);
//   const talkTimer = useRef(0);

//   const { scene: avatar } = useGLTF(avatarUrl);
//   const anim = animUrl ? useGLTF(animUrl) : null;
//   const { actions, mixer } = useAnimations(anim?.animations || [], group);

//   /* center avatar */
//   useEffect(() => {
//     const box = new THREE.Box3().setFromObject(avatar);
//     const center = new THREE.Vector3();
//     box.getCenter(center);
//     avatar.position.sub(center);
//   }, [avatar]);

//   /* collect meshes with blendshapes */
//   useEffect(() => {
//     const meshes = [];
//     avatar.traverse((o) => {
//       if (o.isMesh && o.morphTargetDictionary) {
//         meshes.push(o);
//       }
//     });
//     faceMeshes.current = meshes;
//   }, [avatar]);

//   /* play idle animation if exists */
//   useEffect(() => {
//     if (actions && Object.keys(actions).length) {
//       Object.values(actions)[0].reset().fadeIn(0.4).play();
//     }
//   }, [actions]);

//   /* FRAME LOOP */
//   useFrame((_, delta) => {
//     mixer?.update(delta);

//     /* talking mouth */
//     if (talking) {
//       talkTimer.current += delta * 10;
//       mouthOpenValue = 0.25 + 0.45 * Math.abs(Math.sin(talkTimer.current));
//     }

//     /* blink */
//     blinkTimer.current += delta;
//     const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

//     /* apply blendshapes */
//     faceMeshes.current.forEach((mesh) => {
//       const d = mesh.morphTargetDictionary;
//       const i = mesh.morphTargetInfluences;

//       const jaw = d.jawOpen ?? d.mouthOpen;
//       if (jaw !== undefined) i[jaw] = mouthOpenValue;

//       const smile =
//         d.mouthSmile ??
//         d.mouthSmileLeft ??
//         d.mouthSmileRight;
//       if (smile !== undefined) i[smile] = smileValue;

//       const eyeL = d.eyeBlinkLeft ?? d.eyeBlink_L;
//       const eyeR = d.eyeBlinkRight ?? d.eyeBlink_R;
//       if (eyeL !== undefined) i[eyeL] = blink;
//       if (eyeR !== undefined) i[eyeR] = blink;
//     });
//   });

//   return (
//     <group ref={group} scale={[2.6, 2.6, 2.6]}>
//       <primitive object={avatar} />
//     </group>
//   );
// }

// /* ------------------- VIEWER + UI ------------------- */
// export default function AvatarViewer() {
//   const [, refresh] = useState(0);

//   return (
//     <>
//       <div className="fixed inset-0">
//         <Canvas camera={{ position: [0, 7, 6], fov: 30 }}>
//           <ambientLight intensity={1} />
//           <directionalLight position={[5, 5, 5]} intensity={1} />
//           <Suspense fallback={null}>
//             <Avatar avatarUrl="/newA.glb" animUrl="/new.glb" />
//           </Suspense>
//           <OrbitControls enablePan={false} enableZoom={false} />
//         </Canvas>
//       </div>

//       {/* CONTROLS */}
//       <div className="absolute bottom-5 left-5 space-x-2">
//         <button
//           onClick={() => {
//             talking = !talking;
//             refresh((n) => n + 1);
//           }}
//           className="px-4 py-2 bg-blue-600 text-white rounded"
//         >
//           {talking ? "🔇 Stop Talk" : "🗣 Talk"}
//         </button>

//         <button
//           onClick={() => {
//             smileValue = 1;
//             refresh((n) => n + 1);
//           }}
//           className="px-4 py-2 bg-yellow-500 text-white rounded"
//         >
//           😊 Smile
//         </button>

//         <button
//           onClick={() => {
//             mouthOpenValue = 0;
//             smileValue = 0;
//             talking = false;
//             refresh((n) => n + 1);
//           }}
//           className="px-4 py-2 bg-gray-700 text-white rounded"
//         >
//           🔄 Reset
//         </button>
//       </div>
//     </>
//   );
// }







import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";

/* ---------- FACE STATE ---------- */
let mouthOpenValue = 0;
let smileValue = 0;
let talking = false;

/* ---------------- CAMERA MANAGER ---------------- */
function CameraManager({ closeView }) {
  const { camera } = useThree();

  useEffect(() => {
    if (closeView) {
      camera.position.set(0, 4.6, 2.4);
      camera.lookAt(0, 4.5, 0);
    } else {
      camera.position.set(0, 7, 6);
      camera.lookAt(0, 3, 0);
    }
  }, [closeView, camera]);

  return null;
}

/* ---------------- AVATAR ---------------- */
function Avatar({ avatarUrl }) {
  const group = useRef();
  const faceMeshes = useRef([]);
  const bones = useRef({});
  const blinkTimer = useRef(0);
  const talkTimer = useRef(0);

  /* avatar */
  const { scene: avatar } = useGLTF(avatarUrl);

  /* animation file */
  const { animations } = useGLTF("/idealANIMATION.glb");

  const { actions, mixer } = useAnimations(animations, avatar);

  /* play animation */
  useEffect(() => {
    if (actions) {
      const names = Object.keys(actions);
      if (names.length > 0) {
        actions[names[0]].reset().fadeIn(0.3).play();
      }
    }
  }, [actions]);

  /* center avatar */
  useEffect(() => {
    const box = new THREE.Box3().setFromObject(avatar);
    const center = new THREE.Vector3();
    box.getCenter(center);
    avatar.position.sub(center);
  }, [avatar]);

  /* collect face meshes */
  useEffect(() => {
    const meshes = [];
    avatar.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
    });
    faceMeshes.current = meshes;
  }, [avatar]);

  /* collect bones */
  useEffect(() => {
    avatar.traverse((obj) => {
      if (obj.isBone) {
        bones.current[obj.name] = obj;
      }
    });
  }, [avatar]);

  /* REST POSITION FOR ARMS */
  useEffect(() => {
    const LArm = bones.current.LeftArm;
    const RArm = bones.current.RightArm;

    if (LArm && RArm) {
      // LArm.rotation.x = 1.3;
      // RArm.rotation.x = 1.3;
    }
  }, []);

  /* animation loop */
  useFrame((_, delta) => {

    if (mixer) mixer.update(delta);

    if (talking) {
      talkTimer.current += delta * 10;
      mouthOpenValue = 0.25 + 0.45 * Math.abs(Math.sin(talkTimer.current));
    }

    blinkTimer.current += delta;
    const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

    faceMeshes.current.forEach((mesh) => {
      const d = mesh.morphTargetDictionary;
      const i = mesh.morphTargetInfluences;

      const jaw = d.jawOpen ?? d.mouthOpen;
      if (jaw !== undefined) i[jaw] = mouthOpenValue;

      const smile =
        d.mouthSmile ??
        d.mouthSmileLeft ??
        d.mouthSmileRight;

      if (smile !== undefined) i[smile] = smileValue;

      const eyeL = d.eyeBlinkLeft ?? d.eyeBlink_L;
      const eyeR = d.eyeBlinkRight ?? d.eyeBlink_R;

      if (eyeL !== undefined) i[eyeL] = blink;
      if (eyeR !== undefined) i[eyeR] = blink;
    });

  });

  return (
    <group ref={group} scale={[2.6, 2.6, 2.6]}>
      <primitive object={avatar} />
    </group>
  );
}

/* ---------------- VIEWER ---------------- */
export default function AvatarViewer() {
  const [closeView, setCloseView] = useState(false);
  const [, refresh] = useState(0);

  return (
    <>
      <div className="fixed inset-0">
        <Canvas camera={{ position: [0, 7, 6], fov: 30 }}>

          <CameraManager closeView={closeView} />

          <ambientLight intensity={1} />
          <directionalLight position={[5, 5, 5]} intensity={1} />

          <Suspense fallback={null}>
            <Avatar avatarUrl="/newA.glb" />
          </Suspense>

          <OrbitControls
            enablePan={false}
            enableZoom={!closeView}
            enableRotate={!closeView}
            minPolarAngle={Math.PI / 2.2}
            maxPolarAngle={Math.PI / 2}
          />

        </Canvas>
      </div>

      {/* UI CONTROLS */}
      <div className="absolute bottom-5 left-5 space-x-2">

        <button
          onClick={() => {
            talking = !talking;
            refresh((n) => n + 1);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          {talking ? "🔇 Stop Talk" : "🗣 Talk"}
        </button>

        <button
          onClick={() => {
            smileValue = 1;
            refresh((n) => n + 1);
          }}
          className="px-4 py-2 bg-yellow-500 text-white rounded"
        >
          😊 Smile
        </button>

        <button
          onClick={() => setCloseView((v) => !v)}
          className="px-4 py-2 bg-purple-600 text-white rounded"
        >
          {closeView ? "👤 Full View" : "🔍 Face View"}
        </button>

        <button
          onClick={() => {
            mouthOpenValue = 0;
            smileValue = 0;
            talking = false;
            refresh((n) => n + 1);
          }}
          className="px-4 py-2 bg-gray-700 text-white rounded"
        >
          🔄 Reset
        </button>

      </div>
    </>
  );
}