import { useRef, useState } from "react";

const BACKEND_URL = "http://localhost:5001";

export default function VoiceAssistant({
  currentChatId,
  onNewMessage,
  onSpeakingChange
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const audioQueue = useRef([]);
  const isPlaying = useRef(false);
  const isSpeaking = useRef(false);

  const audioContext = useRef(null);
  const source = useRef(null);
  const processor = useRef(null);
  const stream = useRef(null);
  const audioBuffer = useRef([]);
  const silenceTimer = useRef(null);
  const isSending = useRef(false);

  let animationFrame = null;

  // =========================
  // 🎤 RECORDING (UNCHANGED)
  async function startRecording() {
    if (isRecording) return;

    try {
      audioContext.current = new AudioContext({ sampleRate: 16000 });
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });

      source.current = audioContext.current.createMediaStreamSource(stream.current);
      processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);

      audioBuffer.current = [];

      processor.current.onaudioprocess = (e) => {
        if (isSpeaking.current) return;

        const data = e.inputBuffer.getChannelData(0);
        audioBuffer.current.push(...data);

        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);

        if (rms < 0.03) {
          if (!silenceTimer.current) {
            silenceTimer.current = setTimeout(() => sendAudioBuffer(), 600);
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
      console.error(err);
    }
  }

  // =========================
  // 📤 SEND AUDIO
  async function sendAudioBuffer() {
    if (isSending.current) return;

    const buffer = audioBuffer.current;
    audioBuffer.current = [];

    if (buffer.length < 8000) return;

    isSending.current = true;
    setIsProcessing(true);
    setIsThinking(true);

    try {
      const wavBlob = encodeWAV(buffer);

      const form = new FormData();
      form.append("audio", wavBlob);
      form.append("conversation_id", currentChatId);

      const res = await fetch("http://localhost:8000/voice-chat", {
        method: "POST",
        body: form
      });

      const data = await res.json();

      onNewMessage?.({
        user: data.user,
        assistant: data.assistant
      });

      setIsThinking(false);

      // 🔥 STREAM START
      speakStreaming(data.assistant);

    } catch (err) {
      console.error(err);
      setIsThinking(false);
    }

    isSending.current = false;
    setIsProcessing(false);
  }

  // =========================
  // 🧠 SPLIT TEXT INTO CHUNKS
  function splitText(text) {
    return text.match(/[^.!?]+[.!?]+/g) || [text];
  }

  // =========================
  // 🚀 STREAMING SYSTEM
  function speakStreaming(text) {
    const chunks = splitText(text);

    chunks.forEach(chunk => {
      audioQueue.current.push(chunk.trim());
    });

    if (!isPlaying.current) {
      playNext();
    }
  }

  // =========================
  // 🔊 PLAY QUEUE
  async function playNext() {
    if (audioQueue.current.length === 0) {
      isPlaying.current = false;
      isSpeaking.current = false;
      onSpeakingChange?.(false);
      return;
    }

    isPlaying.current = true;

    const text = audioQueue.current.shift();

    try {
      const res = await fetch(`${BACKEND_URL}/speak`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
      });

      const { audio } = await res.json();

      const bytes = Uint8Array.from(atob(audio), c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "audio/mpeg" });

      const audioObj = new Audio(URL.createObjectURL(blob));

      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaElementSource(audioObj);
      const analyser = ctx.createAnalyser();

      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      src.connect(analyser);
      analyser.connect(ctx.destination);

      let smooth = 0;

      function updateMouth() {
        if (!audioObj.paused && !audioObj.ended) {
          analyser.getByteTimeDomainData(dataArray);

          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const v = (dataArray[i] - 128) / 128;
            sum += v * v;
          }

          const rms = Math.sqrt(sum / dataArray.length);

          smooth = smooth * 0.6 + rms * 0.4;

          let value = smooth * 3;
          if (value < 0.03) value = 0;

          setAudioLevel(Math.min(1, value));

          animationFrame = requestAnimationFrame(updateMouth);
        } else {
          setAudioLevel(0);
          cancelAnimationFrame(animationFrame);
        }
      }

      audioObj.onplay = () => {
        isSpeaking.current = true;
        onSpeakingChange?.(true);
        updateMouth();
      };

      audioObj.onended = () => {
        ctx.close().catch(console.error);
        playNext();
      };

      await audioObj.play();

    } catch (err) {
      console.error(err);
      playNext();
    }
  }

  function encodeWAV(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    function writeString(view, offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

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

  return {
    isRecording,
    isProcessing,
    isThinking,
    startRecording,
    audioLevel
  };
}