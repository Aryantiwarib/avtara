// import { useRef, useState } from "react";

// const BACKEND_URL = "http://localhost:8000";
// const POLLY_URL = "http://localhost:5001";

// export default function VoiceAssistant({
//   currentChatId,
//   onNewMessage,
//   onSpeakingChange,
//   language = "en",
//   onRecordingStart,
//   onUserTranscript,
// }) {
//   const [isRecording, setIsRecording] = useState(false);
//   const [isProcessing, setIsProcessing] = useState(false);
//   const [isThinking, setIsThinking] = useState(false);
//   const [audioLevel, setAudioLevel] = useState(0);

//   const audioQueue = useRef([]);
//   const isPlaying = useRef(false);
//   const isSpeaking = useRef(false);
//   const currentAudio = useRef(null);
//   const abortController = useRef(null);

//   const audioContext = useRef(null);
//   const source = useRef(null);
//   const processor = useRef(null);
//   const filter = useRef(null);
//   const stream = useRef(null);
//   const audioBuffer = useRef([]);
//   const silenceTimer = useRef(null);
//   const isSending = useRef(false);

//   let animationFrame = null;

//   // Noise gate parameters (sensitive)
//   const noiseFloor = useRef(0.005);
//   const speechHold = useRef(false);

//   // 🎤 START RECORDING
//   async function startRecording() {
//     if (isRecording) return;

//     // Interrupt: stop TTS and abort any ongoing request
//     if (isSpeaking.current) {
//       if (currentAudio.current) {
//         currentAudio.current.pause();
//         currentAudio.current = null;
//       }
//       audioQueue.current = [];
//       isPlaying.current = false;
//       isSpeaking.current = false;
//       onSpeakingChange?.(false);
//     }

//     if (abortController.current) {
//       abortController.current.abort();
//       abortController.current = null;
//     }

//     onRecordingStart?.(); // clear any previous temporary user message

//     try {
//       audioContext.current = new AudioContext({ sampleRate: 16000 });
//       stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });

//       source.current = audioContext.current.createMediaStreamSource(stream.current);

//       // High‑pass filter (80 Hz) to remove low‑frequency rumble
//       filter.current = audioContext.current.createBiquadFilter();
//       filter.current.type = "highpass";
//       filter.current.frequency.value = 80;

//       source.current.connect(filter.current);

//       processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
//       filter.current.connect(processor.current);
//       processor.current.connect(audioContext.current.destination);

//       audioBuffer.current = [];

//       processor.current.onaudioprocess = (e) => {
//         if (isSpeaking.current) return; // skip while assistant is speaking

//         const data = e.inputBuffer.getChannelData(0);
//         audioBuffer.current.push(...data);

//         // Calculate RMS
//         let sum = 0;
//         for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
//         const rms = Math.sqrt(sum / data.length);

//         // Update noise floor during silence (very low threshold)
//         if (!speechHold.current && rms < 0.02) {
//           noiseFloor.current = noiseFloor.current * 0.99 + rms * 0.01;
//         }

//         // Threshold: at least 0.05 or 3x noise floor
//         const threshold = Math.max(0.05, noiseFloor.current * 3);

//         // Speech detection
//         if (rms > threshold) {
//           if (!speechHold.current) {
//             speechHold.current = true;
//           }
//           // Reset silence timer if any
//           if (silenceTimer.current) {
//             clearTimeout(silenceTimer.current);
//             silenceTimer.current = null;
//           }
//         } else {
//           if (speechHold.current) {
//             speechHold.current = false;
//             // Start silence timer to send buffer after 100ms of silence
//             silenceTimer.current = setTimeout(() => sendAudioBuffer(), 100);
//           }
//         }
//       };

//       setIsRecording(true);
//     } catch (err) {
//       console.error(err);
//     }
//   }

//   // 🛑 STOP RECORDING (force send)
//   function stopRecording(force = false) {
//     if (processor.current) processor.current.disconnect();
//     if (filter.current) filter.current.disconnect();
//     if (source.current) source.current.disconnect();

//     if (stream.current) {
//       stream.current.getTracks().forEach(track => track.stop());
//     }

//     setIsRecording(false);

//     if (force) sendAudioBuffer();
//   }

