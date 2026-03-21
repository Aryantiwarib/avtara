// // import { useRef, useState, useEffect } from "react";
// // import { v4 as uuidv4 } from "uuid";

// // export default function App() {
// //   const [conversations, setConversations] = useState([
// //     { id: uuidv4(), name: "New Chat", messages: [] }
// //   ]);
// //   const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
// //   const [isRecording, setIsRecording] = useState(false);
// //   const [isProcessing, setIsProcessing] = useState(false);

// //   // Audio refs
// //   const audioContext = useRef(null);
// //   const source = useRef(null);
// //   const processor = useRef(null);
// //   const stream = useRef(null);

// //   // Recording buffer and VAD
// //   const audioBuffer = useRef([]);
// //   const silenceTimer = useRef(null);
// //   const isSending = useRef(false);

// //   // VAD settings
// //   const SILENCE_THRESHOLD = 0.01;      // RMS below this is silence
// //   const SILENCE_DURATION = 1000;       // ms of silence to trigger send
// //   const MIN_AUDIO_LENGTH = 0.5 * 16000; // 0.5 seconds minimum

// //   // Get current chat messages
// //   const currentChat = conversations.find(c => c.id === currentChatId);
// //   const messages = currentChat ? currentChat.messages : [];

// //   // --- Audio Recording with VAD ---
// //   async function startRecording() {
// //     if (isRecording) return;
// //     try {
// //       audioContext.current = new AudioContext({ sampleRate: 16000 });
// //       stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
// //       source.current = audioContext.current.createMediaStreamSource(stream.current);

// //       processor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
// //       audioBuffer.current = [];

// //       processor.current.onaudioprocess = (e) => {
// //         const data = e.inputBuffer.getChannelData(0);
// //         audioBuffer.current.push(...data);

// //         // Simple VAD: compute RMS
// //         let sum = 0;
// //         for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
// //         const rms = Math.sqrt(sum / data.length);

// //         if (rms < SILENCE_THRESHOLD) {
// //           // Silence detected
// //           if (!silenceTimer.current) {
// //             silenceTimer.current = setTimeout(() => {
// //               sendAudioBuffer();
// //             }, SILENCE_DURATION);
// //           }
// //         } else {
// //           // Speech detected: clear silence timer
// //           if (silenceTimer.current) {
// //             clearTimeout(silenceTimer.current);
// //             silenceTimer.current = null;
// //           }
// //         }
// //       };

// //       source.current.connect(processor.current);
// //       processor.current.connect(audioContext.current.destination);
// //       setIsRecording(true);
// //     } catch (err) {
// //       console.error("Failed to start recording:", err);
// //     }
// //   }

// //   async function stopRecording(sendRemaining = true) {
// //     if (!isRecording) return;

// //     // Clear silence timer
// //     if (silenceTimer.current) {
// //       clearTimeout(silenceTimer.current);
// //       silenceTimer.current = null;
// //     }

// //     // Disconnect and close audio context
// //     if (processor.current) processor.current.disconnect();
// //     if (source.current) source.current.disconnect();
// //     if (stream.current) stream.current.getTracks().forEach(t => t.stop());
// //     if (audioContext.current && audioContext.current.state !== 'closed') {
// //       await audioContext.current.close();
// //     }

// //     setIsRecording(false);

// //     // Send any remaining audio if option is true and buffer not empty
// //     if (sendRemaining && audioBuffer.current.length >= MIN_AUDIO_LENGTH) {
// //       await sendAudioBuffer(true); // force send even if silence timer not triggered
// //     } else {
// //       audioBuffer.current = []; // discard
// //     }
// //   }

// //   async function sendAudioBuffer(force = false) {
// //     if (isSending.current) return;
// //     const buffer = audioBuffer.current;
// //     audioBuffer.current = [];   // reset for next utterance
// //     if (!force && buffer.length < MIN_AUDIO_LENGTH) return;   // too short

// //     isSending.current = true;
// //     setIsProcessing(true);

