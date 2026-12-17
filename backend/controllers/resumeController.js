const path = require('path');
const { ResumeModel, AnalysisModel } = require('../models/resumeModel');
const { parseResumeFile } = require('../utils/fileParser');
const { analyzeResume, jobMatch } = require('../utils/aiService');

const uploadAndParse = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileBuffer = req.file.buffer;
    const mimetype = req.file.mimetype;
    const safeFilename = path.basename(req.file.originalname || 'resume.pdf').slice(0, 255);

    const parsedText = await parseResumeFile(fileBuffer, mimetype);

    const userId = req.user.id;
    const resumeId = await ResumeModel.createResume(userId, safeFilename, parsedText);

    res.status(201).json({
      message: 'Resume uploaded and parsed successfully',
      resumeId,
      filename: safeFilename,
      parsedTextPreview: parsedText.substring(0, 200) + (parsedText.length > 200 ? '...' : ''),
    });
  } catch (error) {
    console.error('Upload Error:', error.message);
    res.status(400).json({ error: error.message || 'File processing failed' });
  }
};

const executeAnalysis = async (req, res) => {
  try {
    const { resumeId } = req.body;
    if (!resumeId) {
      return res.status(400).json({ error: 'Resume ID required' });
    }

    const resume = await ResumeModel.getResumeById(resumeId);
    if (!resume || resume.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    if (!resume.parsed_text) {
      return res.status(400).json({ error: 'Resume lacks parsed text' });
    }

    const aiResult = await analyzeResume(resume.parsed_text);

    const analysisId = await AnalysisModel.createAnalysis(
      resumeId,
      aiResult.score,
      aiResult.skills,
      aiResult.missing_keywords,
      aiResult.suggestions
    );

    res.json({
      message: 'Analysis complete',
      analysisId,
      data: aiResult,
    });
  } catch (error) {
    console.error('Analysis Error:', error.message);
    res.status(500).json({ error: 'Failed to analyze resume' });
  }
};

const executeJobMatch = async (req, res) => {
  try {
    const { resumeId, jobDescription } = req.body;
    if (!resumeId || typeof jobDescription !== 'string' || !jobDescription.trim()) {
      return res.status(400).json({ error: 'Resume ID and Job Description are required' });
    }

    const resume = await ResumeModel.getResumeById(resumeId);
    if (!resume || resume.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    const matchResult = await jobMatch(resume.parsed_text, jobDescription);

    const existingAnalysis = await AnalysisModel.getAnalysisByResumeId(resumeId);
    if (existingAnalysis) {
      await AnalysisModel.updateJobMatch(existingAnalysis.id, matchResult.match_percentage);
    }

    res.json(matchResult);
  } catch (error) {
    console.error('Job Match Error:', error.message);
    res.status(500).json({ error: 'Failed to evaluate job match' });
  }
};

const getAnalysisResult = async (req, res) => {
  try {
    const { id } = req.params;

    const resume = await ResumeModel.getResumeById(id);
    if (!resume || resume.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    const analysis = await AnalysisModel.getAnalysisByResumeId(id);
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    res.json(analysis);
  } catch (error) {
    console.error('Fetch Analysis Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch analysis' });
  }
};

const getUserHistory = async (req, res) => {
  try {
    const records = await ResumeModel.getResumesByUserId(req.user.id);
    res.json({ resumes: records });
  } catch (error) {
    console.error('Fetch History Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch resume history' });
  }
};

module.exports = {
  uploadAndParse,
  executeAnalysis,
  executeJobMatch,
  getAnalysisResult,
  getUserHistory,
};
