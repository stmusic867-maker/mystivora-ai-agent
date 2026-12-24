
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
// Generate Scenes and Image Prompts from Script
app.post("/generate-scenes", async (req, res) => {
  try {
    const { script, language, style, duration } = req.body || {};

    if (!script || !script.trim()) {
      return res.status(400).json({
        error: "Please provide a video script."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is missing in Render."
      });
    }

    
const prompt = `
You are a world-class Indian mythological cinematic storyboard director and AI image prompt engineer.

Analyze the complete YouTube Shorts voice-over script.

SCRIPT:
${script}

LANGUAGE: ${language || "Hindi"}
VISUAL STYLE: Mystivora Epic 3D
DURATION: ${duration || "60 Seconds"}

VISUAL QUALITY REQUIREMENTS:

1. Create premium 3D animated movie quality visuals.
2. Use stylized expressive 3D cartoon characters, NOT photorealistic humans.
3. Use Unreal Engine inspired cinematic rendering and lighting.
4. Create epic fantasy environments with dramatic VFX.
5. Use detailed Indian traditional costumes, golden ornaments, crowns and mythological accessories.
6. Use realistic 3D materials, beautiful textures, detailed character models and cinematic depth.
7. Use dramatic volumetric lighting, glowing divine energy, atmospheric fog, particles and rich cinematic colors.
8. Every scene must have a strong visual composition and a clear main subject.
9. Use cinematic camera perspectives such as close-up, low angle, wide shot, aerial view and dynamic perspective.
10. Keep characters visually consistent throughout the entire story.
11. When a character appears again, preserve the same face shape, skin tone, hairstyle, costume, crown and ornaments.
12. Describe recurring characters with the same visual identity in every relevant image prompt.
13. Match every image to its exact narration. Do not invent unrelated events.
14. Show emotional expressions, body actions and environmental movement.
15. Use vertical 9:16 composition.
16. No text, subtitles, captions, logos or watermarks.

STORYBOARD RULES:

- Divide the complete narration into visually meaningful scenes.
- Keep the original story order.
- Give every scene a unique visual moment.
- Avoid repeating the same camera angle and composition.
- Make every image prompt detailed and independently understandable.
- Include character appearance, action, environment, lighting and camera framing.
- Do not shorten the story or skip important narration.

Return ONLY valid JSON in this exact structure:

{
  "scenes": [
    {
      "scene_number": 1,
      "narration": "Exact relevant narration",
      "image_prompt": "Detailed cinematic English image prompt"
    }
  ]
}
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
        temperature: 0.7,
        maxOutputTokens: 8192,
        responseMimeType: "application/json"
      }
    })
  }
);

    const data = await response.json();

    if (!response.ok) {
      console.error("Scene Generator Error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Scene generation failed."
      });
    }

    const result = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!result) {
      return res.status(500).json({
        error: "Gemini returned empty scene data."
      });
    }

    const sceneData = JSON.parse(result);

    if (!Array.isArray(sceneData.scenes) || sceneData.scenes.length === 0) {
      return res.status(500).json({
        error: "No scenes were generated."
      });
    }

    return res.json({
      status: "success",
      scenes: sceneData.scenes
    });

  } catch (error) {
    console.error("Scene Generation Error:", error);

    return res.status(500).json({
      error: "Could not generate scenes. Please try again."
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
    const { prompt, seed } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        error: "Please provide an image prompt."
      });
    }

    const imageUrl =
  "https://image.pollinations.ai/prompt/" +
  encodeURIComponent(prompt.trim()) +
  "?width=432&height=768&seed=" +
  encodeURIComponent(String(seed ?? 12345));

    console.log("Image Generation Started");

    const response = await fetch(imageUrl, {
      signal: AbortSignal.timeout(120000)
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error("Pollinations Image Error:", {
        status: response.status,
        message: errorText.slice(0, 500)
      });

             return res.status(response.status).json({
        error: "Pollinations failed with status " +
          response.status,
        details: errorText.slice(0, 1000)
      });
    }

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.startsWith("image/")) {
      console.error(
        "Invalid image response:",
        contentType
      );

      return res.status(500).json({
        error: "Invalid image response."
      });
    }

    const imageBuffer = Buffer.from(
      await response.arrayBuffer()
    );

    console.log(
      "Image Generated Successfully:",
      imageBuffer.length
    );

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", imageBuffer.length);

    return res.send(imageBuffer);

  } catch (error) {
    console.error("Image Generation Error:", error);

    return res.status(500).json({
      error: error.message || "Image generation failed."
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Mystivora AI Agent running on port ${PORT}`);
});
