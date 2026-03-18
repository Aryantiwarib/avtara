// import { useRef, useState, useEffect, Suspense } from "react";
// import { v4 as uuidv4 } from "uuid";
// import { Canvas, useFrame, useThree } from "@react-three/fiber";
// import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
// import * as THREE from "three";

// // ------------------ ElevenLabs Config ------------------
// const ELEVENLABS_API_KEY = "sk_9bc9f59512a8e982db0f7a53cc27dcc00b96ed9ba75424b5";
// const ADAM_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

// // ------------------ Avatar Component ------------------
// function Avatar({ isTalking, smile = 0 }) {
//   const group = useRef();
//   const faceMeshes = useRef([]);
//   const bones = useRef({});
//   const blinkTimer = useRef(0);
//   const talkTimer = useRef(0);
//   const mouthOpenValue = useRef(0);

//   const { scene: avatar } = useGLTF("/newA.glb");
//   const { animations } = useGLTF("/idealANIMATION.glb");
//   const { actions, mixer } = useAnimations(animations, avatar);

//   useEffect(() => {
//     if (actions) {
//       const names = Object.keys(actions);
//       if (names.length > 0) {
//         actions[names[0]].reset().fadeIn(0.3).play();
//       }
//     }
//   }, [actions]);

//   useEffect(() => {
//     const box = new THREE.Box3().setFromObject(avatar);
//     const center = new THREE.Vector3();
//     box.getCenter(center);
//     avatar.position.sub(center);
//   }, [avatar]);

//   useEffect(() => {
//     const meshes = [];
//     avatar.traverse((o) => {
//       if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
//     });
//     faceMeshes.current = meshes;
//   }, [avatar]);

//   useEffect(() => {
//     avatar.traverse((obj) => {
//       if (obj.isBone) bones.current[obj.name] = obj;
//     });
//   }, [avatar]);

//   useFrame((_, delta) => {
//     if (mixer) mixer.update(delta);

//     if (isTalking) {
//       talkTimer.current += delta * 12;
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

// // ------------------ Camera Manager ------------------
// function CameraManager({ closeView }) {
//   const { camera } = useThree();

//   useEffect(() => {
//     if (closeView) {
//       camera.position.set(0, 4.6, 2.4);
//       camera.lookAt(0, 4.5, 0);
//     } else {
//       camera.position.set(0, 7, 6);
//       camera.lookAt(0, 3, 0);
//     }
//   }, [closeView, camera]);

//   return null;
// }

// // ------------------ Main App ------------------
// export default function AppWithAvatar() {
//   const [conversations, setConversations] = useState([
//     { id: uuidv4(), name: "New Chat", messages: [] }
//   ]);
//   const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
//   const [isRecording, setIsRecording] = useState(false);
//   const [isProcessing, setIsProcessing] = useState(false);
//   const [isTTSLoading, setIsTTSLoading] = useState(false);
//   const [isThinking, setIsThinking] = useState(false);
//   const [avatarTalking, setAvatarTalking] = useState(false);
//   const [closeView, setCloseView] = useState(false);

//   // Audio refs
//   const audioContext = useRef(null);
//   const source = useRef(null);
//   const processor = useRef(null);
//   const stream = useRef(null);
//   const audioBuffer = useRef([]);
//   const silenceTimer = useRef(null);
//   const isSending = useRef(false);
//   const abortController = useRef(null);
//   const isSpeaking = useRef(false); // blocks mic during TTS

//   // VAD settings
//   const SILENCE_THRESHOLD = 0.03;        // higher = less sensitive
//   const SILENCE_DURATION = 700;           // 700ms silence triggers send
//   const MIN_AUDIO_LENGTH = 0.5 * 16000;   // 0.5 seconds
//   const MIN_RMS = 0.02;                   // ignore audio below this energy

//   const currentChat = conversations.find(c => c.id === currentChatId);
//   const messages = currentChat ? currentChat.messages : [];

