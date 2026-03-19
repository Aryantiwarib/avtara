import { useRef, useState, useEffect } from "react";

const ELEVENLABS_API_KEY = "sk_54d6301361028069cdb9b3ef5ce958bc874b6e1fb21904fe";
const ADAM_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

export default function VoiceAssistant({ currentChatId, onNewMessage, onSpeakingChange }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTTSLoading, setIsTTSLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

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

  // Notify parent when speaking state changes
  useEffect(() => {
    onSpeakingChange?.(isSpeaking.current || isTTSLoading);
  }, [isSpeaking.current, isTTSLoading, onSpeakingChange]);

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
      // Notify parent of new messages
      onNewMessage?.({ user: data.user, assistant: data.assistant });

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

  // --- ElevenLabs TTS ---
async function speakElevenLabs(text) {
  isSpeaking.current = true;
  setIsTTSLoading(true);
  onSpeakingChange?.(true);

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

    if (!res.ok) {
  const errText = await res.text();
  console.error("ElevenLabs ERROR:", errText);
  throw new Error(`TTS failed`);
}

    const audioBlob = await res.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);

    // 🎧 Create analyser
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const source = ctx.createMediaElementSource(audio);
    const analyser = ctx.createAnalyser();

    analyser.fftSize = 512;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    source.connect(analyser);
    analyser.connect(ctx.destination);

    // 🔥 Real-time loop
    function updateMouth() {
      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }

      const avg = sum / dataArray.length;
      const normalized = avg / 255; // 0 → 1

      setAudioLevel(normalized);

      if (!audio.paused) {
        requestAnimationFrame(updateMouth);
      }
    }

    audio.onplay = () => {
      updateMouth();
    };

    await new Promise((resolve, reject) => {
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setAudioLevel(0);
        onSpeakingChange?.(false);
        isSpeaking.current = false;
        setIsTTSLoading(false);
        resolve();
      };

      audio.onerror = reject;

      audio.play().catch(reject);
    });

  } catch (err) {
    console.error(err);
    setAudioLevel(0);
    onSpeakingChange?.(false);
    isSpeaking.current = false;
    setIsTTSLoading(false);
    fallbackSpeak(text);
  }
}

function fallbackSpeak(text) {
  isSpeaking.current = true;
  onSpeakingChange?.(true); // 🔥 START

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.onend = () => {
    isSpeaking.current = false;
    onSpeakingChange?.(false); // 🔥 STOP
  };

  utterance.onerror = () => {
    isSpeaking.current = false;
    onSpeakingChange?.(false);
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

  // Cleanup
  useEffect(() => {
    return () => {
      if (isRecording) stopRecording(false);
      if (abortController.current) abortController.current.abort();
    };
  }, []);

 return {
  isRecording,
  isProcessing,
  isTTSLoading,
  isThinking,
  startRecording,
  stopRecording,
  audioLevel, // 🔥 ADD THIS
};
}