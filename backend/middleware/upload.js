
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const AppError = require('../utils/AppError');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'uploads/misc';

    if (file.fieldname === 'profileImage') {
      folder = 'uploads/profiles';
    } else if (
      file.fieldname === 'attachment' ||
      file.fieldname === 'attachments'
    ) {
      folder = 'uploads/attachments';
    } else if (
      file.fieldname === 'screenshot' ||
      file.fieldname === 'screenshots'
    ) {
      folder = 'uploads/screenshots';
    } else if (file.fieldname === 'document') {
      folder = 'uploads/documents';
    } else if (file.fieldname === 'logo') {
      folder = 'uploads/logos';
    } else if (file.fieldname === 'image') {
      folder = 'uploads/sparkImages';
    }

    ensureDir(folder);
    cb(null, folder);
  },

  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const fileFilter = (req, file, cb) => {
  const imageExtensions = /\.(jpeg|jpg|png|gif|webp)$/i;
  const documentExtensions = /\.(pdf|doc|docx|xls|xlsx|txt|csv|zip)$/i;

  const isSparkImage = file.fieldname === 'image';

  if (isSparkImage) {
    const validImage =
      imageExtensions.test(path.extname(file.originalname)) &&
      file.mimetype.startsWith('image/');

    if (validImage) {
      return cb(null, true);
    }

    return cb(
      new AppError('Only JPG, JPEG, PNG, GIF and WEBP images are allowed.', 400),
      false
    );
  }

  const ext = imageExtensions.test(path.extname(file.originalname)) ||
    documentExtensions.test(path.extname(file.originalname));

  const mime =
    file.mimetype.startsWith('image/') ||
    file.mimetype.includes('document') ||
    file.mimetype.includes('sheet') ||
    file.mimetype === 'application/pdf' ||
    file.mimetype === 'application/zip' ||
    file.mimetype === 'text/plain' ||
    file.mimetype === 'text/csv';

  if (ext && mime) {
    return cb(null, true);
  }

  return cb(new AppError('Invalid file type.', 400), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

module.exports = upload;
