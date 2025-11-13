import express from "express";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import path from "path";
import fs from "fs";
import cors from "cors";
import { fileURLToPath } from "url";

// Fix __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Setup
const app = express();
const PORT = 5000;
app.use(express.json());
app.use(cors());

// Point ffmpeg to static binary
ffmpeg.setFfmpegPath(ffmpegPath);

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer setup (directly save to disk, avoids buffer corruption)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) =>
    cb(null, "upload-" + Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// --- Upload & compress route ---
app.post("/upload", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded");

  const { quality } = req.body;

  const inputPath = req.file.path;
  const outputFilename = "compressed-" + Date.now() + ".mp4";
  const outputPath = path.join(uploadDir, outputFilename);

  // Map quality → CRF
  let crf = 23; // high quality default
  if (quality === "medium") crf = 28;
  if (quality === "low") crf = 32;

  console.log(`📥 Uploading & compressing with quality: ${quality || "high"} (CRF=${crf})`);

  ffmpeg(inputPath)
    .videoCodec("libx264")
    .audioCodec("aac")
    .format("mp4")
    .outputOptions([
      "-movflags +faststart", // ensures file is playable immediately
      "-vf scale=1280:-2",    // resize width to 1280px, preserve aspect ratio
      `-crf ${crf}`,          // quality setting
      "-preset fast",
    ])
    .on("progress", (progress) => {
      if (progress.percent) {
        console.log(`⚡ Processing: ${progress.percent.toFixed(2)}%`);
      }
    })
    .on("end", () => {
      console.log("✅ Compression finished:", outputPath);

      // Optionally delete original uploaded file to save space
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);

      res.json({
        message: "Video compressed successfully",
        quality: quality || "high",
        downloadUrl: `http://localhost:${PORT}/download/${outputFilename}`,
      });
    })
    .on("error", (err) => {
      console.error("❌ FFmpeg error:", err.message);
      res.status(500).send("Compression failed: " + err.message);
    })
    .save(outputPath);
});

// --- Download route ---
app.get("/download/:filename", (req, res) => {
  const filePath = path.join(uploadDir, req.params.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).send("File not found");
  }
  res.download(filePath);
});

// --- Start server ---
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
