export const DEFAULT_SECTION_ORDER = [
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'achievements',
  'certifications',
  'internships',
  'languages',
  'volunteer',
  'publications',
  'coursework',
  'leadership',
  'awards',
  'research',
  'hobbies',
  'memberships',
  'references',
];

export const CORE_SECTION_KEYS = ['personal', 'summary', 'education', 'skills', 'projects'];

export const OPTIONAL_SECTION_CATALOG = [
  { key: 'experience', label: 'Work Experience', description: 'Full-time, part-time, or contract roles' },
  { key: 'internships', label: 'Internships', description: 'Industry internships and fellowships' },
  { key: 'certifications', label: 'Certifications', description: 'Professional certificates and licenses' },
  { key: 'achievements', label: 'Achievements', description: 'Notable accomplishments and rankings' },
  { key: 'languages', label: 'Languages', description: 'Spoken and written languages' },
  { key: 'volunteer', label: 'Volunteer Experience', description: 'Community service and mentoring' },
  { key: 'publications', label: 'Publications', description: 'Research papers, articles, or patents' },
  { key: 'coursework', label: 'Relevant Coursework', description: 'Key university courses and specializations' },
  { key: 'leadership', label: 'Leadership Experience', description: 'Clubs, student bodies, and team leadership' },
  { key: 'awards', label: 'Awards', description: 'Academic or professional honors' },
  { key: 'research', label: 'Research Experience', description: 'Lab work, theses, and research fellowships' },
  { key: 'hobbies', label: 'Hobbies and Interests', description: 'Personal interests outside work' },
  { key: 'memberships', label: 'Professional Memberships', description: 'IEEE, ACM, or industry associations' },
  { key: 'references', label: 'References', description: 'Professional or academic references' },
  { key: 'custom', label: 'Custom Section', description: 'Create a custom titled section with your own entries', isCustom: true },
];

export const SECTION_LABELS = {
  personal: 'Personal Info',
  summary: 'Professional Summary',
  education: 'Education',
  skills: 'Technical Skills',
  projects: 'Projects',
  experience: 'Work Experience',
  certifications: 'Certifications',
  achievements: 'Achievements',
  internships: 'Internships',
  languages: 'Languages',
  volunteer: 'Volunteer Experience',
  publications: 'Publications',
  coursework: 'Relevant Coursework',
  leadership: 'Leadership Experience',
  awards: 'Awards',
  research: 'Research Experience',
  hobbies: 'Hobbies & Interests',
  memberships: 'Professional Memberships',
  references: 'References',
};

export const ADDITIONAL_INFO_OPTIONS = [
  { type: 'hackerrank', label: 'HackerRank', placeholder: 'https://www.hackerrank.com/profile/username', isUrl: true, domain: 'hackerrank.com' },
  { type: 'codechef', label: 'CodeChef', placeholder: 'https://www.codechef.com/users/username', isUrl: true, domain: 'codechef.com' },
  { type: 'geeksforgeeks', label: 'GeeksforGeeks', placeholder: 'https://www.geeksforgeeks.org/user/username', isUrl: true, domain: 'geeksforgeeks.org' },
  { type: 'kaggle', label: 'Kaggle', placeholder: 'https://www.kaggle.com/username', isUrl: true, domain: 'kaggle.com' },
  { type: 'stackoverflow', label: 'Stack Overflow', placeholder: 'https://stackoverflow.com/users/id/name', isUrl: true, domain: 'stackoverflow.com' },
  { type: 'researchgate', label: 'ResearchGate', placeholder: 'https://www.researchgate.net/profile/name', isUrl: true, domain: 'researchgate.net' },
  { type: 'medium', label: 'Medium', placeholder: 'https://medium.com/@username', isUrl: true, domain: 'medium.com' },
  { type: 'twitter', label: 'X / Twitter', placeholder: 'https://x.com/username', isUrl: true, domain: '' },
  { type: 'behance', label: 'Behance', placeholder: 'https://www.behance.net/username', isUrl: true, domain: 'behance.net' },
  { type: 'dribbble', label: 'Dribbble', placeholder: 'https://dribbble.com/username', isUrl: true, domain: 'dribbble.com' },
  { type: 'other_website', label: 'Other Website', placeholder: 'https://your-site.com', isUrl: true, domain: '' },
  { type: 'custom', label: 'Custom Field', placeholder: 'Enter value...', isUrl: false, domain: '' },
];

