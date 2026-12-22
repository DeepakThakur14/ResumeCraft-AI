import {
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_SECTION_ORDER,
  OPTIONAL_SECTION_CATALOG,
  createEmptyResume,
} from '../constants/defaultResume.js';

const OPTIONAL_STD_KEYS = OPTIONAL_SECTION_CATALOG.filter((o) => !o.isCustom).map((o) => o.key);

/**
 * Normalizes any resume object (from DB, template sample, or partial state)
 * so all nested structures and arrays are guaranteed safe.
 */
export function normalizeResumeData(raw = {}) {
  const base = createEmptyResume(raw.templateSlug || 'modern-professional', raw.title || 'Untitled Resume');

  const customSections = Array.isArray(raw.customSections) ? raw.customSections : [];
  const customKeys = customSections.map((cs) => cs.id).filter(Boolean);

  // Auto-activate any optional sections that already contain entries
  const populatedOptional = OPTIONAL_STD_KEYS.filter(
    (k) => Array.isArray(raw[k]) && raw[k].length > 0
  );
  const savedActiveOptional = Array.isArray(raw.settings?.activeOptionalSections)
    ? raw.settings.activeOptionalSections
    : [];
  const activeOptionalSections = [...new Set([...savedActiveOptional, ...populatedOptional])];

  return {
    ...base,
    id: raw.id ?? null,
    title: raw.title || base.title,
    templateSlug: raw.templateSlug || base.templateSlug,
    updatedAt: raw.updatedAt || null,
    createdAt: raw.createdAt || null,
    personalInfo: {
      ...base.personalInfo,
      ...(raw.personalInfo || {}),
      additionalFields: Array.isArray(raw.personalInfo?.additionalFields)
        ? raw.personalInfo.additionalFields
        : [],
    },
    summary: {
      ...base.summary,
      ...(raw.summary || {}),
    },
    education: Array.isArray(raw.education)
      ? raw.education.map((edu) => {
          const endRaw = String(edu?.endDate || '').trim();
          const pursuing = Boolean(
            edu?.currentlyPursuing || /^(present|current|ongoing|pursuing)$/i.test(endRaw)
          );
          return {
            degree: edu?.degree || '',
            institution: edu?.institution || '',
            startDate: edu?.startDate || '',
            endDate: pursuing && !endRaw ? 'Present' : endRaw,
            currentlyPursuing: pursuing,
            showScore: edu?.showScore !== undefined ? Boolean(edu.showScore) : Boolean(edu?.cgpa?.trim()),
            gradingScale: edu?.gradingScale || '10.0',
            cgpa: edu?.cgpa || '',
          };
        })
      : [],
    skills: {
      programmingLanguages: normalizeSkillArray(raw.skills?.programmingLanguages),
      frontend: normalizeSkillArray(raw.skills?.frontend),
      backend: normalizeSkillArray(raw.skills?.backend),
      databases: normalizeSkillArray(raw.skills?.databases),
      frameworks: normalizeSkillArray(raw.skills?.frameworks),
      cloud: normalizeSkillArray(raw.skills?.cloud),
      dataScience: normalizeSkillArray(raw.skills?.dataScience),
      aiml: normalizeSkillArray(raw.skills?.aiml),
      tools: normalizeSkillArray(
        raw.skills?.tools?.length ? raw.skills.tools : raw.skills?.developerTools
      ),
      coreSubjects: normalizeSkillArray(raw.skills?.coreSubjects),
      softSkills: normalizeSkillArray(raw.skills?.softSkills),
      customCategories: Array.isArray(raw.skills?.customCategories)
        ? raw.skills.customCategories
            .filter((cc) => cc && (cc.label?.trim() || (Array.isArray(cc.items) && cc.items.length > 0)))
            .map((cc, idx) => ({
              id: cc.id || `cat-${idx}`,
              label: String(cc.label || 'Custom Skills').trim(),
              items: normalizeSkillArray(cc.items),
            }))
        : [],
    },
    projects: Array.isArray(raw.projects)
      ? raw.projects.map((p) => ({
          projectName: p?.projectName || '',
          projectRole: p?.projectRole || '',
          technologiesUsed: p?.technologiesUsed || '',
          projectDescription: p?.projectDescription || '',
          measurableImpact: p?.measurableImpact || '',
          githubLink: p?.githubLink || '',
          liveDemoLink: p?.liveDemoLink || '',
        }))
      : [],
    experience: Array.isArray(raw.experience)
      ? raw.experience.map((exp) => ({
          jobTitle: exp?.jobTitle || '',
          company: exp?.company || '',
          employmentType: exp?.employmentType || 'Full-time',
          location: exp?.location || '',
          startDate: exp?.startDate || '',
          endDate: exp?.currentlyWorking ? 'Present' : exp?.endDate || '',
          currentlyWorking: Boolean(exp?.currentlyWorking || /^(present|current)$/i.test(String(exp?.endDate || '').trim())),
          responsibilities: exp?.responsibilities || '',
          achievements: exp?.achievements || '',
          technologiesUsed: exp?.technologiesUsed || '',
          hidden: Boolean(exp?.hidden),
        }))
      : [],
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications.map((c) => ({
          certificationName: c?.certificationName || '',
          issuingOrganization: c?.issuingOrganization || '',
          issueDate: formatMonthYearConsistent(c?.issueDate || ''),
          credentialId: c?.credentialId || '',
          credentialLink: c?.credentialLink || '',
        }))
      : [],
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    internships: Array.isArray(raw.internships) ? raw.internships : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    volunteer: Array.isArray(raw.volunteer) ? raw.volunteer : [],
    publications: Array.isArray(raw.publications) ? raw.publications : [],
    coursework: Array.isArray(raw.coursework) ? raw.coursework : [],
    leadership: Array.isArray(raw.leadership) ? raw.leadership : [],
    awards: Array.isArray(raw.awards) ? raw.awards : [],
    research: Array.isArray(raw.research) ? raw.research : [],
    hobbies: Array.isArray(raw.hobbies) ? raw.hobbies : [],
    memberships: Array.isArray(raw.memberships) ? raw.memberships : [],
    references: Array.isArray(raw.references) ? raw.references : [],
    customSections,
    settings: {
      ...DEFAULT_DESIGN_SETTINGS,
      ...(raw.settings || {}),
      sectionOrder:
        Array.isArray(raw.settings?.sectionOrder) && raw.settings.sectionOrder.length > 0
          ? mergeSectionOrder(raw.settings.sectionOrder, customKeys)
          : [...DEFAULT_SECTION_ORDER, ...customKeys],
      hiddenSections: Array.isArray(raw.settings?.hiddenSections) ? raw.settings.hiddenSections : [],
      activeOptionalSections,
    },
  };
}

