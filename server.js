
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

// Generate AI video script
app.post("/create-video", async (req, res) => {
  try {
    const { topic, language, style, duration } = req.body || {};

    if (!topic || !topic.trim()) {
      return res.status(400).json({
        error: "Please enter a video topic."
      });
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
DURATION: ${selectedDuration}

RULES:
- Write entirely in ${selectedLanguage}.
- Start with a powerful hook in the first second.
- Create curiosity and suspense.
- Keep the storytelling engaging.
- Use accurate information.
- Include unexpected twists where appropriate.
- Match the requested video duration.
- End with a strong comment call to action.
- Do not include scene prompts or explanations.
- Return only the final voice-over script.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ],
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
        error:
          data.error?.message ||
          "Gemini API request failed."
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
    console.error("Server Error:", error);

    return res.status(500).json({
      error: "Something went wrong.",
      details: error.message
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Mystivora AI Agent running on port ${PORT}`
  );
});
