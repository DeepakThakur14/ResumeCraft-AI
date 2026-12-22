const SKILL_DICTIONARY = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'sql', 'php', 'ruby',
  'react', 'react.js', 'next.js', 'vue', 'angular', 'html', 'html5', 'css', 'css3', 'tailwind',
  'node.js', 'express', 'express.js', 'django', 'flask', 'fastapi', 'spring boot', 'graphql', 'rest api',
  'mysql', 'postgresql', 'mongodb', 'redis', 'snowflake', 'sqlite', 'oracle',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ci/cd', 'git', 'linux',
  'pandas', 'numpy', 'scikit-learn', 'pytorch', 'tensorflow', 'machine learning', 'nlp', 'deep learning',
  'data structures', 'algorithms', 'system design', 'dbms', 'oop', 'microservices', 'testing', 'jest',
  'agile', 'figma', 'tableau', 'power bi',
];

const EDUCATION_TERMS = [
  'b.tech', 'btech', 'b.e', 'bachelor', 'bs', 'b.s', 'm.tech', 'master', 'ms', 'm.s', 'mca', 'phd',
  'computer science', 'information technology', 'software engineering', 'data science', 'engineering',
];

function extractKeywordsFromText(text = '', dictionary = SKILL_DICTIONARY) {
  const lower = String(text || '').toLowerCase();
  return dictionary.filter((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    return pattern.test(lower);
  });
}