function mergeSectionOrder(order, customKeys = []) {
  const allowed = new Set([...DEFAULT_SECTION_ORDER, ...customKeys]);
  const seen = new Set(order);
  const missingStd = DEFAULT_SECTION_ORDER.filter((key) => !seen.has(key));
  const missingCustom = customKeys.filter((key) => !seen.has(key));
  return [...order.filter((key) => allowed.has(key)), ...missingStd, ...missingCustom];
}

function normalizeSkillArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((s) => String(s).trim()).filter(Boolean);
}

/**
 * Generates clean PDF filename e.g. Rahul_Sharma_Resume.pdf
 */
export function getResumePdfFilename(resume) {
  const rawName = resume?.personalInfo?.fullName?.trim() || resume?.title?.trim() || 'My';
  const cleaned = rawName
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const safeBase = cleaned || 'My';
  if (safeBase.toLowerCase().endsWith('_resume')) {
    return `${safeBase}.pdf`;
  }
  return `${safeBase}_Resume.pdf`;
}

/**
 * Ensures external URLs start with https:// when missing protocol.
 */
export function formatExternalUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function displayUrlLabel(url) {
  if (!url) return '';
  return String(url)
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

/**
 * Normalizes month-year date strings (e.g. "2024-08", "08/2024", "october 2024")
 * into consistent "Mon YYYY" display while preserving plain years ("2024") or empty values.
 */
export function formatMonthYearConsistent(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_NAMES = {
    jan: 'Jan', january: 'Jan',
    feb: 'Feb', february: 'Feb',
    mar: 'Mar', march: 'Mar',
    apr: 'Apr', april: 'Apr',
    may: 'May',
    jun: 'Jun', june: 'Jun',
    jul: 'Jul', july: 'Jul',
    aug: 'Aug', august: 'Aug',
    sep: 'Sep', sept: 'Sep', september: 'Sep',
    oct: 'Oct', october: 'Oct',
    nov: 'Nov', november: 'Nov',
    dec: 'Dec', december: 'Dec',
  };
  let m = s.match(/^(19\d{2}|20\d{2})[-/](\d{1,2})$/);
  if (m) {
    const idx = parseInt(m[2], 10) - 1;
    if (idx >= 0 && idx < 12) return `${SHORT_MONTHS[idx]} ${m[1]}`;
  }
  m = s.match(/^(\d{1,2})[-/](19\d{2}|20\d{2})$/);
  if (m) {
    const idx = parseInt(m[1], 10) - 1;
    if (idx >= 0 && idx < 12) return `${SHORT_MONTHS[idx]} ${m[2]}`;
  }
  m = s.match(/^([a-zA-Z]+)[,\s-]+(19\d{2}|20\d{2})$/);
  if (m && MONTH_NAMES[m[1].toLowerCase()]) {
    return `${MONTH_NAMES[m[1].toLowerCase()]} ${m[2]}`;
  }
  return s;
}

/**
 * Formats CGPA / Percentage value consistently according to selected grading scale.
 */
export function formatAcademicScore(rawScore = '', scale = '10.0') {
  const s = String(rawScore || '').trim();
  if (!s) return '';
  if (scale === 'percentage') {
    if (/%/.test(s)) return s;
    if (/^\d+(?:\.\d+)?$/.test(s)) return `${s}%`;
    return s;
  }
  if (scale === '4.0') {
    if (/\/\s*4(?:\.0)?/i.test(s)) return s;
    if (/^\d+(?:\.\d+)?$/.test(s)) return `${s} / 4.0`;
    return s;
  }
  if (/\/\s*10(?:\.0)?/i.test(s) || /cgpa/i.test(s)) return s;
  if (/^\d+(?:\.\d+)?$/.test(s)) return `${s} / 10`;
  return s;
}

/**
 * Splits multiline text (or paragraph prose) into clean bullet lines.
 */
export function splitLines(text) {
  if (!text) return [];
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•\-*]+/, '').trim())
    .filter(Boolean);
}