//   // 📤 SEND AUDIO → BACKEND
//   async function sendAudioBuffer() {
//     if (isSending.current) return;

//     const buffer = audioBuffer.current;
//     audioBuffer.current = [];

//     if (buffer.length < 8000) return; // too short

//     isSending.current = true;
//     setIsProcessing(true);
//     setIsThinking(true);

//     abortController.current = new AbortController();

//     try {
//       const wavBlob = encodeWAV(buffer);

//       const form = new FormData();
//       form.append("audio", wavBlob);
//       form.append("conversation_id", currentChatId);
//       form.append("lang", language);

//       const res = await fetch(`${BACKEND_URL}/voice-chat`, {
//         method: "POST",
//         body: form,
//         signal: abortController.current.signal,
//       });

//       const data = await res.json();

//       if (data.error) {
//         console.error(data.error);
//         setIsThinking(false);
//         return;
//       }

//       // Show final user transcript immediately
//       onUserTranscript?.(data.user);

//       // Add to chat history and clear temporary bubble
//       onNewMessage?.({
//         user: data.user,
//         assistant: data.assistant,
//       });

//       setIsThinking(false);

//       // Play assistant speech
//       speakStreaming(data.assistant, data.language || language);
//     } catch (err) {
//       if (err.name !== "AbortError") {
//         console.error(err);
//       }
//       setIsThinking(false);
//     }

//     isSending.current = false;
//     setIsProcessing(false);
//   }

//   // Split text into very small chunks for instant playback
//   function splitText(text) {
//     const sentences = text
//       .replace(/\n/g, " ")
//       .match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
//     const chunks = [];
//     for (const sentence of sentences) {
//       const phrases = sentence.split(/(?<=[,;:—])\s*|\s+(and|but|or)\s+/i);
//       for (const phrase of phrases) {
//         const trimmed = phrase.trim();
//         if (trimmed) chunks.push(trimmed);
//       }
//     }
//     return chunks;
//   }

//   // 🚀 CALL POLLY STREAM
//   async function speakStreaming(text, lang) {
//     try {
//       const res = await fetch(`${POLLY_URL}/speak-stream`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ text, lang }),
//       });

//       const { chunks } = await res.json();

//       chunks.forEach((chunk) => {
//         audioQueue.current.push(chunk);
//       });

//       if (!isPlaying.current) playNext();
//     } catch (err) {
//       console.error("Streaming TTS error:", err);
//     }
//   }

//   // 🔊 PLAY QUEUE
//   async function playNext() {
//     if (audioQueue.current.length === 0) {
//       isPlaying.current = false;
//       isSpeaking.current = false;
//       onSpeakingChange?.(false);
//       return;
//     }

//     isPlaying.current = true;

//     const { audio, visemes } = audioQueue.current.shift();

//     try {
//       const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
//       const blob = new Blob([bytes], { type: "audio/mpeg" });
//       const audioObj = new Audio(URL.createObjectURL(blob));
//       currentAudio.current = audioObj;

//       const ctx = new (window.AudioContext || window.webkitAudioContext)();
//       const src = ctx.createMediaElementSource(audioObj);
//       const analyser = ctx.createAnalyser();
//       analyser.fftSize = 256;
//       const dataArray = new Uint8Array(analyser.frequencyBinCount);

//       src.connect(analyser);
//       analyser.connect(ctx.destination);

//       let smooth = 0;
//       function updateMouth() {
//         if (!audioObj.paused && !audioObj.ended) {
//           analyser.getByteTimeDomainData(dataArray);
//           let sum = 0;
//           for (let i = 0; i < dataArray.length; i++) {
//             const v = (dataArray[i] - 128) / 128;
//             sum += v * v;
//           }
//           const rms = Math.sqrt(sum / dataArray.length);
//           smooth = smooth * 0.6 + rms * 0.4;
//           let value = smooth * 3;
//           if (value < 0.03) value = 0;
//           setAudioLevel(Math.min(1, value));
//           animationFrame = requestAnimationFrame(updateMouth);
//         } else {
//           setAudioLevel(0);
//           cancelAnimationFrame(animationFrame);
//         }
//       }