// //     try {
// //       const wavBlob = encodeWAV(buffer);
// //       const form = new FormData();
// //       form.append("audio", wavBlob);
// //       form.append("conversation_id", currentChatId);

// //       const res = await fetch("http://localhost:8000/voice-chat", {
// //         method: "POST",
// //         body: form
// //       });

// //       if (!res.ok) {
// //         const text = await res.text();
// //         console.error("Backend error:", text);
// //         return;
// //       }

// //       const data = await res.json();
// //       // Add messages to current chat
// //       setConversations(prev => prev.map(conv =>
// //         conv.id === currentChatId
// //           ? {
// //               ...conv,
// //               messages: [
// //                 ...conv.messages,
// //                 { role: "user", text: data.user },
// //                 { role: "ai", text: data.assistant }
// //               ]
// //             }
// //           : conv
// //       ));

// //       speak(data.assistant);
// //     } catch (err) {
// //       console.error("Network error:", err);
// //     } finally {
// //       isSending.current = false;
// //       setIsProcessing(false);
// //     }
// //   }

// //   // WAV encoding (unchanged)
// //   function encodeWAV(samples) {
// //     const buffer = new ArrayBuffer(44 + samples.length * 2);
// //     const view = new DataView(buffer);
// //     writeString(view, 0, "RIFF");
// //     view.setUint32(4, 36 + samples.length * 2, true);
// //     writeString(view, 8, "WAVE");
// //     writeString(view, 12, "fmt ");
// //     view.setUint32(16, 16, true);
// //     view.setUint16(20, 1, true);
// //     view.setUint16(22, 1, true);
// //     view.setUint32(24, 16000, true);
// //     view.setUint32(28, 32000, true);
// //     view.setUint16(32, 2, true);
// //     view.setUint16(34, 16, true);
// //     writeString(view, 36, "data");
// //     view.setUint32(40, samples.length * 2, true);
// //     let offset = 44;
// //     for (let s of samples) {
// //       const val = Math.max(-1, Math.min(1, s));
// //       view.setInt16(offset, val * 0x7fff, true);
// //       offset += 2;
// //     }
// //     return new Blob([view], { type: "audio/wav" });
// //   }

// //   function writeString(view, offset, str) {
// //     for (let i = 0; i < str.length; i++) {
// //       view.setUint8(offset + i, str.charCodeAt(i));
// //     }
// //   }

// //   function speak(text) {
// //     speechSynthesis.cancel();
// //     speechSynthesis.speak(new SpeechSynthesisUtterance(text));
// //   }

// //   // --- Chat Management ---
// //   function createNewChat() {
// //     const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
// //     setConversations([...conversations, newChat]);
// //     setCurrentChatId(newChat.id);
// //   }

// //   function switchChat(id) {
// //     // If currently recording, stop and discard buffer? We'll just switch, buffer resets.
// //     if (isRecording) {
// //       stopRecording(false); // stop without sending remaining audio
// //     }
// //     setCurrentChatId(id);
// //     audioBuffer.current = []; // clear buffer
// //   }

// //   function updateChatName(id, name) {
// //     setConversations(prev => prev.map(conv =>
// //       conv.id === id ? { ...conv, name } : conv
// //     ));
// //   }

// //   // Cleanup on unmount
// //   useEffect(() => {
// //     return () => {
// //       if (isRecording) stopRecording(false);
// //     };
// //   }, []);

// //   return (
// //     <div style={{ display: "flex", height: "100vh", fontFamily: "Arial" }}>
// //       {/* Sidebar */}
// //       <div style={{ width: 250, background: "#f4f4f4", padding: 10, overflowY: "auto" }}>
// //         <button onClick={createNewChat} style={{ width: "100%", padding: 10, marginBottom: 10 }}>
// //           + New Chat
// //         </button>
// //         {conversations.map(conv => (
// //           <div
// //             key={conv.id}
// //             onClick={() => switchChat(conv.id)}
// //             style={{
// //               padding: 10,
// //               marginBottom: 5,
// //               background: conv.id === currentChatId ? "#ddd" : "transparent",
// //               cursor: "pointer",
// //               borderRadius: 5,
// //               display: "flex",
// //               justifyContent: "space-between",
// //               alignItems: "center"
// //             }}
// //           >
// //             <input
// //               value={conv.name}
// //               onChange={(e) => updateChatName(conv.id, e.target.value)}
// //               onClick={(e) => e.stopPropagation()}
// //               style={{ border: "none", background: "transparent", width: "70%" }}
// //             />
// //           </div>
// //         ))}
// //       </div>

