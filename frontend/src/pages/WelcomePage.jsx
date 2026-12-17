import React from 'react';
import { Link } from 'react-router-dom';
import { FileSearch, Mail, UserPlus, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const WelcomePage = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden transition-colors">
      {/* Decorative background gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-200 dark:bg-primary-900/40 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-200 dark:bg-blue-900/40 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-20 w-72 h-72 bg-purple-200 dark:bg-purple-900/40 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md z-10"
      >
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-2xl rounded-3xl p-8 border border-white/20 dark:border-slate-800 transition-colors">
          <div className="flex flex-col items-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}
              className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-xl shadow-primary-600/30"
            >
              <FileSearch size={32} />
            </motion.div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight text-center transition-colors">
              Welcome to <span className="text-primary-600 dark:text-primary-400">ResumeAI</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-center mt-3 text-sm transition-colors">
              Your intelligent partner for career advancement. Optimize your resume for ATS in seconds.
            </p>
          </div>

          <div className="space-y-4">
            <Link
              to="/login"
              className="w-full flex items-center justify-center gap-3 px-4 py-3.5 bg-slate-900 dark:bg-primary-600 hover:bg-slate-800 dark:hover:bg-primary-700 text-white font-medium rounded-xl transition-all shadow-md focus:ring-2 focus:ring-slate-900 dark:focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
            >
              <Mail size={18} className="text-slate-300 dark:text-white/80" />
              Sign In with Email
            </Link>

            <Link
              to="/signup"
              className="w-full flex items-center justify-center gap-3 px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 font-medium rounded-xl transition-all shadow-sm"
            >
              <UserPlus size={18} className="text-slate-500 dark:text-slate-400" />
              Create Free Account
            </Link>
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              to="/home"
              className="text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 flex items-center transition-colors"
            >
              Skip for now <ArrowRight size={16} className="ml-1" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default WelcomePage;
