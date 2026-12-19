import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "online",
    agent: "Mystivora AI Agent",
    message: "Backend is running!"
  });
});

app.post("/create-video", async (req, res) => {
  try {
    const { topic, language, style, duration } = req.body;

    if (!topic) {
      return res.status(400).json({
        error: "Video topic is required"
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is missing"
      });
    }

    const prompt = `
You are an expert Hindi YouTube Shorts script writer.

Create a suspenseful and engaging mythology script.

Topic: ${topic}
Language: ${language || "Hindi"}
Video Style: ${style || "3D Mythological Cartoon"}
Duration: ${duration || "60 Seconds"}

Rules:
- Write in natural Hindi.
- Start with a powerful hook in the first second.
- Build curiosity and suspense.
- Use accurate mythological storytelling.
- Add a surprising ending.
- End with a comment call to action.
- Keep the script suitable for the requested duration.
- Return only the final voice-over script.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + apiKey,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        error: data.error?.message || "Gemini API request failed"
      });
    }

    const script =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("\n") || "";

    if (!script) {
      return res.status(500).json({
        error: "No script was generated"
      });
    }

    res.json({
      status: "success",
      message: "Hindi script generated successfully!",
      topic,
      script
    });

  } catch (error) {
    res.status(500).json({
      error: "Something went wrong",
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Mystivora AI Agent running on port ${PORT}`);
});
