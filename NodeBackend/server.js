import express from "express";
import {
  PollyClient,
  SynthesizeSpeechCommand
} from "@aws-sdk/client-polly";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

const polly = new PollyClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_KEY
  }
});

// Health check
app.get("/", (req, res) => {
  res.send("Hello from the backend! 🌐");
});

// Main TTS endpoint
app.post("/speak", async (req, res) => {
  try {
    let { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    console.log("📝 Text received:", text);

    const ssmlText = `<speak>${text}</speak>`;

    const audioCommand = new SynthesizeSpeechCommand({
      Text: ssmlText,
      TextType: "ssml",
      OutputFormat: "mp3",
      VoiceId: "Matthew",
      Engine: "neural"
    });

    const visemeCommand = new SynthesizeSpeechCommand({
      Text: ssmlText,
      TextType: "ssml",
      OutputFormat: "json",
      VoiceId: "Matthew",
      Engine: "neural",
      SpeechMarkTypes: ["viseme"]
    });

    const [audioData, visemeData] = await Promise.all([
      polly.send(audioCommand),
      polly.send(visemeCommand)
    ]);

    if (!audioData.AudioStream) {
      throw new Error("No AudioStream returned from Polly");
    }

    const audioArray = await audioData.AudioStream.transformToByteArray();
    const audioBuffer = Buffer.from(audioArray);

    // ✅ Parse visemes properly
    let visemes = [];

    if (visemeData.AudioStream) {
      const visemeArray = await visemeData.AudioStream.transformToByteArray();
      const visemeBuffer = Buffer.from(visemeArray);

      const raw = visemeBuffer.toString().trim().split("\n");

      visemes = raw
        .map(line => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }

    res.json({
      audio: audioBuffer.toString("base64"),
      visemes
    });

  } catch (err) {
    console.error("🔥 Polly synthesis error:", err);
    res.status(500).json({
      error: err.message || "Speech generation failed"
    });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));