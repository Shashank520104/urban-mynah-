import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { Request, Response } from 'express';

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function handleProductImageUpload(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.file) {
    res.status(400).json({
      success: false,
      message: 'Please select an image file to upload.',
    });
    return;
  }

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    try {
      const url = await new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'urban-mynah/products' },
          (error, result) => {
            if (error || !result?.secure_url) {
              reject(error || new Error('Cloudinary upload failed.'));
              return;
            }
            resolve(result.secure_url);
          }
        );
        stream.end(req.file!.buffer);
      });

      res.status(201).json({
        success: true,
        message: 'Image uploaded to Cloudinary.',
        url,
      });
      return;
    } catch {
      res.status(500).json({
        success: false,
        message: 'Failed to upload image to Cloudinary.',
      });
      return;
    }
  }

  const ext = path.extname(req.file.originalname) || '.jpg';
  const safeBase = path
    .basename(req.file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const filename = `${Date.now()}_${safeBase}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), req.file.buffer);

  const host = req.get('host') || 'localhost:5000';
  const imageUrl = `${req.protocol}://${host}/uploads/${filename}`;

  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully.',
    url: imageUrl,
  });
}
