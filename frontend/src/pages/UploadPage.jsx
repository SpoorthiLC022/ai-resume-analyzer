import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import FileUploader from '../components/FileUploader';
import Loader from '../components/Loader';

const UploadPage = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const navigate = useNavigate();
  const { setAnalysisData, addHistoryRecord } = useAppContext();

  const handleUpload = async (file) => {
    setIsUploading(true);
    try {
      const uploadRes = await api.uploadResume(file);
      const resumeId = uploadRes.resumeId;
      if (!resumeId) throw new Error('Missing resume ID');

      const analysisRes = await api.analyzeResume(resumeId);
      const aiData = analysisRes.data;

      let jobMatchResult = null;
      if (jobDescription.trim()) {
        const matchRes = await api.jobMatch(resumeId, jobDescription.trim());
        if (matchRes.success) {
          jobMatchResult = matchRes.data;
        }
      }

      const payload = {
        resumeId,
        filename: uploadRes.filename || file.name,
        score: aiData.score || 0,
        skills: aiData.skills || [],
        missing: aiData.missing_keywords || [],
        suggestions: aiData.suggestions || [],
        jobMatchScore: jobMatchResult?.match_percentage ?? null,
        jobMatchMissing: jobMatchResult?.missing_skills ?? [],
        lastUpdated: new Date().toISOString(),
      };

      setAnalysisData(payload);
      addHistoryRecord(file.name || 'Uploaded_Resume', payload);
      toast.success('Resume analyzed successfully!');
      navigate('/dashboard');
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.message ||
        'Failed to analyze resume. Please try again.';
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 transition-colors duration-200">
      <AnimatePresence mode="wait">
        {!isUploading ? (
          <motion.div
            key="uploader"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-4xl flex flex-col items-center space-y-6"
          >
            <div className="text-center mb-2">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4 transition-colors">
                Upload your Resume
              </h1>
              <p className="text-slate-600 dark:text-slate-400 max-w-lg mx-auto transition-colors">
                Upload a PDF or DOCX resume to extract skills, calculate your ATS score, and match against a target job description.
              </p>
            </div>

            <FileUploader onUpload={handleUpload} />

            <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Target Job Description (Optional)
              </label>
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here to automatically compute your Job Match % and missing skills..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="loader"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-10 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center transition-colors"
          >
            <Loader text="Extracting keywords and analyzing your resume..." />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UploadPage;
