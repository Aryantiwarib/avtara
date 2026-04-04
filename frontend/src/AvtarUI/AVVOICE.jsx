// import { useRef, useState, useEffect, Suspense } from "react";
// import { v4 as uuidv4 } from "uuid";
// import { Canvas, useThree } from "@react-three/fiber";
// import { OrbitControls } from "@react-three/drei";
// import Avatar from "./AVtaraUIpart";
// import VoiceAssistant from "./VoiceAssPart";

// // Camera Manager component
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

// export default function AppWithAvatar() {
//   const [conversations, setConversations] = useState([
//     { id: uuidv4(), name: "New Chat", messages: [] }
//   ]);
//   const [currentChatId, setCurrentChatId] = useState(conversations[0].id);
//   const [avatarTalking, setAvatarTalking] = useState(false);
//   const [closeView, setCloseView] = useState(false);
//   const [initialGreetingDone, setInitialGreetingDone] = useState(false);

//   const currentChat = conversations.find(c => c.id === currentChatId);
//   const messages = currentChat ? currentChat.messages : [];

//   // Handle new messages from voice assistant
//   const handleNewMessage = ({ user, assistant }) => {
//     setConversations(prev => prev.map(conv =>
//       conv.id === currentChatId
//         ? {
//             ...conv,
//             messages: [
//               ...conv.messages,
//               { role: "user", text: user },
//               { role: "ai", text: assistant }
//             ]
//           }
//         : conv
//     ));
//   };

//   // Voice assistant controls – now includes all returned fields
// const {
//   isRecording,
//   isProcessing,
//   isTTSLoading,
//   isThinking,
//   startRecording,
//   stopRecording,
//   audioLevel, // 🔥 ADD THIS
// } = VoiceAssistant({
//   currentChatId,
//   onNewMessage: handleNewMessage,
//   onSpeakingChange: setAvatarTalking,
// });

//   // Initial greeting (speak after 3 seconds)
//   useEffect(() => {



//   }, []);

//   // Chat management
//   function createNewChat() {
//     const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
//     setConversations([...conversations, newChat]);
//     setCurrentChatId(newChat.id);
//   }

//   function switchChat(id) {
//     if (isRecording) stopRecording(false);
//     setCurrentChatId(id);
//   }

//   function updateChatName(id, name) {
//     setConversations(prev => prev.map(conv =>
//       conv.id === id ? { ...conv, name } : conv
//     ));
//   }

//   return (
//     <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
//       <Canvas camera={{ position: [0, 7, 6], fov: 30 }}>
//         <CameraManager closeView={closeView} />
//         <ambientLight intensity={1} />
//         <directionalLight position={[5, 5, 5]} intensity={1} />
//         <Suspense fallback={null}>
//           <Avatar isTalking={avatarTalking} audioLevel={audioLevel} />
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















//////////////////////// 3D BACKGROUND //////////////////////

// import { useState, Suspense } from "react";
// import { Canvas } from "@react-three/fiber";
// import {
//   OrbitControls,
//   Environment,
//   Sparkles,
//   ContactShadows,
// } from "@react-three/drei";
// import Avatar from "./AVtaraUIpart";

// export default function AppWithAvatar() {
//   const [avatarTalking, setAvatarTalking] = useState(false);

//   // 🌄 Background state
//   const [bg, setBg] = useState("/christmas_photo_studio_01_4k.hdr");

//   // UI states
//   const [openMain, setOpenMain] = useState(false);
//   const [openBg, setOpenBg] = useState(false);

//   // Background options
//   const backgrounds = [
//     {
//       name: "Studio",
//       url: "/christmas_photo_studio_01_4k.hdr",
//       preview: "/preview1.jpg",
//     },
//     {
//       name: "Bay",
//       url: "/golden_bay_4k.hdr",
//       preview: "/preview2.jpg",
//     },
//     {
//       name: "Room",
//       url: "/ferndale_studio_11_4k.hdr",
//       preview: "/preview3.jpg",
//     },
//     {
//       name: "Sunset",
//       url: "/bambanani_sunset_4k.hdr",
//       preview: "/preview4.jpg",
//     },
//   ];

