import { env } from '../config/env.js';
import { validateAndScoreResume } from './validationService.js';
import { evaluateJobDescriptionMatch } from './jobMatchService.js';

const HONEST_SYSTEM_PROMPT =
  'You are an expert ATS resume writer and career coach. ' +
  'CRITICAL RULE: NEVER invent, fabricate, or assume any work experience, degrees, certifications, achievements, metrics, or technical skills that are not present in the user input. ' +
  'Only polish wording, grammar, structure, and action verbs based strictly on the provided facts.';

export function getAiStatus() {
  if (env.ai.provider === 'gemini' && env.ai.geminiApiKey) {
    return { configured: true, provider: 'Google Gemini' };
  }
  if (env.ai.openaiApiKey) {
    return { configured: true, provider: 'OpenAI' };
  }
  if (env.ai.geminiApiKey) {
    return { configured: true, provider: 'Google Gemini' };
  }
  return { configured: false, provider: 'fallback' };
}

async function callConfiguredLlm(userPrompt, temperature = 0.35) {
  const useGemini =
    (env.ai.provider === 'gemini' && env.ai.geminiApiKey) ||
    (!env.ai.openaiApiKey && env.ai.geminiApiKey);

  if (useGemini) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.ai.geminiModel
    )}:generateContent?key=${encodeURIComponent(env.ai.geminiApiKey)}`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: HONEST_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature },
      }),
    });
    if (!resp.ok) throw new Error('Gemini API request failed');
    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty response from Gemini');
    return { text, mode: 'ai' };
  }

  if (env.ai.openaiApiKey) {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: env.ai.openaiModel,
        temperature,
        messages: [
          { role: 'system', content: HONEST_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) throw new Error('OpenAI API request failed');
    const data = await resp.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Empty response from OpenAI');
    return { text, mode: 'ai' };
  }

  return null;
}

// ---------- Fallback Deterministic AI Helpers (Zero Fabrication) ----------

function flattenAllSkills(skills = {}) {
  const custom = (Array.isArray(skills?.customCategories) ? skills.customCategories : []).flatMap(
    (c) => (Array.isArray(c?.items) ? c.items : [])
  );
  return [
    ...Object.entries(skills || {})
      .filter(([k]) => k !== 'customCategories')
      .flatMap(([, arr]) => (Array.isArray(arr) ? arr : [])),
    ...custom,
  ].filter(Boolean);
}

function buildFallbackSummary(resume = {}) {
  const p = resume.personalInfo || {};
  const role = p.professionalTitle?.trim() || 'Professional';
  const skills = flattenAllSkills(resume.skills).slice(0, 6);
  const visibleExp = (Array.isArray(resume.experience) ? resume.experience : []).filter(
    (e) => e && !e.hidden && Boolean(e.jobTitle?.trim() || e.company?.trim() || e.responsibilities?.trim())
  );
  const expCount = visibleExp.length;
  const internCount = Array.isArray(resume.internships) ? resume.internships.length : 0;
  const projCount = Array.isArray(resume.projects) ? resume.projects.length : 0;
  const edu = Array.isArray(resume.education) && resume.education[0];

  const parts = [];
  if (expCount > 0) {
    const latestCompany = visibleExp[0]?.company;
    parts.push(
      `Detail-oriented ${role} with practical experience across ${expCount} professional ${
        expCount === 1 ? 'role' : 'roles'
      }${latestCompany ? ` (most recently at ${latestCompany})` : ''}.`
    );
  } else if (internCount > 0) {
    parts.push(
      `Motivated ${role}${edu?.degree ? ` pursuing/holding ${edu.degree}` : ''} with hands-on internship experience.`
    );
  } else {
    parts.push(
      `Driven ${role}${edu?.degree ? ` with academic foundation in ${edu.degree}` : ''}.`
    );
  }

  if (skills.length > 0) {
    parts.push(`Skilled in ${skills.join(', ')}.`);
  }

  if (projCount > 0) {
    const firstProj = resume.projects[0]?.projectName;
    parts.push(
      `Demonstrated ability to deliver practical solutions through ${projCount} ${
        projCount === 1 ? 'project' : 'projects'
      }${firstProj ? ` including ${firstProj}` : ''}.`
    );
  }

  return parts.join(' ');
}

function fallbackFixGrammar(text = '') {
  const typos = [
    [/\bteh\b/gi, 'the'],
    [/\brecieve\b/gi, 'receive'],
    [/\bexperiance\b/gi, 'experience'],
    [/\bresponsibilites\b/gi, 'responsibilities'],
    [/\bmanagment\b/gi, 'management'],
    [/\bdevelope\b/gi, 'develop'],
    [/\bacheive\b/gi, 'achieve'],
    [/\bseperate\b/gi, 'separate'],
    [/\boccured\b/gi, 'occurred'],
    [/\benviroment\b/gi, 'environment'],
    [/\bi\b/g, 'I'],
    [/\bim\b/gi, "I'm"],
  ];

  return String(text)
    .split(/\r?\n/)
    .map((line) => {
      let cleaned = line.trim().replace(/\s{2,}/g, ' ');
      if (!cleaned) return '';
      for (const [pattern, rep] of typos) {
        cleaned = cleaned.replace(pattern, rep);
      }
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      if (!/[.!?]$/.test(cleaned)) {
        cleaned += '.';
      }
      return cleaned;
    })
    .filter(Boolean)
    .join('\n');
}

function fallbackRewriteProfessional(text = '') {
  const weakPhrases = [
    [/^i?\s*worked on\b/i, 'Engineered and delivered'],
    [/^i?\s*helped (with|in|to)\b/i, 'Collaborated to execute'],
    [/^i?\s*was responsible for\b/i, 'Owned and managed'],
    [/^i?\s*made\b/i, 'Built and deployed'],
    [/^i?\s*did\b/i, 'Executed'],
    [/^i?\s*handled\b/i, 'Managed and streamlined'],
    [/^i?\s*assisted (with|in)\b/i, 'Supported and contributed to'],
    [/^created\b/i, 'Architected and implemented'],
    [/^used\b/i, 'Leveraged'],
  ];

  return fallbackFixGrammar(text)
    .split('\n')
    .map((line) => {
      let updated = line;
      for (const [pattern, replacement] of weakPhrases) {
        if (pattern.test(updated)) {
          updated = updated.replace(pattern, replacement);
          break;
        }
      }
      return updated;
    })
    .join('\n');
}

function fallbackImproveProject(project = {}) {
  const baseDesc = project.projectDescription?.trim() || '';
  const tech = project.technologiesUsed?.trim() ? ` utilizing ${project.technologiesUsed.trim()}` : '';
  const rolePrefix = project.projectRole?.trim() ? `${project.projectRole.trim()} responsible for ` : '';
  const name = project.projectName?.trim() || 'the project';

  if (!baseDesc) {
    return `Architected and implemented ${name}${tech} with clean, modular engineering practices.`;
  }

  const sentences = baseDesc
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const polished = sentences.map((s) => fallbackRewriteProfessional(s));
  if (polished.join(' ').length < 35 && (tech || project.projectName?.trim())) {
    return `${polished[0].replace(/\.$/, '')} for ${rolePrefix}${name}${tech}.`;
  }
  return polished.join('\n');
}

const ROLE_BENCHMARK_KEYWORDS = {
  software: ['javascript', 'typescript', 'react', 'node.js', 'sql', 'git', 'rest api', 'docker', 'testing', 'ci/cd'],
  data: ['python', 'sql', 'machine learning', 'pandas', 'scikit-learn', 'pytorch', 'statistics', 'a/b testing', 'data pipeline'],
  product: ['roadmap', 'okr', 'a/b testing', 'analytics', 'stakeholder', 'user research', 'kpi', 'agile', 'sql'],
  design: ['figma', 'design system', 'accessibility', 'usability testing', 'wireframing', 'prototyping', 'user research'],
};

function computeAtsAudit(resume = {}, targetRole = '', jobDescription = '') {
  const p = resume.personalInfo || {};
  const summaryText =
    `${resume.summary?.professionalSummary || ''} ${resume.summary?.careerObjective || ''}`.trim();
  const expText = (resume.experience || [])
    .map((e) => `${e.jobTitle} ${e.company} ${e.responsibilities} ${e.achievements}`)
    .join(' ');
  const projText = (resume.projects || [])
    .map((pr) => `${pr.projectName} ${pr.technologiesUsed} ${pr.projectDescription}`)
    .join(' ');
  const internText = (resume.internships || [])
    .map((i) => `${i.role} ${i.company} ${i.description}`)
    .join(' ');
  const allSkills = flattenAllSkills(resume.skills);
  const fullCorpus = `${p.professionalTitle || ''} ${summaryText} ${expText} ${projText} ${internText} ${allSkills.join(
    ' '
  )}`.toLowerCase();

  // 1. Content Quality (25)
  let contentScore = 0;
  if (summaryText.length >= 80) contentScore += 8;
  else if (summaryText.length > 20) contentScore += 4;
  const hasMetrics = /\d+%|\$\d+|\d+x|\d+\+/i.test(`${expText} ${projText} ${internText}`);
  if (hasMetrics) contentScore += 9;
  const hasActionVerbs =
    /\b(built|engineered|architected|led|designed|developed|optimized|reduced|increased|launched|implemented|delivered)\b/i.test(
      `${expText} ${projText} ${internText}`
    );
  if (hasActionVerbs) contentScore += 8;

  // 2. Skills Relevance (20)
  let skillsScore = 0;
  if (allSkills.length >= 10) skillsScore = 20;
  else if (allSkills.length >= 6) skillsScore = 15;
  else if (allSkills.length >= 3) skillsScore = 9;
  else if (allSkills.length > 0) skillsScore = 4;

  // 3. Project Descriptions (20)
  let projectScore = 0;
  const projects = resume.projects || [];
  if (projects.length >= 2) projectScore += 8;
  else if (projects.length === 1) projectScore += 5;
  if (projects.some((pr) => (pr.technologiesUsed || '').trim().length > 0)) projectScore += 6;
  if (projects.some((pr) => (pr.projectDescription || '').trim().length > 50)) projectScore += 6;

  // 4. Section Completeness (20)
  let completeScore = 0;
  if (p.fullName && p.email) completeScore += 6;
  if (p.phone && (p.linkedin || p.github || p.portfolio)) completeScore += 4;
  if ((resume.education || []).length > 0) completeScore += 5;
  if ((resume.experience || []).length > 0 || (resume.internships || []).length > 0) completeScore += 5;

  // 5. Formatting (15)
  const st = resume.settings || {};
  let formatScore = 10;
  const fs = Number(st.fontSize || 10.5);
  const pm = Number(st.pageMargin || 14);
  if (fs >= 9.5 && fs <= 11.5) formatScore += 3;
  if (pm >= 11 && pm <= 20) formatScore += 2;

  const overallScore = Math.min(100, contentScore + skillsScore + projectScore + completeScore + formatScore);

  // Missing Keywords
  let targetKeywords = [];
  if (jobDescription.trim().length > 15) {
    const jdLower = jobDescription.toLowerCase();
    const candidates = [
      'javascript', 'typescript', 'react', 'node.js', 'express', 'mysql', 'postgresql', 'python', 'java',
      'docker', 'kubernetes', 'aws', 'git', 'ci/cd', 'rest api', 'graphql', 'redis', 'tailwind',
      'machine learning', 'sql', 'agile', 'testing', 'microservices', 'figma', 'analytics', 'leadership',
    ];
    targetKeywords = candidates.filter((kw) => jdLower.includes(kw));
  } else {
    const roleLower = `${targetRole} ${p.professionalTitle || ''}`.toLowerCase();
    if (/data|ml|ai|scientist|analyst/.test(roleLower)) targetKeywords = ROLE_BENCHMARK_KEYWORDS.data;
    else if (/product|manager|pm/.test(roleLower)) targetKeywords = ROLE_BENCHMARK_KEYWORDS.product;
    else if (/design|ux|ui/.test(roleLower)) targetKeywords = ROLE_BENCHMARK_KEYWORDS.design;
    else targetKeywords = ROLE_BENCHMARK_KEYWORDS.software;
  }

  const missingKeywords = targetKeywords.filter((kw) => !fullCorpus.includes(kw)).slice(0, 8);

  const suggestions = [];
  if (summaryText.length < 60) suggestions.push('Add a concise 2-3 sentence Professional Summary tailored to your target role.');
  if (!hasMetrics) suggestions.push('Include measurable outcomes (e.g., %, time saved, latency improved, user count) in experience or project bullets.');
  if (allSkills.length < 6) suggestions.push('Add more relevant technical tools and core skills across categorized skill groups.');
  if (!p.linkedin && !p.github) suggestions.push('Include clickable LinkedIn or GitHub profile links in Personal Information.');
  if (projects.length === 0) suggestions.push('Add 1-2 projects highlighting technologies used and your specific contribution.');
  if (suggestions.length === 0) suggestions.push('Strong structure! Tailor top keywords to match the exact phrasing of your target job posting.');

  const verdict =
    overallScore >= 85
      ? 'Strong, interview-ready resume'
      : overallScore >= 65
      ? 'Good foundation — polish metrics & keywords'
      : 'Needs additional detail & completeness';

  return {
    overallScore,
    verdict,
    breakdown: {
      contentQuality: { label: 'Content Quality & Impact', score: contentScore, max: 25 },
      skillsRelevance: { label: 'Skills Coverage', score: skillsScore, max: 20 },
      projectDescriptions: { label: 'Project Depth', score: projectScore, max: 20 },
      sectionCompleteness: { label: 'Section Completeness', score: completeScore, max: 20 },
      formatting: { label: 'ATS Formatting & Readability', score: formatScore, max: 15 },
    },
    missingKeywords,
    suggestions,
  };
}

// ---------- Public Service API ----------

export async function generateSummary(resume) {
  const status = getAiStatus();
  if (status.configured) {
    try {
      const prompt = `Write a concise, authentic 3-sentence professional resume summary based ONLY on this JSON resume data (do not invent any unstated skills, metrics, or jobs):\n${JSON.stringify(
        {
          title: resume.personalInfo?.professionalTitle,
          education: resume.education,
          experience: (resume.experience || []).filter((e) => e && !e.hidden && (e.jobTitle?.trim() || e.company?.trim())),
          internships: resume.internships,
          projects: resume.projects,
          skills: resume.skills,
        }
      )}`;
      const res = await callConfiguredLlm(prompt);
      if (res) return { summary: res.text, mode: 'ai' };
    } catch {
      // fall through cleanly to deterministic fallback
    }
  }
  return { summary: buildFallbackSummary(resume), mode: 'fallback' };
}

export async function improveProject(project, targetRole = '') {
  const status = getAiStatus();
  if (status.configured) {
    try {
      const prompt = `Rewrite the following project description into 2-3 crisp, impactful resume bullet points (one bullet per line, no bullet symbols, only facts present below). Target role context: ${targetRole || 'General'}.\nProject: ${JSON.stringify(
        project
      )}`;
      const res = await callConfiguredLlm(prompt);
      if (res) return { improvedDescription: res.text, mode: 'ai' };
    } catch {
      // fallback
    }
  }
  return { improvedDescription: fallbackImproveProject(project), mode: 'fallback' };
}

export async function fixGrammar(text) {
  const status = getAiStatus();
  if (status.configured) {
    try {
      const prompt = `Correct ONLY grammar, spelling, punctuation, and capitalization in the following resume text without changing facts or adding new claims:\n${text}`;
      const res = await callConfiguredLlm(prompt, 0.2);
      if (res) return { improvedText: res.text, mode: 'ai' };
    } catch {
      // fallback
    }
  }
  return { improvedText: fallbackFixGrammar(text), mode: 'fallback' };
}

export async function rewriteProfessional(text, context = 'experience') {
  const status = getAiStatus();
  if (status.configured) {
    try {
      const prompt = `Improve weak phrasing using strong professional resume action verbs for a ${context} section. Do NOT fabricate numbers, tools, or achievements not present in the input:\n${text}`;
      const res = await callConfiguredLlm(prompt, 0.3);
      if (res) return { improvedText: res.text, mode: 'ai' };
    } catch {
      // fallback
    }
  }
  return { improvedText: fallbackRewriteProfessional(text), mode: 'fallback' };
}

export async function analyzeAts(resume, targetRole = '', jobDescription = '') {
  const qualityReport = await validateAndScoreResume(resume);
  const jobMatch = evaluateJobDescriptionMatch(resume, jobDescription, targetRole);
  const status = getAiStatus();

  if (status.configured && jobMatch.evaluated) {
    try {
      const prompt = `Given this resume and job description, return a JSON object with keys "missingRequirements" (array of up to 6 genuinely missing keywords/requirements from the JD) and "suggestedImprovements" (array of up to 4 concise factual tips). Never suggest fabricating skills or return numeric scores.\nTarget Role: ${targetRole}\nJD: ${jobDescription}\nResume: ${JSON.stringify(
        {
          title: resume.personalInfo?.professionalTitle,
          summary: resume.summary,
          skills: resume.skills,
          experience: (resume.experience || []).filter((e) => e && !e.hidden && (e.jobTitle?.trim() || e.company?.trim())),
          projects: resume.projects,
        }
      )}`;
      const res = await callConfiguredLlm(prompt, 0.2);
      if (res?.text) {
        const jsonMatch = res.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.missingRequirements)) {
            jobMatch.missingRequirements = parsed.missingRequirements;
          }
          if (Array.isArray(parsed.suggestedImprovements)) {
            jobMatch.suggestedImprovements = parsed.suggestedImprovements;
          }
          return { qualityReport, jobMatch, mode: 'ai' };
        }
      }
    } catch {
      // deterministic fallback already computed cleanly
    }
  }

  return { qualityReport, jobMatch, mode: 'fallback' };
}