// //       {/* Main Chat Area */}
// //       <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 20 }}>
// //         <h2>🎤 Avatara Voice Assistant</h2>

// //         {/* Control Buttons */}
// //         <div style={{ marginBottom: 20 }}>
// //           {!isRecording ? (
// //             <button
// //               onClick={startRecording}
// //               disabled={isProcessing}
// //               style={{ padding: "10px 20px", fontSize: "16px", marginRight: 10 }}
// //             >
// //               🎙 Start Conversation
// //             </button>
// //           ) : (
// //             <button
// //               onClick={() => stopRecording(true)}
// //               disabled={isProcessing}
// //               style={{ padding: "10px 20px", fontSize: "16px", marginRight: 10 }}
// //             >
// //               ⏹ Stop Conversation
// //             </button>
// //           )}
// //           {isRecording && <span style={{ color: "red" }}>🔴 Recording... (speak now)</span>}
// //           {isProcessing && <span style={{ marginLeft: 10 }}>⏳ Processing...</span>}
// //         </div>

// //         {/* Messages */}
// //         <div style={{
// //           flex: 1,
// //           border: "1px solid #ddd",
// //           padding: 10,
// //           overflowY: "auto",
// //           borderRadius: 8,
// //           background: "#fafafa"
// //         }}>
// //           {messages.map((m, i) => (
// //             <div key={i} style={{
// //               display: "flex",
// //               justifyContent: m.role === "user" ? "flex-end" : "flex-start",
// //               marginBottom: 10
// //             }}>
// //               <div style={{
// //                 maxWidth: "70%",
// //                 padding: "8px 12px",
// //                 borderRadius: 18,
// //                 background: m.role === "user" ? "#cfe2ff" : "#e5e5e5",
// //                 color: "#000"
// //               }}>
// //                 {m.text}
// //               </div>
// //             </div>
// //           ))}
// //         </div>

// //         {/* Hint */}
// //         <p style={{ color: "#666", fontSize: "0.9em", marginTop: 10 }}>
// //           {isRecording
// //             ? "Speak naturally – I'll respond when you pause for 1 second."
// //             : "Click 'Start Conversation' to begin."}
// //         </p>
// //       </div>
// //     </div>
// //   );
// // }





// import { useRef, useState, useEffect } from "react";
// import { v4 as uuidv4 } from "uuid";

// // ElevenLabs config
// const ELEVENLABS_API_KEY = import.meta.env.REACT_APP_ELEVENLABS_API_KEY || "";
// const ADAM_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

// export default function App() {
//   const [conversations, setConversations] = useState([
//     { id: uuidv4(), name: "New Chat", messages: [] }
//   ]);
//   const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
//   const [isRecording, setIsRecording] = useState(false);
//   const [isProcessing, setIsProcessing] = useState(false);
//   const [isTTSLoading, setIsTTSLoading] = useState(false);
//   const [isThinking, setIsThinking] = useState(false);

//   // Audio refs
//   const audioContext = useRef(null);
//   const source = useRef(null);
//   const processor = useRef(null);
//   const stream = useRef(null);
//   const audioBuffer = useRef([]);
//   const silenceTimer = useRef(null);
//   const isSending = useRef(false);
//   const abortController = useRef(null);
//   const isSpeaking = useRef(false); // true while TTS playing or preparing

