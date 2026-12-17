const { getDB } = require('../config/db');

const safeParseJson = (value, fallback = []) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

class ResumeModel {
  static async createResume(userId, filePath, parsedText) {
    const db = getDB();
    const [result] = await db.query(
      'INSERT INTO resumes (user_id, file_path, parsed_text) VALUES (?, ?, ?)',
      [userId, filePath, parsedText]
    );
    return result.insertId;
  }

  static async getResumeById(id) {
    const db = getDB();
    const [rows] = await db.query('SELECT * FROM resumes WHERE id = ?', [id]);
    return rows[0];
  }

  static async getResumesByUserId(userId) {
    const db = getDB();
    const [rows] = await db.query(
      `SELECT
        r.id AS resume_id,
        r.file_path AS filename,
        r.created_at AS uploaded_at,
        a.id AS analysis_id,
        a.score,
        a.skills,
        a.missing_keywords,
        a.suggestions,
        a.job_match_score,
        a.created_at AS analyzed_at
      FROM resumes r
      LEFT JOIN analysis a ON a.resume_id = r.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC`,
      [userId]
    );

    return rows.map((row) => ({
      id: row.resume_id,
      resumeId: row.resume_id,
      analysisId: row.analysis_id || null,
      filename: row.filename,
      score: row.score ?? 0,
      skills: safeParseJson(row.skills, []),
      missing: safeParseJson(row.missing_keywords, []),
      suggestions: safeParseJson(row.suggestions, []),
      jobMatchScore: row.job_match_score ?? null,
      date: row.analyzed_at || row.uploaded_at,
    }));
  }
}

class AnalysisModel {
  static async createAnalysis(resumeId, score, skills, missingKeywords, suggestions) {
    const db = getDB();
    const [result] = await db.query(
      'INSERT INTO analysis (resume_id, score, skills, missing_keywords, suggestions) VALUES (?, ?, ?, ?, ?)',
      [
        resumeId,
        score,
        JSON.stringify(skills),
        JSON.stringify(missingKeywords),
        JSON.stringify(suggestions),
      ]
    );
    return result.insertId;
  }

  static async updateJobMatch(analysisId, jobMatchScore) {
    const db = getDB();
    await db.query(
      'UPDATE analysis SET job_match_score = ? WHERE id = ?',
      [jobMatchScore, analysisId]
    );
  }

  static async getAnalysisByResumeId(resumeId) {
    const db = getDB();
    const [rows] = await db.query(
      'SELECT * FROM analysis WHERE resume_id = ? ORDER BY id DESC LIMIT 1',
      [resumeId]
    );
    if (rows[0]) {
      rows[0].skills = safeParseJson(rows[0].skills, []);
      rows[0].missing_keywords = safeParseJson(rows[0].missing_keywords, []);
      rows[0].suggestions = safeParseJson(rows[0].suggestions, []);
    }
    return rows[0];
  }
}

module.exports = { ResumeModel, AnalysisModel };
