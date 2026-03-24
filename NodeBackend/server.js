import express from "express";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// Split text into smaller chunks (sentences/clauses)
function splitText(text) {
  return text
    .replace(/\n/g, " ")
    .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
    .flatMap(sentence => {
      // Split long sentences into clauses (by commas, semicolons, etc.)
      const clauses = sentence.split(/(?<=[,;:—])/);
      return clauses.filter(c => c.trim().length > 0);
    });
}

const polly = new PollyClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_KEY
  }
});

// Voice mapping
const VOICE_MAP = {
  en: "Matthew",   // English (US)
  hi: "Kajal"      // Hindi (India)
};

app.get("/", (req, res) => {
  res.send("Polly TTS Server");
});

// Streaming endpoint – returns all chunks in one response
app.post("/speak-stream", async (req, res) => {
  try {
    let { text, lang } = req.body;
    if (!text) return res.status(400).json({ error: "Text is required" });
    if (!lang) lang = "en";

    const voiceId = VOICE_MAP[lang] || "Kajal";
    const chunks = splitText(text);
    const results = [];

    for (const chunk of chunks) {
      const ssmlText = `<speak>${chunk}</speak>`;

      const audioCommand = new SynthesizeSpeechCommand({
        Text: ssmlText,
        TextType: "ssml",
        OutputFormat: "mp3",
        VoiceId: voiceId,
        Engine: "neural"
      });

      const visemeCommand = new SynthesizeSpeechCommand({
        Text: ssmlText,
        TextType: "ssml",
        OutputFormat: "json",
        VoiceId: voiceId,
        Engine: "neural",
        SpeechMarkTypes: ["viseme"]
      });

      const [audioData, visemeData] = await Promise.all([
        polly.send(audioCommand),
        polly.send(visemeCommand)
      ]);

      const audioArray = await audioData.AudioStream.transformToByteArray();
      const audioBase64 = Buffer.from(audioArray).toString("base64");

      let visemes = [];
      if (visemeData.AudioStream) {
        const visemeArray = await visemeData.AudioStream.transformToByteArray();
        const raw = Buffer.from(visemeArray).toString().trim().split("\n");
        visemes = raw.map(line => JSON.parse(line));
      }

      results.push({ audio: audioBase64, visemes });
    }

    res.json({ chunks: results });
  } catch (err) {
    console.error("Polly synthesis error:", err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 TTS server on port ${PORT}`));