//   // VAD settings
//   const SILENCE_THRESHOLD = 0.03;        // higher = less sensitive
//   const SILENCE_DURATION = 700;           // 700ms silence triggers send
//   const MIN_AUDIO_LENGTH = 0.5 * 16000;   // 0.5 seconds
//   const MIN_RMS = 0.02;                   // ignore audio below this energy

//   const currentChat = conversations.find(c => c.id === currentChatId);
//   const messages = currentChat ? currentChat.messages : [];

//   // --- Audio Recording with VAD ---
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
//         // Block mic while assistant is speaking OR preparing TTS
//         if (isSpeaking.current || isTTSLoading) return;

//         const data = e.inputBuffer.getChannelData(0);
//         audioBuffer.current.push(...data);

//         // Compute RMS for this chunk
//         let sum = 0;
//         for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
//         const rms = Math.sqrt(sum / data.length);

//         if (rms < SILENCE_THRESHOLD) {
//           // Silence detected
//           if (!silenceTimer.current) {
//             silenceTimer.current = setTimeout(() => sendAudioBuffer(), SILENCE_DURATION);
//           }
//         } else {
//           // Speech detected: clear silence timer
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

//     // Cancel any ongoing TTS
//     if (isSpeaking.current) {
//       window.speechSynthesis.cancel();
//       isSpeaking.current = false;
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
//     audioBuffer.current = []; // reset for next utterance

//     // Minimum length check
//     if (!force && buffer.length < MIN_AUDIO_LENGTH) return;

//     // Energy check – ignore very quiet audio (noise)
//     const rms = Math.sqrt(buffer.reduce((sum, val) => sum + val * val, 0) / buffer.length);
//     if (!force && rms < MIN_RMS) return;

//     // Abort any previous request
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
//         console.log("Previous request aborted due to new speech.");
//       } else {
//         console.error("Network error:", err);
//       }
//       setIsThinking(false);
//     } finally {
//       isSending.current = false;
//       setIsProcessing(false);
//     }
//   }

//   // --- ElevenLabs TTS ---
//   async function speakElevenLabs(text) {
//     isSpeaking.current = true;    // block mic immediately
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
//         audio.onerror = (err) => {
//           URL.revokeObjectURL(audioUrl);
//           reject(err);
//         };
//         audio.play().catch(reject);
//       });
//     } catch (err) {
//       console.error("ElevenLabs error:", err);
//       fallbackSpeak(text);
//     } finally {
//       isSpeaking.current = false;
//       setIsTTSLoading(false);
//     }
//   }

//   function fallbackSpeak(text) {
//     isSpeaking.current = true;
//     const utterance = new SpeechSynthesisUtterance(text);
//     utterance.onend = () => { isSpeaking.current = false; };
//     utterance.onerror = () => { isSpeaking.current = false; };
//     window.speechSynthesis.speak(utterance);
//   }

//   // WAV encoding (unchanged)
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

//   // --- Chat Management ---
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
//     <div style={{ display: "flex", height: "100vh", fontFamily: "Arial" }}>
//       {/* Sidebar */}
//       <div style={{ width: 280, background: "#f4f4f4", padding: 10, overflowY: "auto" }}>
//         <button onClick={createNewChat} style={{ width: "100%", padding: 10, marginBottom: 10 }}>
//           + New Chat
//         </button>
//         {conversations.map(conv => (
//           <div
//             key={conv.id}
//             onClick={() => switchChat(conv.id)}
//             style={{
//               padding: 10,
//               marginBottom: 5,
//               background: conv.id === currentChatId ? "#ddd" : "transparent",
//               cursor: "pointer",
//               borderRadius: 5,
//               display: "flex",
//               justifyContent: "space-between",
//               alignItems: "center"
//             }}
//           >
//             <input
//               value={conv.name}
//               onChange={(e) => updateChatName(conv.id, e.target.value)}
//               onClick={(e) => e.stopPropagation()}
//               style={{ border: "none", background: "transparent", width: "70%" }}
//             />
//           </div>
//         ))}