//   // --- Audio Recording ---
//   async function startRecording() {
//     if (isRecording) return;

//     // Abort any ongoing request
//     if (abortController.current) {
//       abortController.current.abort();
//       abortController.current = null;
//     }
//     setIsThinking(false);
//     setIsProcessing(false);
//     setIsTTSLoading(false);

//     try {
//       audioContext.current = new AudioContext({ sampleRate: 16000 });
//       stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
//       source.current = audioContext.current.createMediaStreamSource(stream.current);
//       processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
//       audioBuffer.current = [];

//       processor.current.onaudioprocess = (e) => {
//         // Block mic while speaking or preparing TTS
//         if (isSpeaking.current || isTTSLoading) return;

//         const data = e.inputBuffer.getChannelData(0);
//         audioBuffer.current.push(...data);

//         let sum = 0;
//         for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
//         const rms = Math.sqrt(sum / data.length);

//         if (rms < SILENCE_THRESHOLD) {
//           if (!silenceTimer.current) {
//             silenceTimer.current = setTimeout(() => sendAudioBuffer(), SILENCE_DURATION);
//           }
//         } else {
//           if (silenceTimer.current) {
//             clearTimeout(silenceTimer.current);
//             silenceTimer.current = null;
//           }
//         }
//       };

//       source.current.connect(processor.current);
//       processor.current.connect(audioContext.current.destination);
//       setIsRecording(true);
//     } catch (err) {
//       console.error("Failed to start recording:", err);
//     }
//   }

//   async function stopRecording(sendRemaining = true) {
//     if (!isRecording) return;

//     if (isSpeaking.current) {
//       window.speechSynthesis.cancel();
//       isSpeaking.current = false;
//       setAvatarTalking(false);
//     }

//     if (silenceTimer.current) {
//       clearTimeout(silenceTimer.current);
//       silenceTimer.current = null;
//     }

//     if (processor.current) processor.current.disconnect();
//     if (source.current) source.current.disconnect();
//     if (stream.current) stream.current.getTracks().forEach(t => t.stop());
//     if (audioContext.current && audioContext.current.state !== 'closed') {
//       await audioContext.current.close();
//     }

//     setIsRecording(false);

//     if (sendRemaining && audioBuffer.current.length >= MIN_AUDIO_LENGTH) {
//       await sendAudioBuffer(true);
//     } else {
//       audioBuffer.current = [];
//     }
//   }

//   async function sendAudioBuffer(force = false) {
//     if (isSending.current) return;

//     const buffer = audioBuffer.current;
//     audioBuffer.current = [];

//     if (!force && buffer.length < MIN_AUDIO_LENGTH) return;

//     // Energy check – ignore very quiet audio (noise)
//     const rms = Math.sqrt(buffer.reduce((sum, val) => sum + val * val, 0) / buffer.length);
//     if (!force && rms < MIN_RMS) return;

//     if (abortController.current) {
//       abortController.current.abort();
//       abortController.current = null;
//     }

//     isSending.current = true;
//     setIsProcessing(true);
//     setIsThinking(true);

//     abortController.current = new AbortController();

//     try {
//       const wavBlob = encodeWAV(buffer);
//       const form = new FormData();
//       form.append("audio", wavBlob);
//       form.append("conversation_id", currentChatId);

//       const res = await fetch("http://localhost:8000/voice-chat", {
//         method: "POST",
//         body: form,
//         signal: abortController.current.signal
//       });

//       abortController.current = null;

//       if (!res.ok) {
//         const text = await res.text();
//         console.error("Backend error:", text);
//         return;
//       }

//       const data = await res.json();
//       setConversations(prev => prev.map(conv =>
//         conv.id === currentChatId
//           ? {
//               ...conv,
//               messages: [
//                 ...conv.messages,
//                 { role: "user", text: data.user },
//                 { role: "ai", text: data.assistant }
//               ]
//             }
//           : conv
//       ));

//       setIsThinking(false);