//       audioObj.onplay = () => {
//         isSpeaking.current = true;
//         onSpeakingChange?.(true);
//         updateMouth();
//       };

//       audioObj.onended = () => {
//         ctx.close().catch(console.error);
//         playNext();
//       };

//       await audioObj.play();
//     } catch (err) {
//       console.error(err);
//       playNext();
//     }
//   }

//   // Helper to encode PCM to WAV
//   function encodeWAV(samples) {
//     const buffer = new ArrayBuffer(44 + samples.length * 2);
//     const view = new DataView(buffer);

//     function writeString(view, offset, str) {
//       for (let i = 0; i < str.length; i++) {
//         view.setUint8(offset + i, str.charCodeAt(i));
//       }
//     }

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

//   return {
//     isRecording,
//     isProcessing,
//     isThinking,
//     startRecording,
//     stopRecording,
//     audioLevel,
//   };
// }







import { useRef, useState, useEffect } from "react";

const BACKEND_URL = "http://localhost:8000";

export default function VoiceAssistant({
  currentChatId,
  onNewMessage,
  onSpeakingChange,
  language = "en",
  onRecordingStart,
  onUserTranscript,
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const audioContextRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const sourceRef = useRef(null);
  const filterRef = useRef(null);
  const processorRef = useRef(null);
  const audioBufferRef = useRef([]);
  const silenceTimerRef = useRef(null);
  const isSendingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const isSpeakingRef = useRef(false);
  const animationFrameRef = useRef(null);
  const autoRestartTimeoutRef = useRef(null);
  const speechQueue = useRef([]);
  const isSpeakingNow = useRef(false);
  const spokenSentences = useRef(new Set());

  const noiseFloorRef = useRef(0.005);
  const speechHoldRef = useRef(false);
  let speechStartTime = 0;

  useEffect(() => {
    const init = async () => {
      try {
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        sourceRef.current = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
        filterRef.current = audioContextRef.current.createBiquadFilter();
        filterRef.current.type = "highpass";
        filterRef.current.frequency.value = 80;
        sourceRef.current.connect(filterRef.current);
        processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        filterRef.current.connect(processorRef.current);
        processorRef.current.connect(audioContextRef.current.destination);
        processorRef.current.disconnect();
        filterRef.current.disconnect(processorRef.current);
        startRecording();
      } catch (err) { console.error("Audio init error:", err); }
    };
    init();
    return () => {
      if (processorRef.current) processorRef.current.disconnect();
      if (filterRef.current) filterRef.current.disconnect();
      if (sourceRef.current) sourceRef.current.disconnect();
      if (mediaStreamRef.current) mediaStreamRef.current.getTracks().forEach(track => track.stop());
      if (audioContextRef.current) audioContextRef.current.close();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (autoRestartTimeoutRef.current) clearTimeout(autoRestartTimeoutRef.current);
    };
  }, []);

  async function startRecording() {
    if (isRecording) return;
    if (isSpeakingRef.current) {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = false;
      isSpeakingNow.current = false;
      speechQueue.current = [];
      spokenSentences.current.clear();
      onSpeakingChange?.(false);
      setAudioLevel(0);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    onRecordingStart?.();
    if (audioContextRef.current.state === "suspended") await audioContextRef.current.resume();
    filterRef.current.connect(processorRef.current);
    processorRef.current.connect(audioContextRef.current.destination);
    audioBufferRef.current = [];
    speechHoldRef.current = false;

    processorRef.current.onaudioprocess = (e) => {
      if (isSpeakingRef.current) return;
      const data = e.inputBuffer.getChannelData(0);
      audioBufferRef.current.push(...data);
      let sum = 0, peak = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i] * data[i];
        const abs = Math.abs(data[i]);
        if (abs > peak) peak = abs;
      }
      const rms = Math.sqrt(sum / data.length);
      const crestFactor = peak / (rms + 1e-6);
      // Reject impulsive sounds (clicks, bottle sounds) with crest factor > 15
      if (crestFactor > 15) {
        audioBufferRef.current = [];
        speechHoldRef.current = false;
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        return;
      }
      // Update noise floor very slowly
      if (!speechHoldRef.current && rms < 0.03) {
        noiseFloorRef.current = noiseFloorRef.current * 0.99 + rms * 0.01;
      }
      // Increased threshold to 0.04 for less sensitivity to background noise
      const threshold = Math.max(0.04, noiseFloorRef.current * 4);
      if (rms > threshold) {
        if (!speechHoldRef.current) {
          speechHoldRef.current = true;
          speechStartTime = Date.now();
        }
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      } else {
        if (speechHoldRef.current) {
          const speechDuration = Date.now() - speechStartTime;
          // Increased minimum speech duration to 400ms to ignore short noises/coughs
          if (speechDuration > 400) {
            speechHoldRef.current = false;
            silenceTimerRef.current = setTimeout(() => sendAudioBuffer(), 600);
          } else {
            audioBufferRef.current = [];
            speechHoldRef.current = false;
          }
        }
      }
    };
    setIsRecording(true);
  }

  function stopRecording(force = false) {
    if (!isRecording) return;
    filterRef.current.disconnect(processorRef.current);
    processorRef.current.disconnect(audioContextRef.current.destination);
    setIsRecording(false);
    if (force) sendAudioBuffer();
  }

  async function sendAudioBuffer() {
    if (isSendingRef.current) return;
    const buffer = audioBufferRef.current;
    audioBufferRef.current = [];
    if (buffer.length < 8000) {
      if (!isSpeakingRef.current && !autoRestartTimeoutRef.current) {
        autoRestartTimeoutRef.current = setTimeout(() => { autoRestartTimeoutRef.current = null; startRecording(); }, 200);
      }
      return;
    }
    let sum = 0, peak = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
      const abs = Math.abs(buffer[i]);
      if (abs > peak) peak = abs;
    }
    const rms = Math.sqrt(sum / buffer.length);
    const crestFactor = peak / (rms + 1e-6);
    if (crestFactor > 20) {
      if (!isSpeakingRef.current && !autoRestartTimeoutRef.current) {
        autoRestartTimeoutRef.current = setTimeout(() => { autoRestartTimeoutRef.current = null; startRecording(); }, 200);
      }
      return;
    }

    isSendingRef.current = true;
    setIsProcessing(true);
    setIsThinking(true);
    const formData = new FormData();
    formData.append("audio", encodeWAV(buffer));
    formData.append("conversation_id", currentChatId);
    formData.append("lang", language);

    let fullReply = "";
    let userTranscript = "";
    let assistantCreated = false;
    let anySentenceSpoken = false;
    spokenSentences.current.clear();

    try {
      const response = await fetch(`${BACKEND_URL}/voice-chat-stream`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Stream request failed");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop();
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = JSON.parse(line.slice(6));
            if (data.type === "user") {
              userTranscript = data.text;
              onUserTranscript?.(userTranscript);
            } else if (data.type === "token") {
              fullReply += data.text;
              if (!assistantCreated) {
                onNewMessage?.({
                  user: userTranscript,
                  assistant: fullReply,
                  isStreaming: true,
                  updateLast: false,
                });
                assistantCreated = true;
              } else {
                onNewMessage?.({
                  user: userTranscript,
                  assistant: fullReply,
                  isStreaming: true,
                  updateLast: true,
                });
              }
              const sentences = fullReply.match(/[^.!?]+[.!?]+/g) || [];
              for (const sentence of sentences) {
                const trimmed = sentence.trim();
                if (trimmed && !spokenSentences.current.has(trimmed)) {
                  spokenSentences.current.add(trimmed);
                  speakSentence(trimmed, language);
                  anySentenceSpoken = true;
                }
              }
            } else if (data.type === "done") {
              onNewMessage?.({
                user: userTranscript,
                assistant: data.full_reply,
                isStreaming: false,
                updateLast: true,
              });
              setIsThinking(false);
              if (!anySentenceSpoken && data.full_reply && data.full_reply.trim()) {
                speakSentence(data.full_reply.trim(), language);
              }
            }
          }
        }
      }
    } catch (err) {
      console.error("Streaming error:", err);
      setIsThinking(false);
    } finally {
      isSendingRef.current = false;
      setIsProcessing(false);
      if (!isSpeakingRef.current && !autoRestartTimeoutRef.current) {
        autoRestartTimeoutRef.current = setTimeout(() => { autoRestartTimeoutRef.current = null; startRecording(); }, 200);
      }
    }
  }

  function speakSentence(text, lang) {
    if (!text) return;
    speechQueue.current.push({ text, lang });
    processSpeechQueue();
  }

  function processSpeechQueue() {
    if (isSpeakingNow.current || speechQueue.current.length === 0) return;
    const { text, lang } = speechQueue.current.shift();
    isSpeakingNow.current = true;
    onSpeakingChange?.(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => {
      isSpeakingRef.current = true;
      startMouthAnimation();
    };
    utterance.onend = () => {
      isSpeakingNow.current = false;
      if (speechQueue.current.length === 0) {
        isSpeakingRef.current = false;
        onSpeakingChange?.(false);
        setAudioLevel(0);
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        autoRestartTimeoutRef.current = setTimeout(() => {
          autoRestartTimeoutRef.current = null;
          startRecording();
        }, 300);
      } else {
        processSpeechQueue();
      }
    };
    utterance.onerror = () => {
      isSpeakingNow.current = false;
      if (speechQueue.current.length === 0) {
        isSpeakingRef.current = false;
        onSpeakingChange?.(false);
        setAudioLevel(0);
        autoRestartTimeoutRef.current = setTimeout(() => {
          autoRestartTimeoutRef.current = null;
          startRecording();
        }, 300);
      } else {
        processSpeechQueue();
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function startMouthAnimation() {
    let start = performance.now();
    function animate() {
      if (!isSpeakingRef.current) return;
      const t = (performance.now() - start) / 1000;
      const level = (Math.sin(t * 20) + 1) / 2;
      setAudioLevel(level);
      animationFrameRef.current = requestAnimationFrame(animate);
    }
    animate();
  }

  function encodeWAV(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeString = (view, offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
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
    stopRecording,
    audioLevel,
  };
}


















// //// new one 

/*
import { useRef, useState, useEffect } from "react";

const BACKEND_URL = "http://localhost:8000";

export default function VoiceAssistant({
  currentChatId,
  onNewMessage,
  onSpeakingChange,
  language = "en",
  onRecordingStart,
  onUserTranscript,
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const audioContextRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const sourceRef = useRef(null);
  const filterRef = useRef(null);
  const processorRef = useRef(null);
  const audioBufferRef = useRef([]);
  const silenceTimerRef = useRef(null);
  const isSendingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const isSpeakingRef = useRef(false);
  const animationFrameRef = useRef(null);
  const autoRestartTimeoutRef = useRef(null);

  // More sensitive noise gate
  const noiseFloorRef = useRef(0.005);
  const speechHoldRef = useRef(false);
  let speechStartTime = 0;

  useEffect(() => {
    const init = async () => {
      try {
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        sourceRef.current = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);

        filterRef.current = audioContextRef.current.createBiquadFilter();
        filterRef.current.type = "highpass";
        filterRef.current.frequency.value = 80;
        sourceRef.current.connect(filterRef.current);

        processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        filterRef.current.connect(processorRef.current);
        processorRef.current.connect(audioContextRef.current.destination);

        processorRef.current.disconnect();
        filterRef.current.disconnect(processorRef.current);

        startRecording();
      } catch (err) {
        console.error("Audio init error:", err);
      }
    };
    init();

    return () => {
      if (processorRef.current) processorRef.current.disconnect();
      if (filterRef.current) filterRef.current.disconnect();
      if (sourceRef.current) sourceRef.current.disconnect();
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) audioContextRef.current.close();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (autoRestartTimeoutRef.current) clearTimeout(autoRestartTimeoutRef.current);
    };
  }, []);

  async function startRecording() {
    if (isRecording) return;

    if (isSpeakingRef.current) {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = false;
      onSpeakingChange?.(false);
      setAudioLevel(0);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    onRecordingStart?.();

    if (audioContextRef.current.state === "suspended") {
      await audioContextRef.current.resume();
    }

    filterRef.current.connect(processorRef.current);
    processorRef.current.connect(audioContextRef.current.destination);

    audioBufferRef.current = [];
    speechHoldRef.current = false;

    processorRef.current.onaudioprocess = (e) => {
      if (isSpeakingRef.current) return;

      const data = e.inputBuffer.getChannelData(0);
      audioBufferRef.current.push(...data);

      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);

      // Update noise floor during silence (low threshold)
      if (!speechHoldRef.current && rms < 0.015) {
        noiseFloorRef.current = noiseFloorRef.current * 0.98 + rms * 0.02;
      }

      // Threshold: at least 0.03 or 3x noise floor (more sensitive)
      const threshold = Math.max(0.03, noiseFloorRef.current * 3);

      if (rms > threshold) {
        if (!speechHoldRef.current) {
          speechHoldRef.current = true;
          speechStartTime = Date.now();
        }
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      } else {
        if (speechHoldRef.current) {
          const speechDuration = Date.now() - speechStartTime;
          if (speechDuration > 200) { // minimum 200ms of speech
            speechHoldRef.current = false;
            // Wait 500ms of silence before sending
            silenceTimerRef.current = setTimeout(() => sendAudioBuffer(), 500);
          } else {
            // Too short – ignore (noise)
            audioBufferRef.current = [];
            speechHoldRef.current = false;
          }
        }
      }
    };

    setIsRecording(true);
  }

  function stopRecording(force = false) {
    if (!isRecording) return;
    filterRef.current.disconnect(processorRef.current);
    processorRef.current.disconnect(audioContextRef.current.destination);
    setIsRecording(false);
    if (force) sendAudioBuffer();
  }

  async function sendAudioBuffer() {
    if (isSendingRef.current) return;

    const buffer = audioBufferRef.current;
    audioBufferRef.current = [];

    if (buffer.length < 8000) {
      if (!isSpeakingRef.current && !autoRestartTimeoutRef.current) {
        autoRestartTimeoutRef.current = setTimeout(() => {
          autoRestartTimeoutRef.current = null;
          startRecording();
        }, 200);
      }
      return;
    }

    isSendingRef.current = true;
    setIsProcessing(true);
    setIsThinking(true);

    abortControllerRef.current = new AbortController();

    try {
      const wavBlob = encodeWAV(buffer);
      const form = new FormData();
      form.append("audio", wavBlob);
      form.append("conversation_id", currentChatId);
      form.append("lang", language);

      const res = await fetch(`${BACKEND_URL}/voice-chat`, {
        method: "POST",
        body: form,
        signal: abortControllerRef.current.signal,
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      onUserTranscript?.(data.user);
      onNewMessage?.({ user: data.user, assistant: data.assistant });
      setIsThinking(false);

      speakText(data.assistant, data.language || language);
    } catch (err) {
      if (err.name !== "AbortError") console.error(err);
      setIsThinking(false);
      if (!isSpeakingRef.current && !autoRestartTimeoutRef.current) {
        autoRestartTimeoutRef.current = setTimeout(() => {
          autoRestartTimeoutRef.current = null;
          startRecording();
        }, 200);
      }
    }

    isSendingRef.current = false;
    setIsProcessing(false);
  }

  function speakText(text, lang) {
    if (!text) return;
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      isSpeakingRef.current = true;
      onSpeakingChange?.(true);
      startMouthAnimation();
    };
    utterance.onend = () => {
      isSpeakingRef.current = false;
      onSpeakingChange?.(false);
      setAudioLevel(0);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      autoRestartTimeoutRef.current = setTimeout(() => {
        autoRestartTimeoutRef.current = null;
        startRecording();
      }, 300);
    };
    utterance.onerror = () => {
      isSpeakingRef.current = false;
      onSpeakingChange?.(false);
      setAudioLevel(0);
      autoRestartTimeoutRef.current = setTimeout(() => {
        autoRestartTimeoutRef.current = null;
        startRecording();
      }, 300);
    };

    window.speechSynthesis.speak(utterance);
  }

  function startMouthAnimation() {
    let start = performance.now();
    function animate() {
      if (!isSpeakingRef.current) return;
      const t = (performance.now() - start) / 1000;
      const level = (Math.sin(t * 20) + 1) / 2;
      setAudioLevel(level);
      animationFrameRef.current = requestAnimationFrame(animate);
    }
    animate();
  }

  function encodeWAV(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeString = (view, offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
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
    stopRecording,
    audioLevel,
  };
}
*/