//         {/* ElevenLabs Status */}
//         <div style={{ marginTop: 20, borderTop: "1px solid #ccc", paddingTop: 10 }}>
//           {!ELEVENLABS_API_KEY && (
//             <p style={{ color: "orange", fontSize: "0.9em" }}>
//               ⚠️ ElevenLabs API key not found in .env
//             </p>
//           )}
//           {ELEVENLABS_API_KEY && (
//             <p style={{ color: "green", fontSize: "0.9em" }}>
//               ✅ ElevenLabs enabled (Adam voice)
//             </p>
//           )}
//         </div>
//       </div>

//       {/* Main Chat Area */}
//       <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 20 }}>
//         <h2>🎤 Avatara Voice Assistant</h2>

//         <div style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 15 }}>
//           {!isRecording ? (
//             <button
//               onClick={startRecording}
//               disabled={isProcessing || isTTSLoading}
//               style={{ padding: "10px 20px", fontSize: "16px" }}
//             >
//               🎙 Start Conversation
//             </button>
//           ) : (
//             <button
//               onClick={() => stopRecording(true)}
//               disabled={isProcessing || isTTSLoading}
//               style={{ padding: "10px 20px", fontSize: "16px" }}
//             >
//               ⏹ Stop Conversation
//             </button>
//           )}
//           {isRecording && <span style={{ color: "red" }}>🔴 Recording...</span>}
//           {isThinking && <span style={{ color: "orange" }}>🤔 Thinking...</span>}
//           {(isProcessing || isTTSLoading) && !isThinking && <span>⏳ Processing...</span>}
//         </div>

//         {/* Messages */}
//         <div style={{
//           flex: 1,
//           border: "1px solid #ddd",
//           padding: 10,
//           overflowY: "auto",
//           borderRadius: 8,
//           background: "#fafafa"
//         }}>
//           {messages.map((m, i) => (
//             <div key={i} style={{
//               display: "flex",
//               justifyContent: m.role === "user" ? "flex-end" : "flex-start",
//               marginBottom: 10
//             }}>
//               <div style={{
//                 maxWidth: "70%",
//                 padding: "8px 12px",
//                 borderRadius: 18,
//                 background: m.role === "user" ? "#cfe2ff" : "#e5e5e5",
//                 color: "#000",
//                 whiteSpace: "pre-wrap",
//                 wordBreak: "break-word"
//               }}>
//                 {m.text}
//               </div>
//             </div>
//           ))}
//         </div>

//         <p style={{ color: "#666", fontSize: "0.9em", marginTop: 10 }}>
//           {isRecording
//             ? "Speak naturally – I'll respond when you pause. You can interrupt me anytime."
//             : "Click 'Start Conversation' to begin."}
//         </p>
//       </div>
//     </div>
//   );
// }























import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import Avatar from "./AvtaraAws.jsx";

export default function App() {
  const [visemes, setVisemes] = useState(null);
  const [audio, setAudio] = useState(null);

const speak = async () => {
  try {
    const res = await fetch("http://localhost:5001/speak", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: "Hello, I am Avtara, your virtual assistant. How can I help you today?"
      })
    });

    if (!res.ok) {
      throw new Error("Server error");
    }

    const data = await res.json();
    console.log(data);

    // 🎧 AUDIO
    const audioObj = new Audio(
      "data:audio/mp3;base64," + data.audio
    );

    // 🧠 VISEMES
    const visemeArray = data.visemes
      .trim()
      .split("\n")
      .map((v) => JSON.parse(v));

    setAudio(audioObj);
    setVisemes(visemeArray);

    // ▶️ Play audio
    audioObj.play();

  } catch (err) {
    console.error("❌ Fetch error:", err);
  }
};

  return (
    <>
      <button
        onClick={speak}
        style={{
          position: "absolute",
          zIndex: 10,
          top: 20,
          left: 20
        }}
      >
        Speak
      </button>

      <Canvas camera={{ position: [0, 1.5, 3] }}>
        <ambientLight intensity={1} />
        <Suspense fallback={null}>
          <Avatar visemes={visemes} audio={audio} />
        </Suspense>
      </Canvas>
    </>
  );
}