//       if (ELEVENLABS_API_KEY) {
//         await speakElevenLabs(data.assistant);
//       } else {
//         fallbackSpeak(data.assistant);
//       }
//     } catch (err) {
//       if (err.name === "AbortError") {
//         console.log("Previous request aborted.");
//       } else {
//         console.error("Network error:", err);
//       }
//       setIsThinking(false);
//     } finally {
//       isSending.current = false;
//       setIsProcessing(false);
//     }
//   }

//   // --- ElevenLabs TTS with avatar control ---
//   async function speakElevenLabs(text) {
//     isSpeaking.current = true;    // block mic immediately
//     setAvatarTalking(true);
//     setIsTTSLoading(true);

//     try {
//       const res = await fetch(
//         `https://api.elevenlabs.io/v1/text-to-speech/${ADAM_VOICE_ID}`,
//         {
//           method: "POST",
//           headers: {
//             "xi-api-key": ELEVENLABS_API_KEY,
//             "Content-Type": "application/json"
//           },
//           body: JSON.stringify({
//             text,
//             model_id: "eleven_multilingual_v2",
//             voice_settings: { stability: 0.5, similarity_boost: 0.5 }
//           })
//         }
//       );

//       if (!res.ok) throw new Error(`TTS failed: ${res.status}`);

//       const audioBlob = await res.blob();
//       const audioUrl = URL.createObjectURL(audioBlob);
//       const audio = new Audio(audioUrl);

//       await new Promise((resolve, reject) => {
//         audio.onended = () => {
//           URL.revokeObjectURL(audioUrl);
//           resolve();
//         };
//         audio.onerror = reject;
//         audio.play().catch(reject);
//       });
//     } catch (err) {
//       console.error("ElevenLabs error:", err);
//       fallbackSpeak(text);
//     } finally {
//       isSpeaking.current = false;
//       setAvatarTalking(false);
//       setIsTTSLoading(false);
//     }
//   }

//   function fallbackSpeak(text) {
//     isSpeaking.current = true;
//     setAvatarTalking(true);
//     const utterance = new SpeechSynthesisUtterance(text);
//     utterance.onend = () => {
//       isSpeaking.current = false;
//       setAvatarTalking(false);
//     };
//     utterance.onerror = () => {
//       isSpeaking.current = false;
//       setAvatarTalking(false);
//     };
//     window.speechSynthesis.speak(utterance);
//   }

//   // WAV encoding
//   function encodeWAV(samples) {
//     const buffer = new ArrayBuffer(44 + samples.length * 2);
//     const view = new DataView(buffer);
//     writeString(view, 0, "RIFF");
//     view.setUint32(4, 36 + samples.length * 2, true);
//     writeString(view, 8, "WAVE");
//     writeString(view, 12, "fmt ");
//     view.setUint32(16, 16, true);
//     view.setUint16(20, 1, true);
//     view.setUint16(22, 1, true);
//     view.setUint32(24, 16000, true);
//     view.setUint32(28, 32000, true);
//     view.setUint16(32, 2, true);
//     view.setUint16(34, 16, true);
//     writeString(view, 36, "data");
//     view.setUint32(40, samples.length * 2, true);
//     let offset = 44;
//     for (let s of samples) {
//       const val = Math.max(-1, Math.min(1, s));
//       view.setInt16(offset, val * 0x7fff, true);
//       offset += 2;
//     }
//     return new Blob([view], { type: "audio/wav" });
//   }

//   function writeString(view, offset, str) {
//     for (let i = 0; i < str.length; i++) {
//       view.setUint8(offset + i, str.charCodeAt(i));
//     }
//   }

//   // Chat management
//   function createNewChat() {
//     const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
//     setConversations([...conversations, newChat]);
//     setCurrentChatId(newChat.id);
//   }

//   function switchChat(id) {
//     if (isRecording) stopRecording(false);
//     if (abortController.current) {
//       abortController.current.abort();
//       abortController.current = null;
//     }
//     setIsThinking(false);
//     setCurrentChatId(id);
//     audioBuffer.current = [];
//   }

