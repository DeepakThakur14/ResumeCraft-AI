import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { DEFAULT_DESIGN_SETTINGS } from '../constants/defaultResume.js';
import api from '../services/api.js';

export const QUALITY_STATUS = {
  PASSED: 'PASSED',
  NEEDS_IMPROVEMENT: 'NEEDS IMPROVEMENT',
  CRITICAL_ERROR: 'CRITICAL ERROR',
  NOT_APPLICABLE: 'NOT APPLICABLE',
  VERIFICATION_UNAVAILABLE: 'VERIFICATION UNAVAILABLE',
};

const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]{2,})+$/;
const NAME_VALID_REGEX = /^[\p{L}][\p{L}\s.'-]{0,118}[\p{L}.]$/u;

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const ACTION_VERBS = [
  'architected', 'built', 'created', 'designed', 'developed', 'engineered', 'implemented',
  'launched', 'led', 'managed', 'optimized', 'automated', 'deployed', 'integrated',
  'reduced', 'increased', 'improved', 'streamlined', 'researched', 'delivered', 'scaled',
];

const TECH_DEPTH_TERMS = [
  'api', 'rest', 'graphql', 'database', 'sql', 'mysql', 'postgres', 'mongodb', 'redis',
  'auth', 'jwt', 'oauth', 'react', 'node', 'express', 'python', 'docker', 'kubernetes',
  'cloud', 'aws', 'pipeline', 'cache', 'index', 'websocket', 'algorithm', 'ml', 'model',
  'testing', 'ci/cd', 'microservices', 'validation', 'schema', 'responsive', 'pdf',
];

const VAGUE_PROJECT_PATTERNS = [
  /^(made|built|created|did)\s+(a|an|the)?\s*(website|web ?site|app|project|system|page)\s*(using|with|in)?\s*[a-z0-9,\s&+.-]{0,40}\.?$/i,
  /^(simple|basic|small|college|mini|sample)\s+(website|project|app|calculator|todo|crud)\.?$/i,
  /^(todo|test|na|n\/a|none|coming soon|work in progress)\.?$/i,
];

function isLikelyRandomString(str = '') {
  const s = String(str).trim();
  if (!s) return false;
  if (s.length >= 6 && !s.includes(' ') && !s.includes(',')) {
    const vowels = (s.match(/[aeiouy\u00C0-\u024F]/gi) || []).length;
    if (vowels === 0 || vowels / s.length < 0.15) return true;
  }
  if (/(.)\1{3,}/i.test(s)) return true;
  return false;
}

export function parseResumeDate(raw = '') {
  const s = String(raw).trim();
  if (!s) return null;
  if (/^(present|current|ongoing|pursuing|now)$/i.test(s)) {
    return { isOngoing: true, year: new Date().getFullYear(), value: 999912 };
  }
  const yearMatch = s.match(/\b(19\d{2}|20\d{2})\b/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1], 10);
  let month = 6;
  const lower = s.toLowerCase();
  for (const [mName, mNum] of Object.entries(MONTH_MAP)) {
    if (new RegExp(`\\b${mName}\\b`).test(lower)) {
      month = mNum;
      break;
    }
  }
  return { isOngoing: /expected|pursuing/i.test(s), year, value: year * 100 + month };
}

export function inspectRenderedDomLayout(rootEl) {
  if (!rootEl) {
    return {
      inspected: false,
      pageCount: 1,
      overlaps: [],
      clippedPages: [],
      readingOrderOk: true,
      hierarchyOk: true,
      renderedTextLength: 0,
    };
  }

  const sheets = Array.from(rootEl.querySelectorAll('.a4-sheet'));
  const overlaps = [];
  const clippedPages = [];
  let readingOrderOk = true;
  let hierarchyOk = true;
  let renderedTextLength = 0;

  sheets.forEach((sheet, pageIndex) => {
    const wasHidden = sheet.classList.contains('hidden');
    if (wasHidden) sheet.classList.remove('hidden');

    try {
      const sheetRect = sheet.getBoundingClientRect();
      renderedTextLength += (sheet.textContent || '').trim().length;

      if (sheet.scrollHeight > sheet.clientHeight + 8 || sheet.scrollWidth > sheet.clientWidth + 8) {
        clippedPages.push(pageIndex + 1);
      }

      const entries = Array.from(sheet.querySelectorAll('.resume-entry'));
      for (let i = 0; i < entries.length; i += 1) {
        const a = entries[i].getBoundingClientRect();
        if (a.height === 0 || a.width === 0) continue;
        if (a.bottom > sheetRect.bottom + 6) clippedPages.push(pageIndex + 1);
        for (let j = i + 1; j < entries.length; j += 1) {
          const b = entries[j].getBoundingClientRect();
          if (b.height === 0 || b.width === 0) continue;
          const horizOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const vertOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (
            horizOverlap > 4 &&
            vertOverlap > 4 &&
            !entries[i].contains(entries[j]) &&
            !entries[j].contains(entries[i])
          ) {
            overlaps.push(`Page ${pageIndex + 1}: overlapping entries`);
          }
          if (Math.abs(a.left - b.left) < 40 && b.top + 8 < a.top) {
            readingOrderOk = false;
          }
        }
      }

      if (pageIndex === 0) {
        const h1 = sheet.querySelector('h1');
        const h3 = sheet.querySelector('h3');
        if (h1 && h3) {
          const h1Size = parseFloat(getComputedStyle(h1).fontSize);
          const h3Size = parseFloat(getComputedStyle(h3).fontSize);
          if (h1Size <= h3Size) hierarchyOk = false;
        }
      }
    } finally {
      if (wasHidden) sheet.classList.add('hidden');
    }
  });

  return {
    inspected: sheets.length > 0,
    pageCount: Math.max(1, sheets.length),
    overlaps: [...new Set(overlaps)],
    clippedPages: [...new Set(clippedPages)],
    readingOrderOk,
    hierarchyOk,
    renderedTextLength,
  };
}

