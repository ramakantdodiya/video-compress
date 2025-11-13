import React, { useState } from "react";

function App() {
  const [file, setFile] = useState(null);
  const [quality, setQuality] = useState("medium");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [progress, setProgress] = useState(0);

  const handleUpload = () => {
    if (!file) return alert("Please select a file");

    const formData = new FormData();
    formData.append("video", file);
    formData.append("quality", quality);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "http://localhost:5000/upload", true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        const data = JSON.parse(xhr.responseText);
        setDownloadUrl(data.downloadUrl);
        setProgress(100);
      } else {
        alert("Upload failed");
      }
    };

    xhr.send(formData);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>🎥 Video Compressor</h2>

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files[0])}
      />
      <br /><br />

      <label>Choose Quality: </label>
      <select value={quality} onChange={(e) => setQuality(e.target.value)}>
        <option value="high">High (Better Quality, Larger Size)</option>
        <option value="medium">Medium (Balanced)</option>
        <option value="low">Low (Smallest Size)</option>
      </select>

      <br /><br />
      <button onClick={handleUpload}>Upload & Compress</button>

      {progress > 0 && (
        <div style={{ marginTop: 20 }}>
          <p>Progress: {progress}%</p>
          <progress value={progress} max="100"></progress>
        </div>
      )}

      {downloadUrl && (
        <div style={{ marginTop: 20 }}>
          <h3>✅ Done!</h3>

          {/* 🎬 Video Preview */}
          <video
            src={downloadUrl}
            controls
            style={{ width: "100%", maxWidth: "600px", marginBottom: "10px" }}
          />

          {/* ⬇️ Download Link */}
          <div>
            <a href={downloadUrl} download>
              ⬇️ Download Compressed Video
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
