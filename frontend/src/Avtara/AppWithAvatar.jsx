import { useRef, useState, useEffect,Suspense } from "react";
import { v4 as uuidv4 } from "uuid";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

// ---------- ElevenLabs Configuration ----------
// Add your API key to .env: REACT_APP_ELEVENLABS_API_KEY=your_key_here
const ELEVENLABS_API_KEY = import.meta.env.REACT_APP_ELEVENLABS_API_KEY || "";
const ADAM_VOICE_ID = "pNInz6obpgDQGcFmaJgB"; // Free voice "Adam"

// ---------- Avatar Component (with lip sync) ----------
function Avatar({ isTalking }) {
  const group = useRef();
  const faceMeshes = useRef([]);
  const blinkTimer = useRef(0);
  const talkTimer = useRef(0);
  const mouthOpenValue = useRef(0);

  // Load your avatar and animation
  const { scene: avatar } = useGLTF("/newA.glb");
  const { animations } = useGLTF("/idealANIMATION.glb");
  const { actions, mixer } = useAnimations(animations, avatar);

  // Play idle animation
  useEffect(() => {
    if (actions) {
      const names = Object.keys(actions);
      if (names.length > 0) {
        actions[names[0]].reset().fadeIn(0.3).play();
      }
    }
  }, [actions]);

  // Center avatar (optional, adjust if needed)
  useEffect(() => {
    const box = new THREE.Box3().setFromObject(avatar);
    const center = new THREE.Vector3();
    box.getCenter(center);
    avatar.position.sub(center);
  }, [avatar]);

  // Collect all meshes that have morph targets (face)
  useEffect(() => {
    const meshes = [];
    avatar.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary) meshes.push(o);
    });
    faceMeshes.current = meshes;
    console.log("Found face meshes:", meshes.length);
  }, [avatar]);

  // Animation loop for lip sync and blinking
  useFrame((_, delta) => {
    if (mixer) mixer.update(delta);

    // Mouth movement when talking
    if (isTalking) {
      talkTimer.current += delta * 12; // speed of mouth movement
      mouthOpenValue.current = 0.2 + 0.5 * Math.abs(Math.sin(talkTimer.current));
    } else {
      mouthOpenValue.current = 0;
      talkTimer.current = 0;
    }

    // Blinking (every ~3 seconds)
    blinkTimer.current += delta;
    const blink = (blinkTimer.current % 3) < 0.12 ? 1 : 0;

    // Apply morph targets to all face meshes
    faceMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;

      // Jaw/Mouth
      const jawIdx = dict.jawOpen ?? dict.mouthOpen;
      if (jawIdx !== undefined) influences[jawIdx] = mouthOpenValue.current;

      // Eye blinks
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

// ---------- Simple Camera (fixed position) ----------
function CameraManager() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 7, 6);
    camera.lookAt(0, 3, 0);
  }, [camera]);
  return null;
}

