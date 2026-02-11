import cloudinary from "../config/cloudinary.js";

export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "auto",
        folder: "chatApp"
      },
      (error, result) => {
        if (error) {
          console.log("Cloudinary error:", error);
          if (!res.headersSent) {
            return res.status(500).json({ error: error.message });
          }
          return;
        }

        if (!res.headersSent) {
          return res.json({
            url: result.secure_url,
            type: result.resource_type
          });
        }
      }
    );

    stream.end(req.file.buffer);

  } catch (err) {
    console.log("Upload catch error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
};
