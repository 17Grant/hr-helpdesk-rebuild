import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { generateUniqueFileName } from '../utils/ticketNumber';

const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
];

const baseUploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');

// Ensure base upload directory exists
if (!fs.existsSync(baseUploadDir)) {
  fs.mkdirSync(baseUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    // Dynamically Route: Check if the request is hitting the Knowledge Base API
    const isKbRoute = req.originalUrl.startsWith('/api/kb');
    const targetDir = isKbRoute ? path.join(baseUploadDir, 'kb') : baseUploadDir;

    // Dynamically create the kb/ subfolder if it doesn't exist on disk yet
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    cb(null, generateUniqueFileName(file.originalname));
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} not allowed`));
  }
};

// Respects the MAX_FILE_SIZE_MB env variable for both workflows
const maxSizeMb = parseInt(process.env.MAX_FILE_SIZE_MB || '5');

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxSizeMb * 1024 * 1024,
    files: 5,
  },
});