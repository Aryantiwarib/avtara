import { socket } from "../services/socket";

let audioContext;
let workletNode;
let source;

export async function startMic(sessionId) {
  audioContext = new AudioContext({ sampleRate: 16000 });

  await audioContext.audioWorklet.addModule(
    "/src/components/audioWorklet.js"
  );

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

  source = audioContext.createMediaStreamSource(stream);
  workletNode = new AudioWorkletNode(audioContext, "mic-processor");

  workletNode.port.onmessage = e => {
    const chunk = Array.from(e.data);
    socket.emit("audio_chunk", { session_id: sessionId, audio: chunk });
  };

  source.connect(workletNode);
  workletNode.connect(audioContext.destination);

  socket.emit("start_voice", { session_id: sessionId });
}

export function stopMic(sessionId) {
  socket.emit("interrupt", { session_id: sessionId });

  if (audioContext && audioContext.state !== "closed") {
    audioContext.close();
  }
}