function collectResumeCorpus(resume = {}) {
  const p = resume.personalInfo || {};
  const customSkills = (resume.skills?.customCategories || []).flatMap((c) => c?.items || []);
  const skillsList = [
    ...Object.entries(resume.skills || {})
      .filter(([k]) => k !== 'customCategories')
      .flatMap(([, arr]) => (Array.isArray(arr) ? arr : [])),
    ...customSkills,
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const eduText = (resume.education || [])
    .map((e) => `${e.degree || ''} ${e.institution || ''} ${e.description || ''}`)
    .join(' ');
  const visibleExp = (resume.experience || []).filter(
    (e) =>
      e &&
      !e.hidden &&
      Boolean(e.jobTitle?.trim() || e.company?.trim() || e.responsibilities?.trim() || e.achievements?.trim() || e.technologiesUsed?.trim())
  );
  const expText = visibleExp
    .map((e) => `${e.jobTitle || ''} ${e.company || ''} ${e.location || ''} ${e.responsibilities || ''} ${e.achievements || ''} ${e.technologiesUsed || ''}`)
    .join(' ');
  const internText = (resume.internships || [])
    .map((i) => `${i.role || ''} ${i.company || ''} ${i.description || ''}`)
    .join(' ');
  const projText = (resume.projects || [])
    .map((pr) => `${pr.projectName || ''} ${pr.projectRole || ''} ${pr.technologiesUsed || ''} ${pr.projectDescription || ''} ${pr.measurableImpact || ''}`)
    .join(' ');
  const summaryText = `${resume.summary?.professionalSummary || ''} ${resume.summary?.careerObjective || ''}`;

  return {
    skillsList,
    skillsLower: skillsList.map((s) => s.toLowerCase()),
    eduText: eduText.toLowerCase(),
    expText: `${expText} ${internText}`.toLowerCase(),
    projText: projText.toLowerCase(),
    fullText: `${p.professionalTitle || ''} ${summaryText} ${skillsList.join(' ')} ${eduText} ${expText} ${internText} ${projText}`.toLowerCase(),
  };
}

/**
 * Deterministic Job Description Match Score.
 * MUST ONLY be evaluated when a non-empty job description (>= 20 chars) is provided.
 */
export function evaluateJobDescriptionMatch(resume = {}, jobDescription = '', targetRole = '') {
  const jd = String(jobDescription || '').trim();
  if (!jd || jd.length < 20) {
    return {
      evaluated: false,
      status: 'NOT EVALUATED',
      matchScore: null,
      matchedRequirements: [],
      partiallyMatchedRequirements: [],
      missingRequirements: [],
      suggestedImprovements: [
        'Paste a target job description (at least 20 characters) to evaluate job-specific requirement alignment.',
      ],
      disclaimer:
        'Job Description Match Score is Not Evaluated because no job description was provided.',
    };
  }

  const corpus = collectResumeCorpus(resume);

  // Split JD lines/sentences into required vs preferred segments
  const lines = jd.split(/\r?\n|(?<=[.!?])\s+/).map((l) => l.trim()).filter(Boolean);
  const preferredLines = [];
  const requiredLines = [];
  let inPreferredSection = false;

  for (const line of lines) {
    if (/preferred|nice to have|bonus|plus|good to have/i.test(line)) {
      inPreferredSection = true;
      preferredLines.push(line);
    } else if (/required|must have|qualifications|responsibilities|requirements/i.test(line)) {
      inPreferredSection = false;
      requiredLines.push(line);
    } else if (inPreferredSection) {
      preferredLines.push(line);
    } else {
      requiredLines.push(line);
    }
  }

  const requiredSkills = extractKeywordsFromText(requiredLines.join(' '));
  const preferredSkills = extractKeywordsFromText(preferredLines.join(' ')).filter(
    (s) => !requiredSkills.includes(s)
  );
  const allJdSkills = [...new Set([...requiredSkills, ...preferredSkills])];

  const matchedRequirements = [];
  const partiallyMatchedRequirements = [];
  const missingRequirements = [];

  for (const skill of allJdSkills) {
    const inSkills = corpus.skillsLower.some((s) => s.includes(skill) || skill.includes(s));
    const inProjectsOrExp = corpus.projText.includes(skill) || corpus.expText.includes(skill);
    const inFull = corpus.fullText.includes(skill);

    const tag = requiredSkills.includes(skill) ? 'Required skill' : 'Preferred skill';
    if (inSkills && inProjectsOrExp) {
      matchedRequirements.push(`${tag}: ${skill} (listed in Skills & demonstrated in Projects/Experience)`);
    } else if (inSkills || inFull) {
      partiallyMatchedRequirements.push(
        inSkills
          ? `${tag}: ${skill} (listed in Skills; consider referencing real usage in a Project or Experience bullet)`
          : `${tag}: ${skill} (mentioned in narrative; confirm adding to Skills if practiced)`
      );
    } else {
      missingRequirements.push(`${tag}: ${skill}`);
    }
  }

  // Educational requirement check
  const jdEduTerms = extractKeywordsFromText(jd, EDUCATION_TERMS);
  let eduMatchPts = 15;
  if (jdEduTerms.length > 0) {
    const matchedEdu = jdEduTerms.filter((t) => corpus.eduText.includes(t));
    if (matchedEdu.length > 0) {
      eduMatchPts = 15;
      matchedRequirements.push(`Education alignment: ${matchedEdu.join(', ')}`);
    } else if ((resume.education || []).length > 0) {
      eduMatchPts = 8;
      partiallyMatchedRequirements.push(
        `Education: degree entered, though JD specifies ${jdEduTerms.slice(0, 3).join(' / ')}`
      );
    } else {
      eduMatchPts = 0;
      missingRequirements.push(`Education requirement: ${jdEduTerms.slice(0, 3).join(' / ')}`);
    }
  }

  // Experience & Career-Level Evaluation (Students/Freshers/Experienced)
  let expPts = 20;
  const yearsMatch = jd.match(/(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/i);
  const visibleExp = (resume.experience || []).filter(
    (e) =>
      e &&
      !e.hidden &&
      Boolean(e.jobTitle?.trim() || e.company?.trim() || e.responsibilities?.trim() || e.achievements?.trim() || e.technologiesUsed?.trim())
  );
  const hasExp = visibleExp.length > 0;
  const hasIntern = (resume.internships || []).length > 0;
  const hasProjects = (resume.projects || []).length > 0;
  const profileType = hasExp ? 'experienced' : hasIntern ? 'student' : 'fresher';
  const profileLabel =
    profileType === 'experienced'
      ? 'Experienced Professional'
      : profileType === 'student'
      ? 'Student Profile'
      : 'Fresher Profile';

  if (yearsMatch) {
    const reqYears = parseInt(yearsMatch[1], 10);
    if (hasExp) {
      expPts = 18;
      matchedRequirements.push(`Experience section present (${reqYears}+ yrs requested by JD)`);
    } else if (reqYears <= 1 && (hasIntern || hasProjects)) {
      expPts = 20;
      matchedRequirements.push(`Entry-level readiness: ${hasIntern ? 'internships & ' : ''}academic projects satisfy <= 1 yr expectation`);
    } else {
      expPts = 4;
      missingRequirements.push(`Experience requirement: JD asks for ${reqYears}+ years of experience`);
    }
  } else if (hasExp || hasIntern || hasProjects) {
    expPts = 20;
    matchedRequirements.push(
      hasExp
        ? 'Professional experience provided'
        : hasIntern
        ? 'Student/Fresher profile: internships and academic projects satisfy practical background without full-time experience penalty'
        : 'Fresher/Student profile: academic projects satisfy practical skills demonstration without experience penalty'
    );
  } else {
    expPts = 0;
    missingRequirements.push('No experience, internships, or projects to evaluate against JD');
  }

  // Project relevance & keyword coverage
  const skillWeightMax = 45;
  let skillPts = skillWeightMax;
  if (allJdSkills.length > 0) {
    const fullMatches = allJdSkills.filter(
      (kw) => corpus.skillsLower.some((s) => s.includes(kw)) && (corpus.projText.includes(kw) || corpus.expText.includes(kw))
    ).length;
    const partialMatches = allJdSkills.filter((kw) => corpus.fullText.includes(kw)).length - fullMatches;
    const weightedMatch = fullMatches * 1.0 + partialMatches * 0.65;
    skillPts = Math.round((weightedMatch / allJdSkills.length) * skillWeightMax);
  }

  // Target role alignment (20 pts)
  const roleWords = String(targetRole || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);
  let rolePts = 15;
  if (roleWords.length > 0) {
    const roleHits = roleWords.filter((w) => jd.toLowerCase().includes(w)).length;
    rolePts = Math.round((roleHits / roleWords.length) * 20);
  }

  const matchScore = Math.min(100, Math.max(0, skillPts + eduMatchPts + expPts + rolePts));

  const suggestedImprovements = [];
  if (missingRequirements.length > 0) {
    suggestedImprovements.push(
      `Review missing requirements (${missingRequirements.slice(0, 4).join('; ')}). Only add skills or experience you genuinely possess.`
    );
  }
  if (partiallyMatchedRequirements.length > 0) {
    suggestedImprovements.push(
      'Demonstrate listed skills inside concrete Project or Experience bullets with real implementation context.'
    );
  }
  if (suggestedImprovements.length === 0) {
    suggestedImprovements.push('Strong requirement overlap with this job description.');
  }

  return {
    evaluated: true,
    status: 'EVALUATED',
    analyzedAt: new Date().toISOString(),
    profileType,
    profileLabel,
    matchScore,
    matchedRequirements,
    partiallyMatchedRequirements,
    missingRequirements,
    suggestedImprovements,
    disclaimer:
      'This score reflects deterministic keyword and requirement alignment against the provided job description only. It does NOT predict any employer ATS decision or guarantee interview selection.',
  };
}