const GRAMMAR_TYPO_LIST = [
  'teh', 'recieve', 'experiance', 'responsibilites', 'managment', 'develope',
  'acheive', 'seperate', 'occured', 'enviroment', 'langauge', 'algoritm',
];

export function evaluateGrammarAndReadabilityLocal(resume = {}) {
  const blocks = [
    { label: 'Summary', text: resume.summary?.professionalSummary || '' },
    { label: 'Career Objective', text: resume.summary?.careerObjective || '' },
    ...(resume.projects || []).map((pr, idx) => ({
      label: pr?.projectName || `Project #${idx + 1}`,
      text: [pr?.projectDescription || '', pr?.measurableImpact || ''].filter(Boolean).join('\n'),
    })),
    ...(resume.experience || [])
      .filter((e) => e && !e.hidden)
      .map((e, idx) => ({
        label: e?.jobTitle || `Experience #${idx + 1}`,
        text: [e?.responsibilities || '', e?.achievements || ''].filter(Boolean).join('\n'),
      })),
  ].filter((b) => String(b.text || '').trim().length > 0);

  const issuesFound = [];
  for (const b of blocks) {
    const raw = String(b.text).trim();
    const typo = GRAMMAR_TYPO_LIST.find((w) => new RegExp(`\\b${w}\\b`, 'i').test(raw));
    if (typo) issuesFound.push(`${b.label}: spelling error "${typo}".`);
    if (/(?:^|\s)i(?:\s|[.,;!?])/.test(raw)) issuesFound.push(`${b.label}: lowercase "i" detected.`);
    const maxLine = Math.max(...raw.split(/\r?\n/).map((l) => l.trim().length));
    if (maxLine > 360) issuesFound.push(`${b.label}: split long paragraph (${maxLine} chars) into concise bullets.`);
  }
  return [...new Set(issuesFound)];
}

const ADDITIONAL_PLATFORM_DOMAINS = {
  hackerrank: ['hackerrank.com'],
  codechef: ['codechef.com'],
  geeksforgeeks: ['geeksforgeeks.org', 'auth.geeksforgeeks.org'],
  kaggle: ['kaggle.com'],
  stackoverflow: ['stackoverflow.com'],
  researchgate: ['researchgate.net'],
  medium: ['medium.com'],
  twitter: ['x.com', 'twitter.com'],
  behance: ['behance.net'],
  dribbble: ['dribbble.com'],
};

function isStrictHttpsUrl(rawUrl = '', requiredHost = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { provided: false, valid: true };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return { provided: true, valid: false, reason: 'URL must use HTTPS.' };
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('.')) return { provided: true, valid: false, reason: 'Invalid domain.' };
    if (requiredHost && host !== requiredHost && host !== `www.${requiredHost}`) {
      return { provided: true, valid: false, reason: `Expected domain ${requiredHost}, got ${host}.` };
    }
    return { provided: true, valid: true, parsed };
  } catch {
    return { provided: true, valid: false, reason: `"${trimmed}" is not a valid HTTPS URL.` };
  }
}

function validateAdditionalFieldLocal(field = {}) {
  const val = String(field.value || '').trim();
  const label = String(field.label || field.type || field.key || 'Additional Field').trim();
  if (!val || field.hidden) return { provided: false };

  const key = String(field.type || field.key || 'custom').toLowerCase();
  const expectedDomains = ADDITIONAL_PLATFORM_DOMAINS[key];
  const looksLikeUrl =
    Boolean(field.isUrl) || field.fieldType === 'url' || Boolean(expectedDomains) || key === 'other_website' || /^https?:\/\//i.test(val);

  if (!looksLikeUrl) {
    if (isLikelyRandomString(val) || val.length < 2) {
      return { provided: true, valid: false, label, reason: `${label} "${val}" appears invalid.` };
    }
    return { provided: true, valid: true, label, note: `${label} validated.` };
  }

  const baseCheck = isStrictHttpsUrl(val);
  if (!baseCheck.valid) {
    return { provided: true, valid: false, label, reason: `${label}: ${baseCheck.reason}` };
  }
  const host = baseCheck.parsed.hostname.toLowerCase();
  if (expectedDomains && !expectedDomains.some((d) => host === d || host.endsWith(`.${d}`))) {
    return {
      provided: true,
      valid: false,
      label,
      reason: `${label} URL must belong to ${expectedDomains[0]}, got "${host}".`,
    };
  }
  return { provided: true, valid: true, label, note: `${label} HTTPS URL valid` };
}

export function applyIgnoredToReport(report, ignoredIssueIds = []) {
  if (!report) return null;
  const ignoredSet = new Set(ignoredIssueIds);
  const issues = (report.issues || []).map((issue) => ({
    ...issue,
    ignored: issue.severity !== 'critical' && ignoredSet.has(issue.id),
  }));
  const criticalErrors = issues.filter((i) => i.severity === 'critical');
  const warnings = issues.filter((i) => i.severity === 'warning' && !i.ignored);
  const ignoredWarnings = issues.filter((i) => i.severity === 'warning' && i.ignored);

  let approvalState = 'READY';
  if (criticalErrors.length > 0) approvalState = 'ACTION REQUIRED';
  else if (warnings.length > 0) approvalState = 'NEEDS IMPROVEMENT';

  return {
    ...report,
    issues,
    criticalErrors,
    warnings,
    ignoredWarnings,
    approvalState,
  };
}