// ---------- Main Component ----------
export default function AvatarVoiceMinimal() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTTSLoading, setIsTTSLoading] = useState(false);
  const [avatarTalking, setAvatarTalking] = useState(false);

  // Single conversation ID for the whole session
  const conversationId = useRef(uuidv4());

  // Audio refs
  const audioContext = useRef(null);
  const source = useRef(null);
  const processor = useRef(null);
  const stream = useRef(null);
  const audioBuffer = useRef([]);
  const silenceTimer = useRef(null);
  const isSending = useRef(false);
  const abortController = useRef(null);

  // VAD settings
  const SILENCE_THRESHOLD = 0.02;
  const SILENCE_DURATION = 700;        // ms of silence to trigger send
  const MIN_AUDIO_LENGTH = 0.5 * 16000; // 0.5 seconds minimum

  // ---------- Audio Recording with VAD ----------
  async function startRecording() {
    if (isRecording) return;
    if (abortController.current) {
      abortController.current.abort();
      abortController.current = null;
    }

    try {
      audioContext.current = new AudioContext({ sampleRate: 16000 });
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      source.current = audioContext.current.createMediaStreamSource(stream.current);
      processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
      audioBuffer.current = [];

      processor.current.onaudioprocess = (e) => {
        // Ignore audio while the assistant is speaking
        if (avatarTalking || isTTSLoading) return;

        const data = e.inputBuffer.getChannelData(0);
        audioBuffer.current.push(...data);

        // Simple RMS-based VAD
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);

        if (rms < SILENCE_THRESHOLD) {
          // Silence detected – start a timer
          if (!silenceTimer.current) {
            silenceTimer.current = setTimeout(() => sendAudioBuffer(), SILENCE_DURATION);
          }
        } else {
          // Speech detected – clear timer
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
      alert("Microphone access failed. Please check permissions.");
    }
  }

  async function stopRecording() {
    if (!isRecording) return;

    // Cancel any ongoing speech
    if (avatarTalking) {
      window.speechSynthesis.cancel();
      setAvatarTalking(false);
    }

    // Clear timers and close audio context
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
    audioBuffer.current = []; // discard any remaining audio
  }

  async function sendAudioBuffer() {
    if (isSending.current) return;
    const buffer = audioBuffer.current;
    audioBuffer.current = [];
    if (buffer.length < MIN_AUDIO_LENGTH) return;

    // Abort any ongoing request
    if (abortController.current) {
      abortController.current.abort();
      abortController.current = null;
    }

    isSending.current = true;
    setIsProcessing(true);

    abortController.current = new AbortController();

    try {
      const wavBlob = encodeWAV(buffer);
      const form = new FormData();
      form.append("audio", wavBlob);
      form.append("conversation_id", conversationId.current);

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

      // Use ElevenLabs if available, otherwise fallback to browser TTS
      if (ELEVENLABS_API_KEY) {
        await speakElevenLabs(data.assistant);
      } else {
        fallbackSpeak(data.assistant);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Network error:", err);
      }
    } finally {
      isSending.current = false;
      setIsProcessing(false);
    }
  }

  // ---------- ElevenLabs TTS with avatar lip sync ----------
  async function speakElevenLabs(text) {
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
      fallbackSpeak(text); // fallback
    } finally {
      setAvatarTalking(false);
      setIsTTSLoading(false);
    }
  }

  // ---------- Fallback browser TTS (avatar still moves) ----------
  function fallbackSpeak(text) {
    setAvatarTalking(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setAvatarTalking(false);
    utterance.onerror = () => setAvatarTalking(false);
    window.speechSynthesis.speak(utterance);
  }

  // ---------- WAV encoding (from float32 samples) ----------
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isRecording) stopRecording();
      if (abortController.current) abortController.current.abort();
    };
  }, []);

  // Toggle recording on button click
  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // ---------- Render ----------
  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      {/* 3D Canvas */}
      <Canvas>
        <CameraManager />
        <ambientLight intensity={1} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <Suspense fallback={null}>
          <Avatar isTalking={avatarTalking} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          enableRotate={true}
          minPolarAngle={Math.PI / 2.2}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>

      {/* Single Button at Bottom */}
      <div style={{
        position: "absolute",
        bottom: 40,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10,
        textAlign: "center"
      }}>
        <button
          onClick={toggleRecording}
          disabled={isProcessing || isTTSLoading}
          style={{
            padding: "15px 30px",
            fontSize: "18px",
            borderRadius: "50px",
            border: "none",
            background: isRecording ? "#ff4444" : "#4CAF50",
            color: "white",
            cursor: "pointer",
            boxShadow: "0 4px 6px rgba(0,0,0,0.3)"
          }}
        >
          {isRecording ? "🔴 Stop Conversation" : "🎤 Start Conversation"}
        </button>

        {/* Status messages */}
        {(isProcessing || isTTSLoading) && (
          <div style={{ color: "white", marginTop: 10, textShadow: "1px 1px 2px black" }}>
            {isTTSLoading ? "Speaking..." : "Processing..."}
          </div>
        )}
        {!ELEVENLABS_API_KEY && (
          <div style={{ color: "#ffaa00", marginTop: 10, textShadow: "1px 1px 2px black" }}>
            ⚠️ ElevenLabs key missing – using browser voice (lips still move)
          </div>
        )}
      </div>
    </div>
  );
}