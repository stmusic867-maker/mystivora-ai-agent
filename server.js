
import express from "express";
import cors from "cors";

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
      return res.status(500).json({ error: "Gemini API key is missing in Render." });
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
      return res.status(500).json({ error: "Gemini returned an empty script." });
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

// Get available voices from ElevenLabs
app.get("/voices", async (req, res) => {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "ElevenLabs API key is missing in Render."
      });
    }

    const response = await fetch(
      "https://api.elevenlabs.io/v2/voices?page_size=100",
      {
        headers: {
          "xi-api-key": apiKey
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("ElevenLabs voices error:", data);
      return res.status(response.status).json({
        error: data.detail?.message || "Could not load ElevenLabs voices."
      });
    }

    const voices = (data.voices || []).map(voice => ({
      voice_id: voice.voice_id,
      name: voice.name,
      category: voice.category || "",
      preview_url: voice.preview_url || ""
    }));

    return res.json({ status: "success", voices });

  } catch (error) {
    console.error("Voices Error:", error);
    return res.status(500).json({ error: "Could not load voices." });
  }
});

// Generate Hindi voice MP3 with ElevenLabs
app.post("/generate-voice", async (req, res) => {
  try {
    const { text, voice_id } = req.body || {};

    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Please provide a script first." });
    }

    if (!voice_id || typeof voice_id !== "string") {
      return res.status(400).json({ error: "Please select a voice." });
    }

    if (text.length > 5000) {
      return res.status(400).json({
        error: "Script is too long. Please use 5000 characters or fewer."
      });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "ElevenLabs API key is missing in Render."
      });
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice_id)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: "eleven_v3",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.65,
            use_speaker_boost: true
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs TTS Error:", errorText);
      return res.status(response.status).json({
        error: "ElevenLabs could not generate the voice. Check the selected voice and API access.",
        details: errorText.slice(0, 500)
      });
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", 'attachment; filename="mystivora-hindi-voice.mp3"');
    res.setHeader("Content-Length", audioBuffer.length);

    return res.send(audioBuffer);

  } catch (error) {
    console.error("Voice Generation Error:", error);
    return res.status(500).json({
      error: "Something went wrong while generating the voice."
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Mystivora AI Agent running on port ${PORT}`);
});