/**
 * Synchronous deterministic local evaluation (mirrors backend earned-points rubric;
 * marks external geocoding/API checks VERIFICATION UNAVAILABLE unless backend runs).
 */
export function evaluateResumeQuality(resume, rootEl = null, ignoredIssueIds = []) {
  const p = resume?.personalInfo || {};
  const settings = { ...DEFAULT_DESIGN_SETTINGS, ...(resume?.settings || {}) };
  const hiddenSections = new Set(settings.hiddenSections || []);
  const domAudit = inspectRenderedDomLayout(rootEl);

  const issues = [];
  const categories = [];

  // 1. Personal Information (10 pts earned strictly; empty optional fields never penalize)
  let personalEarned = 0;
  let personalMaxWeight = 10.0; // Mandatory: Full Name (3.5) + Email (3.5) + Phone (3.0)
  const personalPassed = [];
  const personalFailed = [];
  const personalRecs = [];
  let pCrit = false;
  let pWarn = false;
  let pUnavail = false;

  const nameTrim = String(p.fullName || '').trim();
  const nameValid =
    Boolean(nameTrim) &&
    nameTrim.length >= 2 &&
    !/\d/.test(nameTrim) &&
    NAME_VALID_REGEX.test(nameTrim) &&
    !/(.)\1{4,}/i.test(nameTrim) &&
    !(!nameTrim.includes(' ') && nameTrim.length >= 7 && !/[aeiou\u00C0-\u024F]/i.test(nameTrim)) &&
    !/[^aeiouy\u00C0-\u024F\s.'-]{6,}/i.test(nameTrim);

  if (nameValid) {
    personalEarned += 3.5;
    personalPassed.push('Full name verified');
  } else {
    pCrit = true;
    personalFailed.push('Full name is missing or invalid.');
    issues.push({
      id: 'personal-invalid-name',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: QUALITY_STATUS.CRITICAL_ERROR,
      title: 'Invalid or missing Full Name',
      what: 'Full name is missing, contains digits/symbols, or appears invalid.',
      why: 'Recruiters and ATS parsers require a valid candidate name.',
      how: 'Enter your full name in Personal Information.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  const emailTrim = String(p.email || '').trim().toLowerCase();
  if (emailTrim && STRICT_EMAIL_REGEX.test(emailTrim) && !emailTrim.includes('..')) {
    personalEarned += 3.5;
    personalPassed.push('Email syntax valid (MX & mailbox ownership require live check)');
  } else {
    pCrit = true;
    personalFailed.push(emailTrim ? `"${emailTrim}" is invalid.` : 'Email address missing.');
    issues.push({
      id: 'personal-invalid-email',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: QUALITY_STATUS.CRITICAL_ERROR,
      title: emailTrim ? 'Invalid email address format' : 'Email address is missing',
      what: emailTrim ? `"${emailTrim}" is not a valid email.` : 'No contact email entered.',
      why: 'Hiring teams cannot reach candidates without a valid email address.',
      how: 'Enter a valid email such as name@domain.com.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  const phoneTrim = String(p.phone || '').trim();
  const phoneDigitsOnly = phoneTrim.replace(/\D/g, '');
  const phoneObj = phoneTrim
    ? parsePhoneNumberFromString(phoneTrim, phoneTrim.startsWith('+') ? undefined : 'IN')
    : null;
  if (phoneObj && phoneObj.isValid()) {
    personalEarned += 3.0;
    personalPassed.push(`Phone verified (${phoneObj.formatInternational()})`);
  } else {
    pCrit = true;
    personalFailed.push(phoneTrim ? 'Invalid Indian (+91) or international phone number.' : 'Phone number is required.');
    const suggestedPhone =
      !phoneTrim.startsWith('+') && phoneDigitsOnly.length === 10 && /^[6-9]/.test(phoneDigitsOnly)
        ? `+91 ${phoneDigitsOnly}`
        : undefined;
    issues.push({
      id: phoneTrim ? 'personal-invalid-phone' : 'personal-missing-phone',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: QUALITY_STATUS.CRITICAL_ERROR,
      title: phoneTrim ? 'Invalid Indian or international phone number' : 'Phone number is required',
      what: phoneTrim ? `"${phoneTrim}" is not a valid phone number (+91 default for India).` : 'Phone number is blank.',
      why: 'Phone number is a mandatory contact field for interview scheduling.',
      how: 'Enter a valid 10-digit Indian mobile number (+91 9876543210) or international number.',
      suggestedReplacement: suggestedPhone,
      targetSection: 'personal',
      canFixWithAi: Boolean(suggestedPhone),
      fixAction: suggestedPhone ? { type: 'apply-field', field: 'phone', value: suggestedPhone } : undefined,
    });
  }

  // Professional Title (optional)
  const titleTrim = String(p.professionalTitle || '').trim();
  if (titleTrim) {
    personalMaxWeight += 1.5;
    if (titleTrim.length >= 2 && !isLikelyRandomString(titleTrim)) {
      personalEarned += 1.5;
      personalPassed.push('Professional title validated');
    } else {
      pWarn = true;
      personalFailed.push(`Professional title "${titleTrim}" looks invalid.`);
      issues.push({
        id: 'personal-invalid-title',
        category: 'personal',
        categoryLabel: 'Personal Information',
        severity: 'warning',
        status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
        title: 'Professional title needs clarity',
        what: `"${titleTrim}" appears invalid or random.`,
        why: 'Clear target titles help recruiters immediately classify your profile.',
        how: 'Enter a clear title or leave the optional field blank.',
        targetSection: 'personal',
        canFixWithAi: false,
      });
    }
  }

  // Location (optional — omitted causes zero penalty)
  const locTrim = String(p.location || '').trim();
  if (!locTrim) {
    personalRecs.push('Location omitted (optional).');
  } else if (p.locationVerified) {
    personalMaxWeight += 3.5;
    personalEarned += 3.5;
    personalPassed.push(`Location confirmed (${locTrim})`);
  } else if (/[^ \p{L}0-9,.'()-]/u.test(locTrim) || isLikelyRandomString(locTrim)) {
    personalMaxWeight += 3.5;
    pWarn = true;
    personalFailed.push(`"${locTrim}" does not look like a valid geographical location.`);
    issues.push({
      id: 'personal-invalid-location',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid or unverified location',
      what: `"${locTrim}" failed location validation.`,
      why: 'Non-geographical location strings reduce trust and break location filters.',
      how: 'Enter a real City, State, Country and verify it.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  } else {
    pUnavail = true;
    personalRecs.push('Location geocoding verification unavailable offline.');
  }

  // LinkedIn (optional)
  const liTrim = String(p.linkedin || '').trim();
  const liCheck = isStrictHttpsUrl(liTrim, 'linkedin.com');
  if (!liCheck.provided) {
    personalRecs.push('Optional LinkedIn omitted cleanly.');
  } else if (liCheck.valid && /^\/(in|pub)\/[a-zA-Z0-9._%-]{2,100}\/?$/.test(liCheck.parsed.pathname)) {
    personalMaxWeight += 2.5;
    personalEarned += 2.5;
    personalPassed.push('LinkedIn profile URL format valid');
  } else {
    personalMaxWeight += 2.5;
    pWarn = true;
    personalFailed.push(`Invalid LinkedIn URL: "${liTrim}".`);
    issues.push({
      id: 'personal-invalid-linkedin',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid LinkedIn URL',
      what: `"${liTrim}" is not a valid https://linkedin.com/in/username URL.`,
      why: 'Broken links fail PDF hyperlink checks.',
      how: 'Provide a full HTTPS profile URL like https://www.linkedin.com/in/username.',
      suggestedReplacement: !liTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(liTrim)
        ? `https://www.linkedin.com/in/${liTrim}`
        : undefined,
      targetSection: 'personal',
      canFixWithAi: Boolean(!liTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(liTrim)),
      fixAction: !liTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(liTrim)
        ? { type: 'apply-field', field: 'linkedin', value: `https://www.linkedin.com/in/${liTrim}` }
        : undefined,
    });
  }

  // GitHub (optional)
  const ghTrim = String(p.github || '').trim();
  const ghCheck = isStrictHttpsUrl(ghTrim, 'github.com');
  if (!ghCheck.provided) {
    personalRecs.push('Optional GitHub omitted cleanly.');
  } else if (
    ghCheck.valid &&
    /^\/[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}\/?$/.test(ghCheck.parsed.pathname)
  ) {
    personalMaxWeight += 3.5;
    personalEarned += 3.5;
    personalPassed.push('GitHub profile URL format valid');
  } else {
    personalMaxWeight += 3.5;
    pWarn = true;
    personalFailed.push(`Invalid GitHub URL: "${ghTrim}".`);
    issues.push({
      id: 'personal-invalid-github',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid GitHub profile URL',
      what: `"${ghTrim}" is not a valid https://github.com/username URL.`,
      why: 'Invalid GitHub strings prevent technical reviewers from visiting your profile.',
      how: 'Use https://github.com/<username>.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // LeetCode (optional)
  const lcTrim = String(p.leetcode || '').trim();
  const lcCheck = isStrictHttpsUrl(lcTrim, 'leetcode.com');
  if (!lcCheck.provided) {
    personalRecs.push('Optional LeetCode omitted cleanly.');
  } else if (lcCheck.valid && /^\/(?:u\/)?[a-zA-Z0-9._-]{2,64}\/?$/.test(lcCheck.parsed.pathname)) {
    personalMaxWeight += 2.0;
    personalEarned += 2.0;
    personalPassed.push('LeetCode profile URL format valid');
  } else {
    personalMaxWeight += 2.0;
    pWarn = true;
    personalFailed.push(`Invalid LeetCode URL: "${lcTrim}".`);
    issues.push({
      id: 'personal-invalid-leetcode',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid LeetCode URL',
      what: `"${lcTrim}" is not a valid https://leetcode.com/u/username URL.`,
      why: 'Broken profile URLs fail clickable export checks.',
      how: 'Use https://leetcode.com/u/<username> or leave optional field blank.',
      suggestedReplacement: !lcTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(lcTrim)
        ? `https://leetcode.com/u/${lcTrim}`
        : undefined,
      targetSection: 'personal',
      canFixWithAi: Boolean(!lcTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(lcTrim)),
      fixAction: !lcTrim.includes('.') && /^[a-zA-Z0-9._-]+$/.test(lcTrim)
        ? { type: 'apply-field', field: 'leetcode', value: `https://leetcode.com/u/${lcTrim}` }
        : undefined,
    });
  }

  // Portfolio (optional when blank)
  const portTrim = String(p.portfolio || '').trim();
  const portCheck = isStrictHttpsUrl(portTrim);
  if (!portCheck.provided) {
    personalPassed.push('Optional portfolio omitted cleanly');
  } else if (portCheck.valid) {
    personalMaxWeight += 3.0;
    personalEarned += 3.0;
    personalPassed.push('Portfolio HTTPS URL valid');
  } else {
    personalMaxWeight += 3.0;
    pWarn = true;
    personalFailed.push(`Invalid Portfolio URL: "${portTrim}".`);
    issues.push({
      id: 'personal-invalid-portfolio',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid Portfolio URL',
      what: portCheck.reason,
      why: 'Invalid portfolio links break clickable exports.',
      how: 'Use https://your-domain.com or leave optional field blank.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // Optional Additional Information (+ Add More Information)
  const additionalList = Array.isArray(p.additionalFields) ? p.additionalFields : [];
  additionalList.forEach((field, idx) => {
    const res = validateAdditionalFieldLocal(field);
    if (!res.provided) return;
    personalMaxWeight += 2.0;
    if (res.valid) {
      personalEarned += 2.0;
      personalPassed.push(res.note);
    } else {
      pWarn = true;
      personalFailed.push(res.reason);
      issues.push({
        id: `personal-invalid-additional-${field.id || idx}`,
        category: 'personal',
        categoryLabel: 'Personal Information',
        severity: 'warning',
        status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
        title: `Invalid ${res.label}`,
        what: res.reason,
        why: 'Entered optional fields must be valid in the resume.',
        how: `Fix ${res.label}, hide this field, or remove it.`,
        targetSection: 'personal',
        canFixWithAi: false,
      });
    }
  });

  categories.push({
    key: 'personal',
    label: 'Personal Information',
    score: Math.min(10, Math.max(0, Math.round((personalEarned / personalMaxWeight) * 10))),
    max: 10,
    status: pCrit
      ? QUALITY_STATUS.CRITICAL_ERROR
      : pWarn
      ? QUALITY_STATUS.NEEDS_IMPROVEMENT
      : pUnavail
      ? QUALITY_STATUS.VERIFICATION_UNAVAILABLE
      : QUALITY_STATUS.PASSED,
    applicable: true,
    passedChecks: personalPassed,
    failedChecks: personalFailed,
    recommendations: personalRecs,
  });

  // 2. Education (15 pts)
  const eduList = Array.isArray(resume?.education) ? resume.education : [];
  let eduScore = 0;
  let eduWarn = false;
  const eduPassed = [];
  const eduFailed = [];
  if (eduList.length === 0) {
    eduWarn = true;
    eduFailed.push('Education section is empty.');
    issues.push({
      id: 'education-missing',
      category: 'education',
      categoryLabel: 'Education',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Education section is empty',
      what: 'No academic qualification entered.',
      why: 'Education verifies academic credentials and graduation timeline.',
      how: 'Add degree, institution, dates, and optional CGPA.',
      targetSection: 'education',
      canFixWithAi: false,
    });
  } else {
    eduList.forEach((edu, idx) => {
      let pts = 0;
      const label = edu.degree || edu.institution || `Education #${idx + 1}`;
      if (edu.degree?.trim()) pts += 5;
      else eduWarn = true;
      if (edu.institution?.trim()) pts += 5;
      else eduWarn = true;

      const sD = parseResumeDate(edu.startDate);
      const effectiveEnd = edu.currentlyPursuing && !String(edu.endDate || '').trim()
        ? 'Present'
        : edu.endDate;
      const eD = parseResumeDate(effectiveEnd);
      if (sD && eD && (eD.isOngoing || sD.value <= eD.value)) pts += 5;
      else {
        eduWarn = true;
        eduFailed.push(`Invalid/contradictory dates in ${label}.`);
        issues.push({
          id: `education-contradictory-dates-${idx}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
          title: `Invalid or contradictory education dates (${label})`,
          what: 'Start date is missing or after end date.',
          why: 'Contradictory timelines fail recruiter review.',
          how: 'Ensure start year <= end year (or Present).',
          targetSection: 'education',
          canFixWithAi: false,
        });
      }

      // Optional CGPA / Percentage validated only when enabled and entered (omitted scores/locations never penalize)
      const scoreEnabled = edu.showScore !== undefined ? Boolean(edu.showScore) : Boolean(edu.cgpa?.trim());
      if (scoreEnabled && edu.cgpa?.trim()) {
        const numMatch = String(edu.cgpa).match(/(\d+(?:\.\d+)?)/);
        const val = numMatch ? parseFloat(numMatch[1]) : NaN;
        const scale = edu.gradingScale || (/%/.test(edu.cgpa) ? 'percentage' : '10.0');
        const bad =
          Number.isNaN(val) ||
          (scale === '4.0' && (val <= 0 || val > 4.0)) ||
          (scale === '10.0' && (val <= 0 || val > 10.0)) ||
          (scale === 'percentage' && (val < 0 || val > 100));
        if (bad) {
          pts = Math.max(0, pts - 2);
          eduWarn = true;
          eduFailed.push(`Invalid CGPA / Percentage (${edu.cgpa}) in ${label}.`);
          issues.push({
            id: `education-cgpa-${idx}`,
            category: 'education',
            categoryLabel: 'Education',
            severity: 'warning',
            status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
            title: `Invalid CGPA / Percentage (${label})`,
            what: `Academic score "${edu.cgpa}" exceeds its declared scale.`,
            why: 'Academic score should align with its grading scale.',
            how: 'Fix the grading scale or score, or toggle CGPA display off.',
            targetSection: 'education',
            canFixWithAi: false,
          });
        }
      }

      eduScore = Math.max(eduScore, Math.min(15, pts));
    });
    if (!eduWarn) eduPassed.push(`Education verified (${eduList.length} entry/entries)`);
  }
  categories.push({
    key: 'education',
    label: 'Education',
    score: eduScore,
    max: 15,
    status: eduWarn ? QUALITY_STATUS.NEEDS_IMPROVEMENT : QUALITY_STATUS.PASSED,
    applicable: true,
    passedChecks: eduPassed,
    failedChecks: eduFailed,
    recommendations: [],
  });

  // 3. Skills (15 pts)
  let skillsScore = 0;
  let skillsWarn = false;
  const skillsPassed = [];
  const skillsFailed = [];
  const allSkills = [];
  const seen = new Set();
  const dups = [];
  const skillArrays = [
    ...Object.entries(resume?.skills || {})
      .filter(([k]) => k !== 'customCategories')
      .map(([, list]) => list),
    ...(Array.isArray(resume?.skills?.customCategories)
      ? resume.skills.customCategories.map((c) => c?.items)
      : []),
  ];
  skillArrays.forEach((arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((raw) => {
      const s = String(raw || '').trim();
      if (!s) return;
      allSkills.push(s);
      const low = s.toLowerCase();
      if (seen.has(low)) dups.push(s);
      else seen.add(low);
    });
  });

  if (hiddenSections.has('skills') || allSkills.length === 0) {
    skillsWarn = true;
    skillsFailed.push('No visible skills listed.');
    issues.push({
      id: 'skills-empty',
      category: 'skills',
      categoryLabel: 'Technical Skills',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Technical Skills missing or hidden',
      what: 'No skills listed in visible Skills section.',
      why: 'Technical roles filter heavily on declared skills.',
      how: 'Add verified technical skills across structured categories.',
      targetSection: 'skills',
      canFixWithAi: false,
    });
  } else {
    skillsScore = allSkills.length >= 5 ? 11 : 7;
    if (dups.length === 0) {
      skillsScore += 4;
      skillsPassed.push(`${allSkills.length} unique skills verified`);
    } else {
      skillsWarn = true;
      skillsFailed.push(`Duplicate skills: ${[...new Set(dups)].join(', ')}`);
      issues.push({
        id: 'skills-duplicates',
        category: 'skills',
        categoryLabel: 'Technical Skills',
        severity: 'warning',
        status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
        title: `Duplicate skills detected (${[...new Set(dups)].join(', ')})`,
        what: `Repeated skills: ${[...new Set(dups)].join(', ')}.`,
        why: 'Duplicate keywords look unpolished.',
        how: 'Keep one unique occurrence per skill.',
        targetSection: 'skills',
        canFixWithAi: true,
        fixAction: { type: 'dedupe-skills' },
      });
    }
  }
  categories.push({
    key: 'skills',
    label: 'Technical Skills',
    score: skillsScore,
    max: 15,
    status: skillsWarn ? QUALITY_STATUS.NEEDS_IMPROVEMENT : QUALITY_STATUS.PASSED,
    applicable: true,
    passedChecks: skillsPassed,
    failedChecks: skillsFailed,
    recommendations: [],
  });

  // 4. Experience (Optional — Students & Freshers evaluated separately without penalty!)
  const rawExpList = Array.isArray(resume?.experience) ? resume.experience : [];
  const expList = hiddenSections.has('experience')
    ? []
    : rawExpList.filter(
        (e) =>
          e &&
          !e.hidden &&
          Boolean(
            e.jobTitle?.trim() ||
              e.company?.trim() ||
              e.responsibilities?.trim() ||
              e.achievements?.trim() ||
              e.technologiesUsed?.trim()
          )
      );
  const internList = hiddenSections.has('internships')
    ? []
    : (Array.isArray(resume?.internships) ? resume.internships : []).filter(
        (it) => it && Boolean(it.role?.trim() || it.company?.trim() || it.description?.trim())
      );
  const isFresherNoExp = expList.length === 0;
  const currentYearLocal = new Date().getFullYear();
  const hasOngoingEduLocal = eduList.some((e) => {
    if (e?.currentlyPursuing) return true;
    const endP = parseResumeDate(e?.endDate);
    return Boolean(endP && (endP.isOngoing || endP.year >= currentYearLocal));
  });
  const careerProfileType = !isFresherNoExp
    ? 'experienced'
    : hasOngoingEduLocal || (resume?.coursework || []).length > 0 || internList.length > 0
    ? 'student'
    : 'fresher';
  const atsProfile = {
    profileType: careerProfileType,
    profileLabel:
      careerProfileType === 'experienced'
        ? 'Experienced Professional'
        : careerProfileType === 'student'
        ? 'Student Profile'
        : 'Fresher Profile',
    experienceRequired: false,
    evaluatedCriteria:
      careerProfileType === 'experienced'
        ? ['Personal Information', 'Education', 'Work Experience', 'Projects', 'Technical Skills', 'Credentials', 'ATS Formatting']
        : [
            'Education',
            'Technical Skills',
            'Academic Projects',
            ...(internList.length > 0 ? ['Internships'] : []),
            ...((resume?.certifications || []).length > 0 ? ['Certifications'] : []),
            ...((resume?.achievements || []).length > 0 ? ['Achievements'] : []),
          ],
    experienceNote: isFresherNoExp
      ? 'Work Experience omitted or hidden — evaluated on Education, Technical Skills, Academic Projects, Internships & Credentials without penalty.'
      : `Evaluated ${expList.length} active role(s).`,
  };

  let expScore = isFresherNoExp ? 0 : 10;
  let expWarn = false;
  if (!isFresherNoExp) {
    expList.forEach((e, idx) => {
      if (!e.company?.trim() || !e.jobTitle?.trim() || !e.responsibilities?.trim()) {
        expWarn = true;
        expScore = Math.max(4, expScore - 3);
        issues.push({
          id: `experience-incomplete-${idx}`,
          category: 'experience',
          categoryLabel: 'Experience',
          severity: 'warning',
          status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
          title: `Incomplete experience entry (#${idx + 1})`,
          what: 'Company, title, or responsibilities missing.',
          why: 'Complete role entries help validate work history.',
          how: 'Fill in role details and bullet points.',
          targetSection: 'experience',
          canFixWithAi: false,
        });
      }
    });
  }
  categories.push({
    key: 'experience',
    label: 'Experience',
    score: expScore,
    max: isFresherNoExp ? 0 : 10,
    status: isFresherNoExp
      ? QUALITY_STATUS.NOT_APPLICABLE
      : expWarn
      ? QUALITY_STATUS.NEEDS_IMPROVEMENT
      : QUALITY_STATUS.PASSED,
    applicable: !isFresherNoExp,
    passedChecks: isFresherNoExp
      ? [`${atsProfile.profileLabel}: Work Experience marked Not Applicable without fresher penalty`]
      : [`Work experience verified (${expList.length} role(s))`],
    failedChecks: [],
    recommendations: [],
  });

  if (isFresherNoExp && internList.length > 0) {
    const completeInterns = internList.filter((i) => i.company?.trim() && i.role?.trim() && i.description?.trim()).length;
    const allInternOk = completeInterns === internList.length;
    categories.push({
      key: 'internships',
      label: 'Internships (Optional)',
      score: allInternOk ? 10 : Math.max(5, Math.round((completeInterns / internList.length) * 10)),
      max: 10,
      status: allInternOk ? QUALITY_STATUS.PASSED : QUALITY_STATUS.NEEDS_IMPROVEMENT,
      applicable: true,
      passedChecks: allInternOk ? [`${internList.length} internship(s) verified cleanly`] : [],
      failedChecks: allInternOk ? [] : ['Complete internship role, company, and description.'],
      recommendations: [],
    });
  }

  // 5. Projects (20 pts)
  const projList = Array.isArray(resume?.projects) ? resume.projects : [];
  let projScore = 0;
  let projWarn = false;
  const projPassed = [];
  const projFailed = [];
  if (projList.length === 0) {
    projWarn = true;
    projFailed.push('No projects added.');
    issues.push({
      id: 'projects-missing',
      category: 'projects',
      categoryLabel: 'Projects',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'No projects listed',
      what: 'Projects section is empty.',
      why: 'Projects demonstrate applied technical skills.',
      how: 'Add 1–3 projects with technologies and implementation details.',
      targetSection: 'projects',
      canFixWithAi: false,
    });
  } else {
    projList.forEach((pr, idx) => {
      let pts = 0;
      const label = pr.projectName || `Project #${idx + 1}`;
      if (pr.projectName?.trim()) pts += 3;
      if (pr.projectRole?.trim()) pts += 2;
      if (pr.technologiesUsed?.trim()) pts += 3;

      const desc = (pr.projectDescription || '').trim();
      const impact = (pr.measurableImpact || '').trim();
      const combined = [desc, impact].filter(Boolean).join('\n');
      const vague =
        !desc ||
        desc.length < 45 ||
        VAGUE_PROJECT_PATTERNS.some((re) => re.test(desc));
      if (!vague) {
        const hasAction = ACTION_VERBS.some((v) => new RegExp(`\\b${v}\\b`, 'i').test(combined));
        const hasTech = TECH_DEPTH_TERMS.some((t) => combined.toLowerCase().includes(t));
        pts += 4 + (hasAction ? 2 : 0) + (hasTech ? 2 : 0);
      } else {
        projWarn = true;
        projFailed.push(`Weak or empty description for ${label}.`);
        issues.push({
          id: `projects-weak-desc-${idx}`,
          category: 'projects',
          categoryLabel: 'Projects',
          severity: 'warning',
          status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
          title: desc ? `Vague project description (${label})` : `Empty project description (${label})`,
          what: desc ? 'Description lacks technical depth, action verbs, or outcomes.' : 'Description is blank.',
          why: 'Strong project bullets demonstrate engineering impact.',
          how: 'Add implementation details, technologies used, and concrete outcomes.',
          targetSection: 'projects',
          canFixWithAi: Boolean(pr.projectName?.trim() || desc),
          fixAction: { type: 'improve-project', index: idx },
        });
      }
      pts += 4;
      projScore = Math.max(projScore, Math.min(20, pts));
    });
    if (!projWarn) projPassed.push(`Projects verified (${projList.length})`);
  }
  categories.push({
    key: 'projects',
    label: 'Projects',
    score: projScore,
    max: 20,
    status: projWarn ? QUALITY_STATUS.NEEDS_IMPROVEMENT : QUALITY_STATUS.PASSED,
    applicable: true,
    passedChecks: projPassed,
    failedChecks: projFailed,
    recommendations: [],
  });

  // 6. Certifications & Achievements (10 pts when provided, NOT APPLICABLE when hidden or empty)
  const bothHidden = hiddenSections.has('certifications') && hiddenSections.has('achievements');
  const certCount = resume?.certifications?.length || 0;
  const achCount = resume?.achievements?.length || 0;
  const hasCreds = certCount > 0 || achCount > 0;
  categories.push({
    key: 'credentials',
    label: 'Certifications & Achievements',
    score: bothHidden || !hasCreds ? 0 : 10,
    max: bothHidden || !hasCreds ? 0 : 10,
    status: bothHidden || !hasCreds ? QUALITY_STATUS.NOT_APPLICABLE : QUALITY_STATUS.PASSED,
    applicable: !bothHidden && hasCreds,
    passedChecks: bothHidden
      ? ['Optional sections hidden by user']
      : hasCreds
      ? ['Credentials present']
      : ['Optional Certifications & Achievements not added (no score penalty)'],
    failedChecks: [],
    recommendations: [],
  });

  // 7. ATS Formatting & Grammar Readability (20 pts)
  let atsScore = 20;
  let atsCrit = false;
  let atsWarn = false;
  const atsPassed = [];
  const atsFailed = [];
  if (domAudit.overlaps.length > 0 || domAudit.clippedPages.length > 0) {
    atsCrit = true;
    atsScore = 8;
    atsFailed.push('Overlapping or clipped layout detected.');
    issues.push({
      id: 'ats-layout-broken',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting',
      severity: 'critical',
      status: QUALITY_STATUS.CRITICAL_ERROR,
      title: 'Overlapping or clipped layout detected',
      what: [...domAudit.overlaps, ...domAudit.clippedPages.map((pg) => `Page ${pg} clipped`)].join('; '),
      why: 'Clipped or overlapping text renders broken PDFs.',
      how: 'Reset typography and margins.',
      targetSection: 'design',
      canFixWithAi: true,
      fixAction: { type: 'reset-typography' },
    });
  }
  const grammarProblems = evaluateGrammarAndReadabilityLocal(resume);
  if (grammarProblems.length > 0 && !atsCrit) {
    atsWarn = true;
    atsScore = Math.max(10, atsScore - 2);
    atsFailed.push(...grammarProblems);
    issues.push({
      id: 'ats-grammar-readability',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting & Readability',
      severity: 'warning',
      status: QUALITY_STATUS.NEEDS_IMPROVEMENT,
      title: 'Grammar or readability improvements recommended',
      what: grammarProblems.join(' '),
      why: 'Spelling typos or dense unbulleted text lower readability.',
      how: 'Fix spelling/capitalization errors or format prose as concise bullets.',
      targetSection: 'projects',
      canFixWithAi: false,
    });
  }
  if (!atsCrit && !atsWarn) {
    atsPassed.push('Formatting, readability, and grammar checks passed');
  }
  const hasOptionalBody = [
    ...(resume?.internships || []),
    ...(resume?.certifications || []),
    ...(resume?.achievements || []),
    ...(resume?.languages || []),
    ...(resume?.volunteer || []),
    ...(resume?.publications || []),
    ...(resume?.coursework || []),
    ...(resume?.leadership || []),
    ...(resume?.awards || []),
    ...(resume?.research || []),
    ...(resume?.hobbies || []),
    ...(resume?.memberships || []),
    ...(resume?.references || []),
    ...((resume?.customSections || []).flatMap((cs) => cs.entries || [])),
  ].length > 0;

  const hasBody =
    Boolean(resume?.summary?.professionalSummary?.trim() || resume?.summary?.careerObjective?.trim()) ||
    eduList.length > 0 ||
    expList.length > 0 ||
    projList.length > 0 ||
    allSkills.length > 0 ||
    hasOptionalBody;
  if (!hasBody) {
    atsCrit = true;
    atsScore = 0;
    issues.push({
      id: 'ats-empty-body',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting',
      severity: 'critical',
      status: QUALITY_STATUS.CRITICAL_ERROR,
      title: 'Resume body has no content sections',
      what: 'No summary, education, skills, projects, or experience entered.',
      why: 'Cannot approve an empty resume.',
      how: 'Fill in Education, Skills, and Projects or Experience.',
      targetSection: 'education',
      canFixWithAi: false,
    });
  }
  categories.push({
    key: 'atsFormatting',
    label: 'ATS Formatting and Readability',
    score: atsScore,
    max: 20,
    status: atsCrit
      ? QUALITY_STATUS.CRITICAL_ERROR
      : atsWarn
      ? QUALITY_STATUS.NEEDS_IMPROVEMENT
      : QUALITY_STATUS.PASSED,
    applicable: true,
    passedChecks: atsCrit ? [] : atsPassed,
    failedChecks: atsFailed,
    recommendations: [],
  });

  const earned = categories.reduce((s, c) => s + (c.applicable ? c.score : 0), 0);
  const maxSum = categories.reduce((s, c) => s + (c.applicable ? c.max : 0), 0);
  const overallScore = maxSum > 0 ? Math.min(100, Math.round((earned / maxSum) * 100)) : 0;

  return applyIgnoredToReport(
    {
      overallScore,
      analyzedAt: new Date().toISOString(),
      categories,
      issues,
      passedChecks: categories.flatMap((c) => c.passedChecks),
      locationConfirmations: [],
      skillConfirmations: [],
      domAudit,
      isFresherProfile: isFresherNoExp,
      atsProfile,
      scoreNote:
        'Deterministic Resume Quality Score based on data validity, completeness, and formatting rules. Separate from Job Description Match Score.',
    },
    ignoredIssueIds
  );
}

/**
 * Authoritative async validation calling backend validation engine (Nominatim geocoding,
 * MX records, GitHub API, URL availability, and Job Match Score), falling back safely
 * to local evaluation if backend is offline.
 */
export async function runAuthoritativeQualityValidation(
  resume,
  rootEl = null,
  ignoredIssueIds = [],
  jobDescription = '',
  targetRole = ''
) {
  const domAudit = inspectRenderedDomLayout(rootEl);
  try {
    const { data } = await api.post('/validation/resume', {
      resume,
      domAudit,
      jobDescription,
      targetRole: targetRole || resume?.personalInfo?.professionalTitle || '',
    });
    return {
      qualityReport: applyIgnoredToReport({ ...data.qualityReport, domAudit }, ignoredIssueIds),
      jobMatch: data.jobMatch,
      source: 'backend',
    };
  } catch {
    return {
      qualityReport: evaluateResumeQuality(resume, rootEl, ignoredIssueIds),
      jobMatch: {
        evaluated: false,
        status: 'NOT EVALUATED',
        matchScore: null,
        matchedRequirements: [],
        partiallyMatchedRequirements: [],
        missingRequirements: [],
        suggestedImprovements: ['Connect backend server to evaluate Job Description Match Score.'],
        disclaimer: 'Job Description Match Score not evaluated.',
      },
      source: 'local-fallback',
    };
  }
}
