
import express from "express";
import cors from "cors";
import * as googleTTS from "@sefinek/google-tts-api";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "online",
    agent: "Mystivora AI Agent",
    message: "Backend is running!"
  });
});

// Generate AI video script with Gemini
app.post("/create-video", async (req, res) => {
  try {
    const { topic, language, style, duration } = req.body || {};

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: "Please enter a video topic." });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is missing in Render."
      });
    }

    const selectedLanguage = language || "Hindi";
    const selectedStyle = style || "3D Mythological Cartoon";
    const selectedDuration = duration || "60 Seconds";

    const prompt = `
You are an expert YouTube Shorts script writer.
Create a powerful, engaging and suspenseful video voice-over script.

TOPIC: ${topic}
LANGUAGE: ${selectedLanguage}
VIDEO STYLE: ${selectedStyle}
VIDEO DURATION: ${selectedDuration}

RULES:
- Write entirely in ${selectedLanguage}.
- Start with a powerful hook in the first second.
- Create curiosity and suspense.
- Keep the storytelling engaging and accurate.
- Match the requested video duration.
- End with a strong comment call to action.
- Do not include scene prompts or explanations.
- Return only the final voice-over script.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 4096
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    const script = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!script) {
      return res.status(500).json({
        error: "Gemini returned an empty script."
      });
    }

    return res.json({
      status: "success",
      message: "AI script generated successfully!",
      topic,
      language: selectedLanguage,
      style: selectedStyle,
      duration: selectedDuration,
      script
    });

  } catch (error) {
    console.error("Gemini Server Error:", error);
    return res.status(500).json({
      error: "Something went wrong while generating the script."
    });
  }
});

// Hindi voice list
app.get("/voices", (req, res) => {
  return res.json({
    status: "success",
    voices: [
      {
        voice_id: "hi",
        name: "Google Hindi Voice",
        category: "Hindi",
        preview_url: ""
      }
    ]
  });
});

// Generate Hindi MP3 with Google TTS
app.post("/generate-voice", async (req, res) => {
  try {
    const { text } = req.body || {};

    if (!text || !text.trim()) {
      return res.status(400).json({
        error: "Please provide a script first."
      });
    }

    if (text.length > 5000) {
      return res.status(400).json({
        error: "Script is too long. Please use 5000 characters or fewer."
      });
    }

    const audioParts = await googleTTS.getAllAudioBase64(
      text.trim(),
      {
        lang: "hi",
        slow: false,
        timeout: 20000,
        splitPunct: "।,!?;:"
      }
    );

    if (!audioParts || audioParts.length === 0) {
      return res.status(500).json({
        error: "Google TTS returned no audio."
      });
    }

    const audioBuffers = audioParts.map(part =>
      Buffer.from(part.base64, "base64")
    );

    const audioBuffer = Buffer.concat(audioBuffers);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="mystivora-hindi-voice.mp3"'
    );
    res.setHeader("Content-Length", audioBuffer.length);

    return res.send(audioBuffer);

  } catch (error) {
    console.error("Google TTS Error:", error);
    return res.status(500).json({
      error: "Hindi voice generation failed. Please try again."
    });
  }
});

// Generate AI Image
app.post("/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        error: "Please provide an image prompt."
      });
    }

    const imageUrl =
      "https://image.pollinations.ai/prompt/" +
      encodeURIComponent(prompt.trim()) +
      "?width=432&height=768";

    const response = await fetch(imageUrl);

    if (!response.ok) {
      return res.status(response.status).json({
        error: "AI image generation failed. Please try again later."
      });
    }

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.startsWith("image/")) {
      return res.status(500).json({
        error: "Invalid image response."
      });
    }

    const imageBuffer = Buffer.from(
      await response.arrayBuffer()
    );

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", imageBuffer.length);

    return res.send(imageBuffer);

  } catch (error) {
    console.error("Image Generation Error:", error);

    return res.status(500).json({
      error: "Image generation failed."
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Mystivora AI Agent running on port ${PORT}`);
});