/**
 * Quick deterministic client-side completeness / score helper for dashboard cards.
 */
export function calculateResumeCompleteness(resume) {
  if (!resume) return 0;
  let score = 0;
  const p = resume.personalInfo || {};
  if (p.fullName) score += 10;
  if (p.professionalTitle) score += 8;
  if (p.email) score += 6;
  if (p.phone) score += 6;
  if (p.location || p.linkedin || p.github) score += 5;

  const summaryText = resume.summary?.professionalSummary || resume.summary?.careerObjective || '';
  if (summaryText.trim().length > 40) score += 15;

  if (resume.education?.length > 0) score += 12;
  const customCount = (resume.skills?.customCategories || []).reduce(
    (sum, cat) => sum + (Array.isArray(cat?.items) ? cat.items.length : 0),
    0
  );
  const skillCount =
    Object.entries(resume.skills || {}).reduce(
      (sum, [k, list]) => sum + (k !== 'customCategories' && Array.isArray(list) ? list.length : 0),
      0
    ) + customCount;
  if (skillCount >= 6) score += 13;
  else if (skillCount > 0) score += 7;

  const hasVisibleExp =
    (resume.experience || []).some(
      (e) => e && !e.hidden && (e.jobTitle?.trim() || e.company?.trim() || e.responsibilities?.trim())
    ) || (resume.internships?.length || 0) > 0;
  const hasStrongProj = (resume.projects?.length || 0) > 0;
  if (hasVisibleExp) score += 15;
  else if ((resume.projects?.length || 0) >= 2 || (hasStrongProj && (resume.certifications?.length > 0 || resume.achievements?.length > 0))) {
    score += 15; // Never penalize students/freshers without formal work experience
  } else if (hasStrongProj) {
    score += 8;
  }

  if (hasStrongProj) score += 10;
  return Math.min(100, score);
}
