import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const loadStoredData = (key, defaultData) => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultData;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return defaultData;
    }
  };

  const [authToken, setAuthToken] = useState(() => window.localStorage.getItem('authToken') || null);
  const [analysisData, setAnalysisData] = useState(() => loadStoredData('analysisData', null));
  const [isDarkMode, setIsDarkMode] = useState(() => loadStoredData('isDarkMode', false));
  const [userProfile, setUserProfile] = useState(() => loadStoredData('userProfile', null));
  const [preferences, setPreferences] = useState(() =>
    loadStoredData('preferences', {
      role: 'Fullstack',
      experience: 'Intermediate',
      focus: 'Balanced',
    })
  );
  const [history, setHistory] = useState(() => loadStoredData('history', []));
  const [jobs, setJobs] = useState(() => loadStoredData('jobs', []));
  const [notifications, setNotifications] = useState(() =>
    loadStoredData('notifications', [
      {
        id: '1',
        text: 'Welcome to ResumeAI! Upload a PDF or DOCX resume to get started.',
        read: false,
        time: new Date().toISOString(),
      },
    ])
  );
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [hasSeenTour, setHasSeenTour] = useState(() => loadStoredData('hasSeenTour', false));

  useEffect(() => {
    window.localStorage.setItem('analysisData', JSON.stringify(analysisData));
  }, [analysisData]);

  useEffect(() => {
    window.localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (userProfile) {
      window.localStorage.setItem('userProfile', JSON.stringify(userProfile));
    } else {
      window.localStorage.removeItem('userProfile');
    }
  }, [userProfile]);

  useEffect(() => {
    window.localStorage.setItem('preferences', JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    window.localStorage.setItem('history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    window.localStorage.setItem('jobs', JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    window.localStorage.setItem('notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    window.localStorage.setItem('hasSeenTour', JSON.stringify(hasSeenTour));
  }, [hasSeenTour]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncHistoryFromBackend = useCallback(async () => {
    if (!window.localStorage.getItem('authToken')) return [];
    try {
      const res = await api.getHistory();
      const mapped = (res.resumes || []).map((item) => ({
        id: String(item.resumeId),
        resumeId: item.resumeId,
        filename: item.filename,
        score: item.score,
        date: item.date,
        data: {
          resumeId: item.resumeId,
          score: item.score,
          skills: item.skills || [],
          missing: item.missing || [],
          suggestions: item.suggestions || [],
          jobMatchScore: item.jobMatchScore,
          lastUpdated: item.date,
        },
      }));
      setHistory(mapped);
      return mapped;
    } catch (err) {
      console.warn('Could not sync history from backend:', err.message);
      return [];
    }
  }, []);

  const setAuthSession = useCallback(
    async (token, user) => {
      window.localStorage.setItem('authToken', token);
      setAuthToken(token);
      const profile = {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=aa3bff&color=fff`,
      };
      setUserProfile(profile);
      await syncHistoryFromBackend();
    },
    [syncHistoryFromBackend]
  );

  const logout = useCallback(() => {
    window.localStorage.removeItem('authToken');
    window.localStorage.removeItem('userProfile');
    window.localStorage.removeItem('analysisData');
    window.localStorage.removeItem('history');
    setAuthToken(null);
    setUserProfile(null);
    setAnalysisData(null);
    setHistory([]);
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const addNotification = (text) => {
    const newNotif = { id: crypto.randomUUID(), text, read: false, time: new Date().toISOString() };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const addHistoryRecord = (filename, data) => {
    const newRecord = {
      id: String(data.resumeId || crypto.randomUUID()),
      resumeId: data.resumeId,
      filename: filename,
      score: data.score,
      date: new Date().toISOString(),
      data: data,
    };
    setHistory((prev) => [newRecord, ...prev.filter((h) => h.id !== newRecord.id)]);
    addNotification(`Analysis complete for ${filename}`);
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const value = {
    authToken,
    isAuthenticated: Boolean(authToken),
    setAuthSession,
    logout,
    syncHistoryFromBackend,
    analysisData,
    setAnalysisData,
    isDarkMode,
    setIsDarkMode,
    toggleDarkMode,
    userProfile: userProfile || {
      name: 'Guest User',
      email: '',
      avatar: 'https://ui-avatars.com/api/?name=Guest&background=aa3bff&color=fff',
    },
    setUserProfile,
    preferences,
    setPreferences,
    history,
    addHistoryRecord,
    jobs,
    setJobs,
    notifications,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    isOffline,
    hasSeenTour,
    setHasSeenTour,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