//   function updateChatName(id, name) {
//     setConversations(prev => prev.map(conv =>
//       conv.id === id ? { ...conv, name } : conv
//     ));
//   }

//   // Cleanup
//   useEffect(() => {
//     return () => {
//       if (isRecording) stopRecording(false);
//       if (abortController.current) abortController.current.abort();
//     };
//   }, []);

//   return (
//     <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
//       <Canvas camera={{ position: [0, 7, 6], fov: 30 }}>
//         <CameraManager closeView={closeView} />
//         <ambientLight intensity={1} />
//         <directionalLight position={[5, 5, 5]} intensity={1} />
//         <Suspense fallback={null}>
//           <Avatar isTalking={avatarTalking} smile={0} />
//         </Suspense>
//         <OrbitControls
//           enablePan={false}
//           enableZoom={!closeView}
//           enableRotate={!closeView}
//           minPolarAngle={Math.PI / 2.2}
//           maxPolarAngle={Math.PI / 2}
//         />
//       </Canvas>

//       {/* Overlay UI */}
//       <div style={{
//         position: "absolute",
//         top: 0,
//         left: 0,
//         width: "100%",
//         height: "100%",
//         pointerEvents: "none"
//       }}>
//         {/* Top bar */}
//         <div style={{
//           position: "absolute",
//           top: 20,
//           left: 20,
//           right: 20,
//           display: "flex",
//           gap: 10,
//           pointerEvents: "auto",
//           background: "rgba(0,0,0,0.6)",
//           padding: 10,
//           borderRadius: 8,
//           color: "white",
//           zIndex: 10
//         }}>
//           <button onClick={createNewChat} style={{ padding: "5px 10px" }}>+ New Chat</button>
//           {!isRecording ? (
//             <button onClick={startRecording} disabled={isProcessing || isTTSLoading}>
//               🎙 Start
//             </button>
//           ) : (
//             <button onClick={() => stopRecording(true)} disabled={isProcessing || isTTSLoading}>
//               ⏹ Stop
//             </button>
//           )}
//           <button onClick={() => setCloseView(v => !v)}>
//             {closeView ? "👤 Full View" : "🔍 Face View"}
//           </button>
//           {isRecording && <span style={{ color: "red" }}>🔴 Recording</span>}
//           {isThinking && <span style={{ color: "orange" }}>🤔 Thinking</span>}
//           {avatarTalking && <span style={{ color: "lightgreen" }}>🗣 Speaking</span>}
//         </div>

//         {/* Chat messages (bottom left) */}
//         <div style={{
//           position: "absolute",
//           bottom: 20,
//           left: 20,
//           width: 300,
//           maxHeight: 400,
//           overflowY: "auto",
//           background: "rgba(0,0,0,0.7)",
//           color: "white",
//           padding: 10,
//           borderRadius: 8,
//           pointerEvents: "auto",
//           zIndex: 10
//         }}>
//           {messages.map((m, i) => (
//             <div key={i} style={{
//               marginBottom: 8,
//               textAlign: m.role === "user" ? "right" : "left"
//             }}>
//               <span style={{
//                 display: "inline-block",
//                 padding: "5px 10px",
//                 borderRadius: 15,
//                 background: m.role === "user" ? "#007bff" : "#444",
//                 color: "white"
//               }}>
//                 {m.text}
//               </span>
//             </div>
//           ))}
//         </div>

//         {/* Conversation selector (right side) */}
//         <div style={{
//           position: "absolute",
//           top: 80,
//           right: 20,
//           width: 250,
//           background: "rgba(0,0,0,0.7)",
//           color: "white",
//           padding: 10,
//           borderRadius: 8,
//           pointerEvents: "auto",
//           zIndex: 10,
//           maxHeight: 300,
//           overflowY: "auto"
//         }}>
//           <h4>Conversations</h4>
//           {conversations.map(conv => (
//             <div
//               key={conv.id}
//               onClick={() => switchChat(conv.id)}
//               style={{
//                 padding: 5,
//                 margin: 2,
//                 background: conv.id === currentChatId ? "#555" : "transparent",
//                 cursor: "pointer",
//                 borderRadius: 4
//               }}
//             >
//               {conv.name}
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }












