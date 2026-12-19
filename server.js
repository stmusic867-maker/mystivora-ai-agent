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

app.post("/create-video", (req, res) => {
  const { topic, language, style, duration } = req.body;

  if (!topic) {
    return res.status(400).json({
      error: "Video topic is required"
    });
  }

  res.json({
    status: "received",
    message: "Your video request has been received.",
    topic,
    language,
    style,
    duration
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Mystivora AI Agent running on port ${PORT}`);
});
