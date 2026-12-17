const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const parseResumeFile = async (dataBuffer, mimetype) => {
  try {
    let extractedText = '';

    if (mimetype === 'application/pdf') {
      const parser = new PDFParse({ data: dataBuffer });
      try {
        const result = await parser.getText();
        extractedText = result?.text || '';
      } finally {
        if (typeof parser.destroy === 'function') {
          await parser.destroy().catch(() => {});
        }
      }
    } else if (mimetype === DOCX_MIME) {
      const result = await mammoth.extractRawText({ buffer: dataBuffer });
      extractedText = result?.value || '';
    } else {
      throw new Error(`Unsupported file type: ${mimetype}. Only PDF and DOCX are allowed.`);
    }

    const cleaned = extractedText.trim();
    if (!cleaned) {
      throw new Error('Could not extract readable text from the uploaded file. Ensure it is not a scanned image-only PDF.');
    }
    return cleaned;
  } catch (error) {
    console.error('File parsing error:', error.message);
    throw new Error(error.message || 'Failed to parse resume file');
  }
};

module.exports = { parseResumeFile };