/////////////////////
import { useRef, useState, useEffect, Suspense } from "react";
import { v4 as uuidv4 } from "uuid";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

// ------------------ ElevenLabs Config ------------------
const ELEVENLABS_API_KEY = "sk_9bc9f59512a8e982db0f7a53cc27dcc00b96ed9ba75424b5";
const ADAM_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

// ------------------ Avatar Component ------------------
function Avatar({ isTalking, smile = 0 }) {
  const group = useRef();
  const faceMeshes = useRef([]);
  const bones = useRef({});
  const blinkTimer = useRef(0);
  const talkTimer = useRef(0);
  const mouthOpenValue = useRef(0);

  // Animation states
  const [animState, setAnimState] = useState('idle'); // 'idle', 'namaste'

  // Load avatar model and animations
  const { scene: avatar } = useGLTF("/newA.glb");
  const { animations: idleAnims } = useGLTF("/idealANIMATION.glb");
  const { animations: namasteAnims } = useGLTF("/praying.glb");

  // Combine all animations for the mixer
  const allAnimations = [...idleAnims, ...namasteAnims];
  const { actions, mixer } = useAnimations(allAnimations, avatar);

  // Helper to get animation clip by name (case-insensitive)
  const findClip = (animations, name) => {
    return animations.find(a => a.name.toLowerCase().includes(name.toLowerCase()));
  };

  // Start idle animation immediately after mixer is ready
  useEffect(() => {
    if (!mixer || !idleAnims.length) return;

    const idleClip = findClip(idleAnims, 'idle') || idleAnims[0];
    if (idleClip) {
      const idleAction = mixer.clipAction(idleClip, avatar);
      idleAction.reset().fadeIn(0.5).play();
    }
  }, [mixer, idleAnims, avatar]);

  // Trigger namaste after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimState('namaste');
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Handle animation state changes
  useEffect(() => {
    if (!mixer || !idleAnims.length || !namasteAnims.length) return;

    // Stop all current actions
    Object.values(actions).forEach(action => action?.stop());

    if (animState === 'idle') {
      const idleClip = findClip(idleAnims, 'idle') || idleAnims[0];
      if (idleClip) {
        const idleAction = mixer.clipAction(idleClip, avatar);
        idleAction.reset().fadeIn(0.5).play();
      }
    } else if (animState === 'namaste') {
      const namasteClip = findClip(namasteAnims, 'namaste') || namasteAnims[0];
      if (namasteClip) {
        const namasteAction = mixer.clipAction(namasteClip, avatar);
        // Make the namaste slower (0.7x speed)
        namasteAction.timeScale = 0.7;
        namasteAction.reset().fadeIn(0.5).setLoop(THREE.LoopOnce, 1).play();
        namasteAction.clampWhenFinished = true;

        // When namaste finishes, switch back to idle
        const onFinished = (e) => {
          if (e.action === namasteAction) {
            mixer.removeEventListener('finished', onFinished);
            setAnimState('idle');
          }
        };
        mixer.addEventListener('finished', onFinished);
        return () => mixer.removeEventListener('finished', onFinished);
      } else {
        // Fallback to idle if no namaste clip found
        setAnimState('idle');
      }
    }
  }, [animState, mixer, idleAnims, namasteAnims, avatar, actions]);

  // Center avatar
  useEffect(() => {
    const box = new THREE.Box3().setFromObject(avatar);
    const center = new THREE.Vector3();
    box.getCenter(center);
    avatar.position.sub(center);
  }, [avatar]);

  // Collect face meshes with morph targets
  useEffect(() => {
    const meshes = [];
    avatar.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
    });
    faceMeshes.current = meshes;
  }, [avatar]);

  // Collect bones for future use
  useEffect(() => {
    avatar.traverse((obj) => {
      if (obj.isBone) bones.current[obj.name] = obj;
    });
  }, [avatar]);

  // Animation loop for facial expressions
  useFrame((_, delta) => {
    if (mixer) mixer.update(delta);

    if (isTalking) {
      talkTimer.current += delta * 15;
      mouthOpenValue.current = 0.2 + 0.5 * Math.abs(Math.sin(talkTimer.current));
    } else {
      mouthOpenValue.current = 0;
      talkTimer.current = 0;
    }

    blinkTimer.current += delta;
    const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

    faceMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;

      const jawIdx = dict.jawOpen ?? dict.mouthOpen;
      if (jawIdx !== undefined) influences[jawIdx] = mouthOpenValue.current;

      const smileIdx = dict.mouthSmile ?? dict.mouthSmileLeft ?? dict.mouthSmileRight;
      if (smileIdx !== undefined) influences[smileIdx] = smile;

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

// ------------------ Camera Manager ------------------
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

// ------------------ Main App ------------------
export default function AppWithAvatar() {
  const [conversations, setConversations] = useState([
    { id: uuidv4(), name: "New Chat", messages: [] }
  ]);
  const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTTSLoading, setIsTTSLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [avatarTalking, setAvatarTalking] = useState(false);
  const [closeView, setCloseView] = useState(false);
  const [initialGreetingDone, setInitialGreetingDone] = useState(false);

  // Audio refs
  const audioContext = useRef(null);
  const source = useRef(null);
  const processor = useRef(null);
  const stream = useRef(null);
  const audioBuffer = useRef([]);
  const silenceTimer = useRef(null);
  const isSending = useRef(false);
  const abortController = useRef(null);
  const isSpeaking = useRef(false); // blocks mic during TTS

  // VAD settings
  const SILENCE_THRESHOLD = 0.03;
  const SILENCE_DURATION = 700;
  const MIN_AUDIO_LENGTH = 0.5 * 16000;
  const MIN_RMS = 0.02;

  const currentChat = conversations.find(c => c.id === currentChatId);
  const messages = currentChat ? currentChat.messages : [];

  // --- Initial greeting ---
  useEffect(() => {
    if (initialGreetingDone) return;
    // Start speech exactly when namaste begins (3 seconds)
    const timer = setTimeout(() => {
      if (ELEVENLABS_API_KEY) {
        speakElevenLabs("Namaste");
      } else {
        fallbackSpeak("Namaste");
      }
      setInitialGreetingDone(true);
    }, 3000); // now matches the namaste start time
    return () => clearTimeout(timer);
  }, []);

  // --- Audio Recording ---
  async function startRecording() {
    if (isRecording) return;

    if (abortController.current) {
      abortController.current.abort();
      abortController.current = null;
    }
    setIsThinking(false);
    setIsProcessing(false);
    setIsTTSLoading(false);

    try {
      audioContext.current = new AudioContext({ sampleRate: 16000 });
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      source.current = audioContext.current.createMediaStreamSource(stream.current);
      processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
      audioBuffer.current = [];

      processor.current.onaudioprocess = (e) => {
        if (isSpeaking.current || isTTSLoading) return;

        const data = e.inputBuffer.getChannelData(0);
        audioBuffer.current.push(...data);

        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);

        if (rms < SILENCE_THRESHOLD) {
          if (!silenceTimer.current) {
            silenceTimer.current = setTimeout(() => sendAudioBuffer(), SILENCE_DURATION);
          }
        } else {
          if (silenceTimer.current) {
            clearTimeout(silenceTimer.current);
            silenceTimer.current = null;
          }
        }
      };

      source.current.connect(processor.current);
      processor.current.connect(audioContext.current.destination);
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
    }
  }

  async function stopRecording(sendRemaining = true) {
    if (!isRecording) return;

    if (isSpeaking.current) {
      window.speechSynthesis.cancel();
      isSpeaking.current = false;
      setAvatarTalking(false);
    }

    if (silenceTimer.current) {
      clearTimeout(silenceTimer.current);
      silenceTimer.current = null;
    }

    if (processor.current) processor.current.disconnect();
    if (source.current) source.current.disconnect();
    if (stream.current) stream.current.getTracks().forEach(t => t.stop());
    if (audioContext.current && audioContext.current.state !== 'closed') {
      await audioContext.current.close();
    }

    setIsRecording(false);

    if (sendRemaining && audioBuffer.current.length >= MIN_AUDIO_LENGTH) {
      await sendAudioBuffer(true);
    } else {
      audioBuffer.current = [];
    }
  }

  async function sendAudioBuffer(force = false) {
    if (isSending.current) return;

    const buffer = audioBuffer.current;
    audioBuffer.current = [];

    if (!force && buffer.length < MIN_AUDIO_LENGTH) return;

    const rms = Math.sqrt(buffer.reduce((sum, val) => sum + val * val, 0) / buffer.length);
    if (!force && rms < MIN_RMS) return;

    if (abortController.current) {
      abortController.current.abort();
      abortController.current = null;
    }

    isSending.current = true;
    setIsProcessing(true);
    setIsThinking(true);

    abortController.current = new AbortController();

    try {
      const wavBlob = encodeWAV(buffer);
      const form = new FormData();
      form.append("audio", wavBlob);
      form.append("conversation_id", currentChatId);

      const res = await fetch("http://localhost:8000/voice-chat", {
        method: "POST",
        body: form,
        signal: abortController.current.signal
      });

      abortController.current = null;

      if (!res.ok) {
        const text = await res.text();
        console.error("Backend error:", text);
        return;
      }

      const data = await res.json();
      setConversations(prev => prev.map(conv =>
        conv.id === currentChatId
          ? {
              ...conv,
              messages: [
                ...conv.messages,
                { role: "user", text: data.user },
                { role: "ai", text: data.assistant }
              ]
            }
          : conv
      ));

      setIsThinking(false);

      if (ELEVENLABS_API_KEY) {
        await speakElevenLabs(data.assistant);
      } else {
        fallbackSpeak(data.assistant);
      }
    } catch (err) {
      if (err.name === "AbortError") {
        console.log("Previous request aborted.");
      } else {
        console.error("Network error:", err);
      }
      setIsThinking(false);
    } finally {
      isSending.current = false;
      setIsProcessing(false);
    }
  }

  // --- ElevenLabs TTS with avatar control ---
  async function speakElevenLabs(text) {
    isSpeaking.current = true;
    setAvatarTalking(true);
    setIsTTSLoading(true);

    try {
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${ADAM_VOICE_ID}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            text,
            model_id: "eleven_multilingual_v2",
            voice_settings: { stability: 0.5, similarity_boost: 0.5 }
          })
        }
      );

      if (!res.ok) throw new Error(`TTS failed: ${res.status}`);

      const audioBlob = await res.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      await new Promise((resolve, reject) => {
        audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
          resolve();
        };
        audio.onerror = reject;
        audio.play().catch(reject);
      });
    } catch (err) {
      console.error("ElevenLabs error:", err);
      fallbackSpeak(text);
    } finally {
      isSpeaking.current = false;
      setAvatarTalking(false);
      setIsTTSLoading(false);
    }
  }

  function fallbackSpeak(text) {
    isSpeaking.current = true;
    setAvatarTalking(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => {
      isSpeaking.current = false;
      setAvatarTalking(false);
    };
    utterance.onerror = () => {
      isSpeaking.current = false;
      setAvatarTalking(false);
    };
    window.speechSynthesis.speak(utterance);
  }

  // WAV encoding
  function encodeWAV(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(view, 8, "WAVE");
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true);
    view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, "data");
    view.setUint32(40, samples.length * 2, true);
    let offset = 44;
    for (let s of samples) {
      const val = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, val * 0x7fff, true);
      offset += 2;
    }
    return new Blob([view], { type: "audio/wav" });
  }

  function writeString(view, offset, str) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  // Chat management
  function createNewChat() {
    const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
    setConversations([...conversations, newChat]);
    setCurrentChatId(newChat.id);
  }

  function switchChat(id) {
    if (isRecording) stopRecording(false);
    if (abortController.current) {
      abortController.current.abort();
      abortController.current = null;
    }
    setIsThinking(false);
    setCurrentChatId(id);
    audioBuffer.current = [];
  }

  function updateChatName(id, name) {
    setConversations(prev => prev.map(conv =>
      conv.id === id ? { ...conv, name } : conv
    ));
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (isRecording) stopRecording(false);
      if (abortController.current) abortController.current.abort();
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <Canvas camera={{ position: [0, 7, 6], fov: 30 }}>
        <CameraManager closeView={closeView} />
        <ambientLight intensity={1} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <Suspense fallback={null}>
          <Avatar isTalking={avatarTalking} smile={0} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={!closeView}
          enableRotate={!closeView}
          minPolarAngle={Math.PI / 2.2}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>

      {/* Overlay UI */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none"
      }}>
        {/* Top bar */}
        <div style={{
          position: "absolute",
          top: 20,
          left: 20,
          right: 20,
          display: "flex",
          gap: 10,
          pointerEvents: "auto",
          background: "rgba(0,0,0,0.6)",
          padding: 10,
          borderRadius: 8,
          color: "white",
          zIndex: 10
        }}>
          <button onClick={createNewChat} style={{ padding: "5px 10px" }}>+ New Chat</button>
          {!isRecording ? (
            <button onClick={startRecording} disabled={isProcessing || isTTSLoading}>
              🎙 Start
            </button>
          ) : (
            <button onClick={() => stopRecording(true)} disabled={isProcessing || isTTSLoading}>
              ⏹ Stop
            </button>
          )}
          <button onClick={() => setCloseView(v => !v)}>
            {closeView ? "👤 Full View" : "🔍 Face View"}
          </button>
          {isRecording && <span style={{ color: "red" }}>🔴 Recording</span>}
          {isThinking && <span style={{ color: "orange" }}>🤔 Thinking</span>}
          {avatarTalking && <span style={{ color: "lightgreen" }}>🗣 Speaking</span>}
        </div>

        {/* Chat messages (bottom left) */}
        <div style={{
          position: "absolute",
          bottom: 20,
          left: 20,
          width: 300,
          maxHeight: 400,
          overflowY: "auto",
          background: "rgba(0,0,0,0.7)",
          color: "white",
          padding: 10,
          borderRadius: 8,
          pointerEvents: "auto",
          zIndex: 10
        }}>
          {messages.map((m, i) => (
            <div key={i} style={{
              marginBottom: 8,
              textAlign: m.role === "user" ? "right" : "left"
            }}>
              <span style={{
                display: "inline-block",
                padding: "5px 10px",
                borderRadius: 15,
                background: m.role === "user" ? "#007bff" : "#444",
                color: "white"
              }}>
                {m.text}
              </span>
            </div>
          ))}
        </div>

        {/* Conversation selector (right side) */}
        <div style={{
          position: "absolute",
          top: 80,
          right: 20,
          width: 250,
          background: "rgba(0,0,0,0.7)",
          color: "white",
          padding: 10,
          borderRadius: 8,
          pointerEvents: "auto",
          zIndex: 10,
          maxHeight: 300,
          overflowY: "auto"
        }}>
          <h4>Conversations</h4>
          {conversations.map(conv => (
            <div
              key={conv.id}
              onClick={() => switchChat(conv.id)}
              style={{
                padding: 5,
                margin: 2,
                background: conv.id === currentChatId ? "#555" : "transparent",
                cursor: "pointer",
                borderRadius: 4
              }}
            >
              {conv.name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}