//   return (
//     <div className="w-screen h-screen relative bg-black">
//       {/* ================= RIGHT PANEL ================= */}
//       <div className="absolute right-6 top-1/4 flex flex-col gap-4 z-10">

//         {/* FEATURES CARD */}
//         <div
//           onClick={() => setOpenMain(!openMain)}
//           className="w-44 h-20 bg-white/10 backdrop-blur-md text-white
//                      rounded-2xl px-5 py-4 flex flex-col justify-between
//                      cursor-pointer hover:scale-105 transition
//                      shadow-xl border border-white/20"
//         >
//           <span className="text-lg font-semibold">Features</span>
//           <span className="text-right text-xl">⬇️</span>
//         </div>

//         {/* BACKGROUND CARD */}
//         {openMain && (
//           <div
//             onClick={() => setOpenBg(!openBg)}
//             className="w-44 h-20 bg-white/10 backdrop-blur-md text-white
//                        rounded-2xl px-5 py-4 flex flex-col justify-between
//                        cursor-pointer hover:scale-105 transition
//                        shadow-xl border border-white/20"
//           >
//             <span className="text-md font-medium">Background</span>
//             <span className="text-right text-xl">⬇️</span>
//           </div>
//         )}

//         {/* BACKGROUND LIST (SCROLLABLE) */}
//         {openBg && (
//           <div className="max-h-64 overflow-y-auto flex flex-col gap-3 pr-2">

//             {backgrounds.map((item, i) => (
//               <div
//                 key={i}
//                 onClick={() => setBg(item.url)}
//                 className="w-44 h-28 rounded-2xl overflow-hidden cursor-pointer
//                            hover:scale-105 transition shadow-lg border border-white/20"
//               >
//                 {/* IMAGE */}
//                 <div
//                   className="w-full h-full bg-cover bg-center flex items-end"
//                   style={{ backgroundImage: `url(${item.preview})` }}
//                 >
//                   <div className="w-full bg-black/50 text-white text-sm p-2">
//                     {item.name}
//                   </div>
//                 </div>
//               </div>
//             ))}

//           </div>
//         )}

//       </div>

//       {/* ================= 3D SCENE ================= */}
//       <Canvas camera={{ position: [0, 1.6, 3], fov: 38 }}>
//         <Suspense fallback={null}>
//           <Environment files={bg} background intensity={1} />
//         </Suspense>

//         <ambientLight intensity={0.3} />
//         <directionalLight position={[2, 5, 2]} intensity={0.8} />

//         <Sparkles count={30} scale={6} size={2} speed={0.2} />

//         <Suspense fallback={null}>
//           <group position={[0, -1.2, 0]}>
//             <Avatar isTalking={avatarTalking} />
//           </group>
//         </Suspense>

//         <ContactShadows
//           position={[0, -1.2, 0]}
//           opacity={0.4}
//           scale={10}
//           blur={2}
//         />

//         <OrbitControls enablePan={false} enableZoom={false} />
//       </Canvas>
//     </div>
//   );
// }


/////////////////// complete UI ON TOP











///////////////////////////////




import { useRef, useState, useEffect, Suspense } from "react";
import ReactMarkdown from 'react-markdown';
import { v4 as uuidv4 } from "uuid";
import { Canvas, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  Sparkles,
  ContactShadows,
} from "@react-three/drei";
import Avatar from "./AVtaraUIpart";
import VoiceAssistant from "./VoiceAssPart";

// 🎥 Camera Manager
function CameraManager({ closeView }) {
  const { camera } = useThree();

  useEffect(() => {
    if (closeView) {
      camera.position.set(0, 4.6, 2.4);
      camera.lookAt(0, 4.5, 0);
    } else {
      camera.position.set(0, 1.6, 3);
      camera.lookAt(0, 1.2, 0);
    }
  }, [closeView, camera]);

  return null;
}