export const FONT_OPTIONS = [
  { label: 'Inter (Modern Sans)', value: "'Inter', sans-serif" },
  { label: 'Source Sans 3 (Clean)', value: "'Source Sans 3', sans-serif" },
  { label: 'Lato (Friendly)', value: "'Lato', sans-serif" },
  { label: 'Merriweather (Classic Serif)', value: "'Merriweather', serif" },
  { label: 'Playfair Display (Editorial)', value: "'Playfair Display', serif" },
  { label: 'JetBrains Mono (Developer)', value: "'JetBrains Mono', monospace" },
];

export const COLOR_PALETTES = [
  {
    name: 'Executive Slate & Royal',
    primaryColor: '#2563eb',
    headingColor: '#0f172a',
    textColor: '#334155',
  },
  {
    name: 'Midnight Navy & Teal',
    primaryColor: '#0d9488',
    headingColor: '#0f172a',
    textColor: '#334155',
  },
  {
    name: 'Deep Indigo & Charcoal',
    primaryColor: '#4f46e5',
    headingColor: '#1e293b',
    textColor: '#334155',
  },
  {
    name: 'Classic Monochrome ATS',
    primaryColor: '#111827',
    headingColor: '#111827',
    textColor: '#1f2937',
  },
  {
    name: 'Burgundy & Graphite',
    primaryColor: '#9f1239',
    headingColor: '#18181b',
    textColor: '#3f3f46',
  },
  {
    name: 'Forest Emerald & Ink',
    primaryColor: '#047857',
    headingColor: '#0f172a',
    textColor: '#334155',
  },
];

export const DEFAULT_DESIGN_SETTINGS = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 10.5, // pt
  primaryColor: '#2563eb',
  headingColor: '#0f172a',
  textColor: '#334155',
  sectionSpacing: 14, // px
  lineSpacing: 1.45,
  pageMargin: 14, // mm
  headerStyle: 'auto', // 'auto' | 'icons' | 'plain'
  skillsStyle: 'auto', // 'auto' | 'pills' | 'grid' | 'inline'
  sectionOrder: [...DEFAULT_SECTION_ORDER],
  hiddenSections: [],
  activeOptionalSections: [],
};

export const TECHNICAL_SKILL_CATEGORIES = [
  { key: 'programmingLanguages', label: 'Programming Languages' },
  { key: 'frontend', label: 'Frontend' },
  { key: 'backend', label: 'Backend' },
  { key: 'databases', label: 'Databases' },
  { key: 'frameworks', label: 'Frameworks' },
  { key: 'cloud', label: 'Cloud' },
  { key: 'dataScience', label: 'Data Science' },
  { key: 'aiml', label: 'AI/ML' },
  { key: 'tools', label: 'Tools' },
  { key: 'coreSubjects', label: 'Core Computer Science' },
];

export const createEmptyResume = (templateSlug = 'modern-professional', title = 'Untitled Resume') => ({
  id: null,
  title,
  templateSlug,
  personalInfo: {
    fullName: '',
    professionalTitle: '',
    email: '',
    phone: '',
    location: '',
    locationVerified: false,
    locationMetadata: null,
    linkedin: '',
    github: '',
    leetcode: '',
    portfolio: '',
    profilePhoto: '',
    additionalFields: [],
  },
  summary: {
    careerObjective: '',
    professionalSummary: '',
  },
  education: [],
  skills: {
    programmingLanguages: [],
    frontend: [],
    backend: [],
    databases: [],
    frameworks: [],
    cloud: [],
    dataScience: [],
    aiml: [],
    tools: [],
    coreSubjects: [],
    softSkills: [],
    customCategories: [],
  },
  projects: [],
  experience: [],
  certifications: [],
  achievements: [],
  internships: [],
  languages: [],
  volunteer: [],
  publications: [],
  coursework: [],
  leadership: [],
  awards: [],
  research: [],
  hobbies: [],
  memberships: [],
  references: [],
  customSections: [],
  settings: {
    ...DEFAULT_DESIGN_SETTINGS,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
    activeOptionalSections: [],
  },
});
