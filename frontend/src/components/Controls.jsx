import { startMic, stopMic } from "./VoiceInput";

export default function Controls({ sessionId }) {
  return (
    <div>
      <button onClick={() => startMic(sessionId)}>🎤 Start</button>
      <button onClick={() => stopMic(sessionId)}>⛔ Stop</button>
    </div>
  );
}
