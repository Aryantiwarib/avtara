import { useRef, useState, useEffect, Suspense } from "react";
import { v4 as uuidv4 } from "uuid";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Avatar from "./AUI";
import VoiceAssistant from "./VoiceAss";

// Camera Manager component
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

export default function AppWithAvatar() {
  const [conversations, setConversations] = useState([
    { id: uuidv4(), name: "New Chat", messages: [] }
  ]);
  const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
  const [avatarTalking, setAvatarTalking] = useState(false);
  const [closeView, setCloseView] = useState(false);
  const [initialGreetingDone, setInitialGreetingDone] = useState(false);

  const currentChat = conversations.find(c => c.id === currentChatId);
  const messages = currentChat ? currentChat.messages : [];

  // Handle new messages from voice assistant
  const handleNewMessage = ({ user, assistant }) => {
    setConversations(prev => prev.map(conv =>
      conv.id === currentChatId
        ? {
            ...conv,
            messages: [
              ...conv.messages,
              { role: "user", text: user },
              { role: "ai", text: assistant }
            ]
          }
        : conv
    ));
  };

  // Voice assistant controls
  const {
    isRecording,
    isThinking,
    startRecording,
    stopRecording,
  } = VoiceAssistant({
    currentChatId,
    onNewMessage: handleNewMessage,
    onSpeakingChange: setAvatarTalking,
  });

  // Initial greeting (speak after 3 seconds)
  useEffect(() => {
    if (initialGreetingDone) return;
    const timer = setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance("Namaste");
      utterance.onstart = () => setAvatarTalking(true);
      utterance.onend = () => setAvatarTalking(false);
      window.speechSynthesis.speak(utterance);
      setInitialGreetingDone(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Chat management
  function createNewChat() {
    const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
    setConversations([...conversations, newChat]);
    setCurrentChatId(newChat.id);
  }

  function switchChat(id) {
    if (isRecording) stopRecording(false);
    setCurrentChatId(id);
  }

  function updateChatName(id, name) {
    setConversations(prev => prev.map(conv =>
      conv.id === id ? { ...conv, name } : conv
    ));
  }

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