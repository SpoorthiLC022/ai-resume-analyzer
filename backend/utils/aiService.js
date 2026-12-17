const OpenAI = require('openai');

const SKILL_TAXONOMY = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'php', 'ruby', 'sql',
  'react', 'next.js', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'fastapi', 'spring boot',
  'html', 'css', 'tailwind', 'redux', 'graphql', 'rest api',
  'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'supabase',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ci/cd', 'linux', 'git', 'github',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy', 'nlp',
  'agile', 'scrum', 'unit testing', 'jest', 'cypress', 'playwright'
];

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did',
  'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into',
  'is', 'it', 'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of',
  'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she',
  'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was',
  'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'you',
  'your', 'yours', 'yourself', 'yourselves', 'work', 'working', 'team', 'role', 'years', 'experience',
  'required', 'preferred', 'strong', 'skills', 'ability', 'responsibilities', 'requirements', 'looking'
]);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasSkill = (lowerText, skill) => {
  const escaped = escapeRegex(skill.toLowerCase());
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
  return pattern.test(lowerText);
};

const getOpenAIClient = () => {
  if (!process.env.OPENAI_API_KEY) return null;
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
};

const deterministicAnalyzeResume = (resumeText) => {
  const text = resumeText.toLowerCase();

  const foundSkills = SKILL_TAXONOMY.filter((skill) => hasSkill(text, skill));
  const missingKeywords = SKILL_TAXONOMY.filter((skill) => !hasSkill(text, skill)).slice(0, 6);

  let score = 25;
  // Skills breadth (up to 35 pts)
  score += Math.min(35, foundSkills.length * 4);

  // Core resume sections (up to 25 pts)
  const hasSummary = /\b(summary|objective|profile)\b/i.test(text);
  const hasExperience = /\b(experience|employment|internship|work history)\b/i.test(text);
  const hasProjects = /\b(project|projects|portfolio)\b/i.test(text);
  const hasEducation = /\b(education|university|bachelor|master|b\.tech|degree)\b/i.test(text);
  const hasMetrics = /(\d+%|\$\d+|\d+\+?\s*(users|requests|ms|hours|days|projects|clients|team))/i.test(resumeText);
  const hasLinks = /(github\.com|linkedin\.com|https?:\/\/)/i.test(resumeText);
  const wordCount = resumeText.trim().split(/\s+/).length;

  if (hasSummary) score += 5;
  if (hasExperience) score += 8;
  if (hasProjects) score += 7;
  if (hasEducation) score += 5;
  if (hasMetrics) score += 8;
  if (hasLinks) score += 4;
  if (wordCount >= 180 && wordCount <= 900) score += 3;

  score = Math.max(15, Math.min(98, score));

  const suggestions = [];
  if (!hasSummary) {
    suggestions.push('Add a concise professional summary at the top highlighting your target role and core strengths.');
  }
  if (!hasExperience) {
    suggestions.push('Include work experience, internships, or freelance roles with action verbs.');
  }
  if (!hasProjects) {
    suggestions.push('Add at least 2 technical projects with problem statements, tech stack, and outcomes.');
  }
  if (!hasMetrics) {
    suggestions.push('Quantify your impact using numbers, percentages, or scale metrics (e.g., "reduced latency by 30%").');
  }
  if (foundSkills.length < 5) {
    suggestions.push('Expand your technical skills section with relevant frameworks, databases, and tooling.');
  }
  if (!hasLinks) {
    suggestions.push('Include links to your GitHub, LinkedIn, or portfolio for recruiter verification.');
  }
  if (wordCount < 150) {
    suggestions.push('Your resume appears brief; add more detail on responsibilities and technical architecture.');
  }
  if (suggestions.length === 0) {
    suggestions.push('Strong ATS foundation! Tailor your top skills and summary to each target job description.');
  }

  return {
    score,
    skills: foundSkills,
    missing_keywords: missingKeywords,
    suggestions,
  };
};

const analyzeResume = async (resumeText) => {
  const client = getOpenAIClient();
  if (client) {
    try {
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are an ATS resume analyzer. Return strictly valid JSON with keys: "score" (integer 0-100), "skills" (array of strings), "missing_keywords" (array of strings), "suggestions" (array of actionable strings).',
          },
          {
            role: 'user',
            content: `Analyze the following resume text:\n\n${resumeText.slice(0, 12000)}`,
          },
        ],
      });

      const parsed = JSON.parse(completion.choices[0].message.content);
      if (typeof parsed.score === 'number' && Array.isArray(parsed.skills)) {
        return {
          score: Math.max(0, Math.min(100, Math.round(parsed.score))),
          skills: parsed.skills.slice(0, 25),
          missing_keywords: Array.isArray(parsed.missing_keywords) ? parsed.missing_keywords.slice(0, 10) : [],
          suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 8) : [],
        };
      }
    } catch (err) {
      console.warn('OpenAI analysis failed, falling back to deterministic analyzer:', err.message);
    }
  }

  return deterministicAnalyzeResume(resumeText);
};

const extractDomainKeywords = (text) => {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word]) => word);
};

const deterministicJobMatch = (resumeText, jobDescription) => {
  const resumeLower = resumeText.toLowerCase();
  const jobLower = jobDescription.toLowerCase();

  const jdSkills = SKILL_TAXONOMY.filter((skill) => hasSkill(jobLower, skill));
  const domainKeywords = jdSkills.length > 0 ? jdSkills : extractDomainKeywords(jobDescription);

  const matchedSkills = domainKeywords.filter((kw) => hasSkill(resumeLower, kw));
  const missingSkills = domainKeywords.filter((kw) => !hasSkill(resumeLower, kw));

  const matchPercentage =
    domainKeywords.length > 0
      ? Math.round((matchedSkills.length / domainKeywords.length) * 100)
      : 0;

  return {
    match_percentage: matchPercentage,
    matched_skills: matchedSkills,
    missing_skills: missingSkills.slice(0, 12),
  };
};

const jobMatch = async (resumeText, jobDescription) => {
  const client = getOpenAIClient();
  if (client) {
    try {
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Compare the resume to the job description. Return strictly valid JSON with keys: "match_percentage" (integer 0-100), "matched_skills" (array of strings), "missing_skills" (array of strings).',
          },
          {
            role: 'user',
            content: `Resume:\n${resumeText.slice(0, 8000)}\n\nJob Description:\n${jobDescription.slice(0, 4000)}`,
          },
        ],
      });

      const parsed = JSON.parse(completion.choices[0].message.content);
      if (typeof parsed.match_percentage === 'number') {
        return {
          match_percentage: Math.max(0, Math.min(100, Math.round(parsed.match_percentage))),
          matched_skills: Array.isArray(parsed.matched_skills) ? parsed.matched_skills.slice(0, 20) : [],
          missing_skills: Array.isArray(parsed.missing_skills) ? parsed.missing_skills.slice(0, 12) : [],
        };
      }
    } catch (err) {
      console.warn('OpenAI job match failed, falling back to deterministic matcher:', err.message);
    }
  }

  return deterministicJobMatch(resumeText, jobDescription);
};

module.exports = { analyzeResume, jobMatch };
