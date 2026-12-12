import multer from 'multer';
import { LIMITS } from '../config/limits.ts';
import { AppError } from '../lib/errors.ts';
import { resolveMimeType } from '../rag/extract.ts';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.maxFileBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    // Browsers send UTF-8 names that multer decodes as latin1.
    file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const type = resolveMimeType(file.mimetype, file.originalname);
    if (!type) return cb(new AppError(415, 'UNSUPPORTED_TYPE', 'Unsupported file type. Upload a PDF, DOCX, TXT or Markdown file.'));
    file.mimetype = type;
    cb(null, true);
  },
}).single('file');