export default function AppWithAvatar() {
  // ================= CHAT =================
  const [conversations, setConversations] = useState([
    { id: uuidv4(), name: "New Chat", messages: [] },
  ]);
  const [currentChatId, setCurrentChatId] = useState(conversations[0].id);

  const currentChat = conversations.find(c => c.id === currentChatId);
  const messages = currentChat ? currentChat.messages : [];

  // Temporary user message shown while recording/processing
  const [currentUserText, setCurrentUserText] = useState("");

  // Language state
  const [selectedLanguage, setSelectedLanguage] = useState("en");

  function handleNewMessage({ user, assistant }) {
    // Append the user message (final) and assistant message to the conversation
    setConversations(prev =>
      prev.map(conv =>
        conv.id === currentChatId
          ? {
              ...conv,
              messages: [
                ...conv.messages,
                { role: "user", text: user },
                { role: "ai", text: assistant },
              ],
            }
          : conv
      )
    );
    // Clear the temporary user text
    setCurrentUserText("");
  }

  function createNewChat() {
    const newChat = { id: uuidv4(), name: "New Chat", messages: [] };
    setConversations([...conversations, newChat]);
    setCurrentChatId(newChat.id);
    setCurrentUserText(""); // clear pending text
  }

  function switchChat(id) {
    setCurrentChatId(id);
    setCurrentUserText(""); // clear pending text when switching chats
  }

  function renameChat(id, newName) {
    setConversations(prev =>
      prev.map(conv =>
        conv.id === id ? { ...conv, name: newName } : conv
      )
    );
  }

  // ================= AVATAR =================
  const [avatarTalking, setAvatarTalking] = useState(false);
  const [closeView, setCloseView] = useState(false);

  const {
    isRecording,
    isProcessing,
    isThinking,
    startRecording,
    stopRecording,
    audioLevel,
  } = VoiceAssistant({
    currentChatId,
    onNewMessage: handleNewMessage,
    onSpeakingChange: setAvatarTalking,
    language: selectedLanguage,
    // When user starts recording, we clear any previous temporary text
    onRecordingStart: () => setCurrentUserText(""),
    // When we get the final user transcript (before sending to LLM)
    onUserTranscript: (text) => setCurrentUserText(text),
  });

  // ================= SIDEBAR =================
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingChatId, setEditingChatId] = useState(null);
  const [editName, setEditName] = useState("");

  // ================= BACKGROUND =================
  const [bg, setBg] = useState("/christmas_photo_studio_01_4k.hdr");
  const [openMain, setOpenMain] = useState(false);
  const [openBg, setOpenBg] = useState(false);

  const backgrounds = [
    { name: "Studio", url: "/christmas_photo_studio_01_4k.hdr", preview: "/preview1.jpg" },
    { name: "Bay", url: "/golden_bay_4k.hdr", preview: "/preview2.jpg" },
    { name: "Room", url: "/ferndale_studio_11_4k.hdr", preview: "/preview3.jpg" },
  ];

  return (
    <div className="w-screen h-screen flex bg-black">
      {/* ================= SIDEBAR ================= */}
      <div
        className={`absolute left-4 top-4 h-[90%] w-72
        bg-white/10 backdrop-blur-md text-white
        p-4 flex flex-col gap-4 rounded-2xl
        border border-white/20 shadow-xl
        transition-all duration-300 z-20
        ${sidebarOpen ? "translate-x-0" : "-translate-x-[110%]"}`}
      >
        <div className="flex justify-between">
          <span className="font-semibold text-lg">Chats</span>
          <button onClick={() => setSidebarOpen(false)}>❌</button>
        </div>

        <button onClick={createNewChat} className="bg-white/10 p-2 rounded-lg">
          + New Chat
        </button>

        {/* Language Selector */}
        <div className="flex flex-col gap-1">
          <label htmlFor="language" className="text-sm">Language</label>
          <select
            id="language"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="bg-white/20 p-2 rounded"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>

        {!isRecording ? (
          <button onClick={startRecording} className="bg-green-500 p-2 rounded-lg">
            🎙 Start
          </button>
        ) : (
          <button onClick={() => stopRecording(true)} className="bg-red-500 p-2 rounded-lg">
            ⏹ Stop
          </button>
        )}

        <button onClick={() => setCloseView(v => !v)} className="bg-white/10 p-2 rounded-lg">
          Toggle View
        </button>

        {/* Chats */}
        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <div
              key={conv.id}
              className={`p-2 rounded cursor-pointer flex justify-between items-center ${
                conv.id === currentChatId ? "bg-white/20" : ""
              }`}
            >
              {editingChatId === conv.id ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={() => {
                    if (editName.trim()) renameChat(conv.id, editName);
                    setEditingChatId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (editName.trim()) renameChat(conv.id, editName);
                      setEditingChatId(null);
                    }
                  }}
                  className="bg-black/50 text-white px-2 py-1 rounded"
                  autoFocus
                />
              ) : (
                <span onClick={() => switchChat(conv.id)} className="flex-1">
                  {conv.name}
                </span>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingChatId(conv.id);
                  setEditName(conv.name);
                }}
                className="text-xs text-gray-300 hover:text-white"
              >
                ✏️
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* OPEN BUTTON */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="absolute left-4 top-4 z-20 bg-white/10 px-4 py-2 rounded-xl text-white"
        >
          ☰
        </button>
      )}

      {/* ================= MAIN ================= */}
      <div className="flex-1 relative">
        {/* 💬 CHAT CARD – positioned on the RIGHT side */}
        <div className="absolute bottom-6 right-6 w-[500px] max-h-[300px]
                        bg-white/10 backdrop-blur-md text-white
                        rounded-2xl p-4 overflow-y-auto
                        border border-white/20 shadow-xl z-10 space-y-2">
          {isRecording && <div className="text-red-400 text-sm">🔴 Recording...</div>}
          {isProcessing && <div className="text-yellow-400 text-sm">⚙️ Processing...</div>}
          {isThinking && <div className="text-orange-400 text-sm">🤔 Thinking...</div>}
          {avatarTalking && <div className="text-green-400 text-sm">🗣 Speaking...</div>}

          {messages.length === 0 && !currentUserText && (
            <div className="text-center text-gray-400">No messages yet</div>
          )}

          {/* Render all messages */}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`px-3 py-2 rounded-xl max-w-[70%] ${
                  m.role === "user"
                    ? "bg-blue-500"
                    : "bg-white/20"
                }`}
              >
                <ReactMarkdown>{m.text}</ReactMarkdown>
              </div>
            </div>
          ))}

          {/* Show temporary user message while recording/processing */}
          {currentUserText && (
            <div className="flex justify-end">
              <div className="px-3 py-2 rounded-xl max-w-[70%] bg-blue-500">
                {currentUserText}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL (Features) – unchanged */}
        <div className="absolute right-6 top-1/4 flex flex-col gap-4 z-10">
          <div
            onClick={() => setOpenMain(!openMain)}
            className="w-44 h-20 bg-white/10 backdrop-blur-md text-white rounded-2xl p-4 cursor-pointer"
          >
            Features ⬇️
          </div>
          {openMain && (
            <div
              onClick={() => setOpenBg(!openBg)}
              className="w-44 h-20 bg-white/10 backdrop-blur-md text-white rounded-2xl p-4 cursor-pointer"
            >
              Background ⬇️
            </div>
          )}
          {openBg && (
            <div className="max-h-64 overflow-y-auto flex flex-col gap-3">
              {backgrounds.map((item, i) => (
                <div
                  key={i}
                  onClick={() => setBg(item.url)}
                  className="w-44 h-28 rounded-xl overflow-hidden cursor-pointer"
                >
                  <div
                    className="w-full h-full bg-cover bg-center flex items-end"
                    style={{ backgroundImage: `url(${item.preview})` }}
                  >
                    <div className="w-full bg-black/50 text-white p-2">
                      {item.name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ================= 3D ================= */}
        <Canvas camera={{ position: [0, 1.6, 3], fov: 38 }}>
          <CameraManager closeView={closeView} />
          <Suspense fallback={null}>
            <Environment files={bg} background intensity={1} />
          </Suspense>
          <ambientLight intensity={0.3} />
          <directionalLight position={[2, 5, 2]} intensity={0.8} />
          <Sparkles count={30} scale={6} size={2} speed={0.2} />
          <Suspense fallback={null}>
            <group position={[0, -3.7, 0]}>
              <Avatar isTalking={avatarTalking} audioLevel={audioLevel} />
            </group>
          </Suspense>
          <ContactShadows position={[0, -1.2, 0]} opacity={0.4} scale={10} blur={2} />
          <OrbitControls enablePan={false} enableZoom={false} />
        </Canvas>
      </div>
    </div>
  );
}