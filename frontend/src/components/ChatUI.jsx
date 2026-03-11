import { useEffect, useState } from "react";
import { socket } from "../services/socket";

export default function ChatUI() {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    socket.on("user_text", text => {
      setMessages(m => [...m, { role: "user", text }]);
    });

    socket.on("assistant_text", text => {
      setMessages(m => [...m, { role: "ai", text }]);
    });
  }, []);

  return (
    <div>
      {messages.map((m, i) => (
        <div key={i}>
          <b>{m.role === "user" ? "You" : "AI"}:</b> {m.text}
        </div>
      ))}
    </div>
  );
}
