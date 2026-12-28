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
    if (file.fieldname === 'profileImage') folder = 'uploads/profiles';
    else if (file.fieldname === 'attachment' || file.fieldname === 'attachments') folder = 'uploads/attachments';
    else if (file.fieldname === 'screenshot' || file.fieldname === 'screenshots') folder = 'uploads/screenshots';
    else if (file.fieldname === 'document') folder = 'uploads/documents';
    else if (file.fieldname === 'logo') folder = 'uploads/logos';
    ensureDir(folder);
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|txt|csv|zip/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype) || file.mimetype.includes('document') || file.mimetype.includes('sheet');
  if (ext || mime) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type.', 400), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = upload;
