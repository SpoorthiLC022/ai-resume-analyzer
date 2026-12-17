const express = require('express');
const router = express.Router();
const multer = require('multer');

const {
  uploadAndParse,
  executeAnalysis,
  executeJobMatch,
  getAnalysisResult,
  getUserHistory,
} = require('../controllers/resumeController');
const authMiddleware = require('../middleware/authMiddleware');

const ALLOWED_MIMETYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMETYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only .pdf and .docx formats are allowed!'), false);
    }
  },
});

router.post('/upload', authMiddleware, upload.single('resume'), uploadAndParse);
router.post('/analyze', authMiddleware, executeAnalysis);
router.post('/job-match', authMiddleware, executeJobMatch);
router.get('/resumes', authMiddleware, getUserHistory);
router.get('/analysis/:id', authMiddleware, getAnalysisResult);

module.exports = router;
