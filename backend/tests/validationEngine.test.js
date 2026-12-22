import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS,
  validateAndScoreResume,
  validateFullName,
  validateEmailWithMx,
  validatePhone,
  verifyLocationWithGeocoder,
  validateGitHubProfile,
  validateLeetCodeUrl,
  analyzeProjectDescriptionQuality,
  validateCgpa,
} from '../src/services/validationService.js';
import { evaluateJobDescriptionMatch } from '../src/services/jobMatchService.js';
import { generateResumeDocxBuffer, verifyGeneratedDocxBuffer } from '../src/services/docxService.js';

function makeBaseValidResume() {
  return {
    title: 'Rahul Sharma Resume',
    templateSlug: 'software-developer',
    personalInfo: {
      fullName: 'Rahul Sharma',
      professionalTitle: 'Full Stack Software Engineer',
      email: 'rahul.sharma@example.com',
      phone: '+91 98765 43210',
      location: 'Jaipur, Rajasthan, India',
      linkedin: 'https://www.linkedin.com/in/rahul-sharma-dev',
      github: 'https://github.com/octocat',
      portfolio: 'https://rahulsharma.dev',
    },
    summary: {
      professionalSummary: 'Full Stack Engineer building React, Express, and MySQL web applications.',
    },
    education: [
      {
        degree: 'B.Tech in Computer Science',
        institution: 'NIT Jaipur',
        startDate: '2022',
        endDate: '2026',
        showScore: true,
        gradingScale: '10.0',
        cgpa: '8.9 / 10',
      },
    ],
    skills: {
      programmingLanguages: ['JavaScript', 'Python', 'SQL'],
      frontend: ['React.js', 'Tailwind CSS'],
      backend: ['Node.js', 'Express.js'],
      databases: ['MySQL', 'Redis'],
      frameworks: [],
      cloud: ['AWS'],
      dataScience: [],
      aiml: [],
      tools: ['Git', 'Docker'],
      coreSubjects: ['System Design', 'DBMS'],
    },
    experience: [],
    projects: [
      {
        projectName: 'ResumeCraft AI',
        projectRole: 'Full Stack Developer',
        technologiesUsed: 'React, Node.js, Express, MySQL',
        projectDescription:
          'Architected a full-stack resume builder with REST APIs, MySQL persistence, and automated PDF verification reducing formatting errors by 90%.',
        githubLink: 'https://github.com/octocat/Spoon-Knife',
        liveDemoLink: '',
      },
      {
        projectName: 'QueryPulse SQL Profiler',
        projectRole: 'Backend Developer',
        technologiesUsed: 'Node.js, MySQL, Redis',
        projectDescription:
          'Engineered slow-query index diagnostics and Redis caching middleware improving API throughput by 2.4x.',
        githubLink: '',
        liveDemoLink: '',
      },
    ],
    certifications: [
      {
        certificationName: 'AWS Cloud Practitioner',
        issuingOrganization: 'Amazon Web Services',
        issueDate: '2025',
        credentialLink: '',
      },
    ],
    achievements: [
      {
        title: 'Hackathon Finalist',
        organization: 'Smart India Hackathon',
        date: '2024',
        description: 'Built real-time telemetry alert system among 150 competing teams.',
      },
    ],
  };
}

// Stubbed external network dependencies for deterministic unit tests
const deterministicDeps = {
  resolveMx: async (domain) =>
    domain === 'gmail.com' || domain === 'example.com'
      ? [{ exchange: 'mx.example.com', priority: 5 }]
      : [],
  geocodeLocation: async (query) => {
    if (query === 'Jaipur, Rajasthan, India') {
      return {
        provided: true,
        status: STATUS.PASSED,
        valid: true,
        provider: 'OpenStreetMap Nominatim',
        city: 'Jaipur',
        state: 'Rajasthan',
        country: 'India',
        normalizedLocation: 'Jaipur, Rajasthan, India',
        requiresConfirmation: false,
      };
    }
    return {
      provided: true,
      status: STATUS.NEEDS_IMPROVEMENT,
      valid: false,
      provider: 'OpenStreetMap Nominatim',
      message: `"${query}" did not match any geographical city, state, or country.`,
    };
  },
  checkLinkedIn: async () => ({
    provided: true,
    validFormat: true,
    availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
    status: STATUS.PASSED,
    ownershipNote: 'Valid LinkedIn format; profile ownership not verified.',
  }),
  checkGitHubUser: async (username) => ({
    provided: true,
    validFormat: true,
    username,
    profileExists: true,
    availabilityStatus: STATUS.PASSED,
    status: STATUS.PASSED,
    ownershipNote: `GitHub user "${username}" exists publicly (ownership not verified).`,
  }),
  checkGitHubRepo: async (owner, repo) => ({
    provided: true,
    validFormat: true,
    publicAccessible: true,
    availabilityStatus: STATUS.PASSED,
    status: STATUS.PASSED,
    note: `Public repository "${owner}/${repo}" accessible.`,
  }),
  checkPublicUrl: async () => ({
    provided: true,
    validFormat: true,
    availabilityStatus: STATUS.PASSED,
    status: STATUS.PASSED,
    note: 'HTTPS URL reachable (200).',
  }),
};

test('TEST 1: Name Rahul Sharma, Email rahul.sharma@example.com, Location Bjyfrdfjgv, GitHub khgutytfy, Portfolio khgtudtytf', async () => {
  const resume = makeBaseValidResume();
  resume.personalInfo.linkedin = '';
  resume.personalInfo.location = 'Bjyfrdfjgv';
  resume.personalInfo.github = 'khgutytfy';
  resume.personalInfo.portfolio = 'khgtudtytf';

  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const personal = report.categories.find((c) => c.key === 'personal');

  assert.equal(personal.status, STATUS.NEEDS_IMPROVEMENT);
  assert.ok(personal.score <= 5, `Expected Personal Info <= 5 for garbage location/links, got ${personal.score}`);
  assert.ok(report.issues.some((i) => i.id === 'personal-invalid-location'));
  assert.ok(report.issues.some((i) => i.id === 'personal-invalid-github'));
  assert.ok(report.issues.some((i) => i.id === 'personal-invalid-portfolio'));
});

test('TEST 2: Valid geographical location Jaipur, Rajasthan, India & GitHub https://github.com/octocat', async () => {
  const resume = makeBaseValidResume();
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const personal = report.categories.find((c) => c.key === 'personal');
  assert.equal(personal.status, STATUS.PASSED);
  assert.equal(personal.score, 10);
});

test('TEST 2B (Live Network): Real OpenStreetMap Nominatim & GitHub checks validate Jaipur vs Bjyfrdfjgv cleanly', async () => {
  const goodLoc = await verifyLocationWithGeocoder('Jaipur, Rajasthan, India');
  const badLoc = await verifyLocationWithGeocoder('Bjyfrdfjgv');
  // Accept either PASSED (when online) or VERIFICATION UNAVAILABLE (if offline/rate-limited) — never falsely invalid for Jaipur!
  assert.ok([STATUS.PASSED, STATUS.VERIFICATION_UNAVAILABLE].includes(goodLoc.status));
  if (goodLoc.status === STATUS.PASSED) {
    assert.match(goodLoc.normalizedLocation, /Jaipur/i);
    assert.match(goodLoc.country, /India/i);
  }
  assert.ok([STATUS.NEEDS_IMPROVEMENT, STATUS.VERIFICATION_UNAVAILABLE].includes(badLoc.status));

  const gh = await validateGitHubProfile('https://github.com/octocat');
  assert.equal(gh.validFormat, true);
});

test('TEST 3: Email abc@ produces CRITICAL ERROR and ACTION REQUIRED', async () => {
  const resume = makeBaseValidResume();
  resume.personalInfo.email = 'abc@';
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const personal = report.categories.find((c) => c.key === 'personal');

  assert.equal(personal.status, STATUS.CRITICAL_ERROR);
  assert.equal(report.approvalState, 'ACTION REQUIRED');
  assert.ok(report.criticalErrors.some((i) => i.id === 'personal-invalid-email'));
});

test('TEST 4: GitHub https://example.com/user is rejected as Invalid GitHub profile URL', async () => {
  const ghCheck = await validateGitHubProfile('https://example.com/user', deterministicDeps);
  assert.equal(ghCheck.validFormat, false);
  assert.equal(ghCheck.status, STATUS.NEEDS_IMPROVEMENT);
  assert.match(ghCheck.reason, /github\.com/i);
});

test('TEST 5: No work experience with complete academic projects marks Experience NOT APPLICABLE without fresher penalty', async () => {
  const resume = makeBaseValidResume();
  resume.experience = [];
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const exp = report.categories.find((c) => c.key === 'experience');

  assert.equal(exp.status, STATUS.NOT_APPLICABLE);
  assert.equal(exp.applicable, false);
  assert.ok(report.overallScore >= 90, `Fresher with complete projects should score >= 90, got ${report.overallScore}`);
});

test('TEST 6: Missing optional portfolio causes NO critical error and NO penalty', async () => {
  const resume = makeBaseValidResume();
  resume.personalInfo.portfolio = '';
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const personal = report.categories.find((c) => c.key === 'personal');

  assert.equal(personal.status, STATUS.PASSED);
  assert.equal(personal.score, 10);
  assert.equal(report.criticalErrors.length, 0);
});

test('TEST 7: Valid resume without Job Description leaves Job Match Score as Not Evaluated', async () => {
  const resume = makeBaseValidResume();
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const jobMatch = evaluateJobDescriptionMatch(resume, '');

  assert.ok(report.overallScore >= 85);
  assert.equal(jobMatch.evaluated, false);
  assert.equal(jobMatch.status, 'NOT EVALUATED');
  assert.equal(jobMatch.matchScore, null);
});

test('TEST 8: Geocoding API unavailable returns VERIFICATION UNAVAILABLE (never PASSED or INVALID)', async () => {
  const unavailableDeps = {
    ...deterministicDeps,
    geocodeLocation: async () => ({
      provided: true,
      status: STATUS.VERIFICATION_UNAVAILABLE,
      valid: null,
      message: 'Verification unavailable (geocoding provider unreachable).',
    }),
  };
  const resume = makeBaseValidResume();
  const report = await validateAndScoreResume(resume, null, unavailableDeps);
  const personal = report.categories.find((c) => c.key === 'personal');

  assert.equal(personal.status, STATUS.VERIFICATION_UNAVAILABLE);
  assert.ok(!report.issues.some((i) => i.id === 'personal-invalid-location'));
});

test('Additional Rules: International Name, Phone libphonenumber-js, Vague Project, CGPA Scale & DOCX Text Verification', async () => {
  // International & short names allowed; digits/gibberish rejected
  assert.equal(validateFullName('Li').valid, true);
  assert.equal(validateFullName('José García').valid, true);
  assert.equal(validateFullName('Rahul123').valid, false);
  assert.equal(validateFullName('Bjyfrdfjgv').valid, false);

  // Email MX check clearly distinguishes ownership
  const emailRes = await validateEmailWithMx('rahul.sharma@example.com', deterministicDeps);
  assert.equal(emailRes.syntaxValid, true);
  assert.match(emailRes.ownershipNote, /ownership/i);

  // Phone libphonenumber-js with +91 Indian default country code
  assert.equal(validatePhone('+91 98765 43210').valid, true);
  const inPhone = validatePhone('9876543210');
  assert.equal(inPhone.valid, true);
  assert.equal(inPhone.country, 'IN');
  assert.equal(inPhone.formatted, '+91 98765 43210');
  assert.equal(validatePhone('12345').valid, false);

  // Vague project description detected
  const vague = analyzeProjectDescriptionQuality({
    projectName: 'Portfolio',
    projectDescription: 'Made a website using HTML and CSS.',
  });
  assert.equal(vague.isVague, true);

  // CGPA against grading scale
  assert.equal(validateCgpa('3.9', '4.0').valid, true);
  assert.equal(validateCgpa('5.2', '4.0').valid, false);

  // DOCX export + mammoth text verification
  const resume = makeBaseValidResume();
  const docxBuf = await generateResumeDocxBuffer(resume);
  const docxVerif = await verifyGeneratedDocxBuffer(docxBuf, resume);
  assert.equal(docxVerif.verified, true);
  assert.equal(docxVerif.namePresent, true);
  assert.equal(docxVerif.contactPresent, true);
  assert.equal(docxVerif.educationPresent, true);
  assert.equal(docxVerif.skillsPresent, true);
  assert.equal(docxVerif.projectsPresent, true);
});

test('TEST 9: Mandatory vs Optional Core Fields (empty optionals cause 0 penalty; missing required Phone triggers CRITICAL ERROR)', async () => {
  const mandatoryOnly = makeBaseValidResume();
  mandatoryOnly.personalInfo = {
    fullName: 'Rahul Sharma',
    professionalTitle: '',
    email: 'rahul.sharma@example.com',
    phone: '+91 98765 43210',
    location: '',
    linkedin: '',
    github: '',
    leetcode: '',
    portfolio: '',
    additionalFields: [],
  };
  mandatoryOnly.certifications = [];
  mandatoryOnly.achievements = [];

  const cleanReport = await validateAndScoreResume(mandatoryOnly, null, deterministicDeps);
  const cleanPersonal = cleanReport.categories.find((c) => c.key === 'personal');
  const cleanCreds = cleanReport.categories.find((c) => c.key === 'credentials');
  assert.equal(cleanPersonal.status, STATUS.PASSED);
  assert.equal(cleanPersonal.score, 10);
  assert.equal(cleanCreds.status, STATUS.NOT_APPLICABLE);
  assert.equal(cleanCreds.applicable, false);
  assert.equal(cleanReport.approvalState, 'READY');

  // Removing mandatory phone triggers CRITICAL ERROR and ACTION REQUIRED
  const missingPhone = structuredClone(mandatoryOnly);
  missingPhone.personalInfo.phone = '';
  const phoneReport = await validateAndScoreResume(missingPhone, null, deterministicDeps);
  assert.equal(phoneReport.approvalState, 'ACTION REQUIRED');
  assert.ok(phoneReport.criticalErrors.some((i) => i.id === 'personal-missing-phone'));
});

test('TEST 10: LeetCode, Optional Additional Info Fields, Custom Sections & DOCX Heading Omission', async () => {
  const resume = makeBaseValidResume();
  resume.personalInfo.leetcode = 'https://leetcode.com/u/rahulsharma_dev';
  resume.personalInfo.additionalFields = [
    { id: 'af-1', type: 'hackerrank', label: 'HackerRank', isUrl: true, value: 'https://www.hackerrank.com/rahulsharma_dev', hidden: false, sortOrder: 0 },
    { id: 'af-2', type: 'codechef', label: 'CodeChef', isUrl: true, value: 'https://bad-domain.com/u/test', hidden: true, sortOrder: 1 }, // hidden => omitted cleanly
    { id: 'af-3', type: 'custom', label: 'GATE Score', isUrl: false, value: 'AIR 240 (2025)', hidden: false, sortOrder: 2 },
  ];
  resume.publications = [
    { title: 'Scalable Query Diagnostics', publisher: 'IEEE Access', date: '2025', link: '', description: 'Published benchmarking study.' },
  ];
  resume.hobbies = []; // empty optional section must never render heading in DOCX
  resume.customSections = [
    {
      id: 'custom-1',
      title: 'Open Source Contributions',
      hidden: false,
      entries: [{ heading: 'Express Validator PR', subheading: 'Contributor', dateRange: '2025', description: 'Improved URL schema helpers.' }],
    },
  ];

  const leetOk = await validateLeetCodeUrl('https://leetcode.com/u/rahulsharma_dev', {
    checkLeetCode: async (url) => ({ provided: true, validFormat: true, status: STATUS.PASSED, ownershipNote: `Valid ${url}` }),
  });
  assert.equal(leetOk.status, STATUS.PASSED);

  const report = await validateAndScoreResume(resume, null, {
    ...deterministicDeps,
    checkLeetCode: async (url) => ({ provided: true, validFormat: true, status: STATUS.PASSED, ownershipNote: `Valid ${url}` }),
  });
  const personal = report.categories.find((c) => c.key === 'personal');
  assert.equal(personal.status, STATUS.PASSED);
  assert.equal(personal.score, 10);

  // Check DOCX includes visible Additional Fields + Publications + Custom Section, and excludes hidden CodeChef & empty Hobbies
  const buf = await generateResumeDocxBuffer(resume);
  const { value: docText } = await (await import('mammoth')).default.extractRawText({ buffer: buf });
  assert.match(docText, /HackerRank/);
  assert.match(docText, /GATE Score/);
  assert.match(docText, /Scalable Query Diagnostics/);
  assert.match(docText, /Open Source Contributions/i);
  assert.doesNotMatch(docText, /CodeChef/);
  assert.doesNotMatch(docText, /HOBBIES & INTERESTS/i);
});

test('TEST 11: Compact Education (no location/board penalty, per-entry showScore toggle, single-line DOCX format)', async () => {
  const resume = makeBaseValidResume();
  resume.education = [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'XYZ University',
      startDate: '2024',
      endDate: '2028',
      showScore: false,
      cgpa: '8.9 / 10', // toggled off => must NOT render in DOCX or affect score!
    },
    {
      degree: 'Class XII (Senior Secondary / Intermediate)',
      institution: 'ABC Senior Secondary School',
      startDate: '2022',
      endDate: '2023',
      showScore: true,
      gradingScale: 'percentage',
      cgpa: '94.2%',
    },
    {
      degree: 'Class X (Secondary)',
      institution: 'ABC Public School',
      startDate: '2020',
      endDate: '2021',
      showScore: false,
      cgpa: '',
    },
  ];

  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  const eduCat = report.categories.find((c) => c.key === 'education');
  assert.equal(eduCat.status, STATUS.PASSED);
  assert.equal(eduCat.score, 15, 'Missing location/board/CGPA must score 15/15 without penalty');

  const buf = await generateResumeDocxBuffer(resume);
  const { value: docText } = await (await import('mammoth')).default.extractRawText({ buffer: buf });
  assert.match(docText, /B\.Tech in Computer Science & Engineering, XYZ University\s+2024–2028/);
  assert.match(docText, /Class XII \(Senior Secondary \/ Intermediate\), ABC Senior Secondary School • 94\.2%\s+2022–2023/);
  assert.match(docText, /Class X \(Secondary\), ABC Public School\s+2020–2021/);
  assert.doesNotMatch(docText, /8\.9 \/ 10/, 'Disabled showScore toggle must hide CGPA even if value exists');
  assert.doesNotMatch(docText, /Score:/, 'Never emit forced Score: label');
});

test('TEST 12: Separate ATS scoring for Student, Fresher & Experienced; optional hidden/empty Experience omission & exact section order', async () => {
  // 1. Fresher with completed degree & projects (no experience) => Fresher Profile, 100/100 READY, no Experience in DOCX
  const fresher = makeBaseValidResume();
  fresher.education[0].endDate = '2022'; // completed degree -> fresher
  fresher.experience = [
    { jobTitle: '', company: '', employmentType: 'Full-time', currentlyWorking: false, hidden: false }, // blank slot must be ignored!
  ];
  const fresherReport = await validateAndScoreResume(fresher, null, deterministicDeps);
  assert.equal(fresherReport.atsProfile.profileType, 'fresher');
  assert.equal(fresherReport.atsProfile.profileLabel, 'Fresher Profile');
  assert.equal(fresherReport.overallScore, 100);
  const fresherDocx = await (await import('mammoth')).default.extractRawText({
    buffer: await generateResumeDocxBuffer(fresher),
  });
  assert.doesNotMatch(fresherDocx.value, /WORK EXPERIENCE|No Experience/i);

  // 2. Student with ongoing degree & academic projects only => Student Profile, zero penalty
  const student = makeBaseValidResume();
  student.education[0].endDate = 'Present';
  student.experience = [];
  const studentReport = await validateAndScoreResume(student, null, deterministicDeps);
  assert.equal(studentReport.atsProfile.profileType, 'student');
  assert.equal(studentReport.overallScore, 100);
  const jdStudentMatch = evaluateJobDescriptionMatch(
    student,
    'Hiring Junior Software Developer skilled in React, Node.js, MySQL, and JavaScript.'
  );
  assert.equal(jdStudentMatch.evaluated, true);
  assert.ok(jdStudentMatch.matchScore >= 80, `Student with matching projects/skills must score high on JD match, got ${jdStudentMatch.matchScore}`);

  // 3. Student with internship experience => evaluates Internships positively
  const internStudent = structuredClone(student);
  internStudent.internships = [
    {
      company: 'CloudScale',
      role: 'Software Engineering Intern',
      startDate: 'May 2025',
      endDate: 'Jul 2025',
      description: 'Developed Express REST endpoints and optimized SQL indexes.',
    },
  ];
  const internReport = await validateAndScoreResume(internStudent, null, deterministicDeps);
  const internCat = internReport.categories.find((c) => c.key === 'internships');
  assert.equal(internCat.status, STATUS.PASSED);
  assert.equal(internCat.score, 10);

  // 4. Experienced Professional with multiple jobs (1 active + currentlyWorking, 1 hidden) & exact DOCX order
  const experienced = makeBaseValidResume();
  experienced.experience = [
    {
      jobTitle: 'Backend Engineer',
      company: 'ScaleGrid',
      employmentType: 'Full-time',
      location: 'Bengaluru, India',
      startDate: 'Jan 2024',
      currentlyWorking: true,
      endDate: '',
      responsibilities: 'Architected event-driven billing microservices using Node.js and MySQL.',
      achievements: 'Reduced webhook latency by 45% under 5k RPS load.',
      technologiesUsed: 'Node.js, MySQL, Redis, Docker',
      hidden: false,
    },
    {
      jobTitle: 'Hidden Internship Role',
      company: 'SecretCorp',
      startDate: '2023',
      endDate: '2023',
      responsibilities: 'Internal testing work.',
      hidden: true,
    },
  ];
  const expReport = await validateAndScoreResume(experienced, null, deterministicDeps);
  assert.equal(expReport.atsProfile.profileType, 'experienced');
  assert.equal(expReport.atsProfile.profileLabel, 'Experienced Professional');
  assert.equal(expReport.overallScore, 100);

  const expDocx = await (await import('mammoth')).default.extractRawText({
    buffer: await generateResumeDocxBuffer(experienced),
  });
  const docStr = expDocx.value;
  assert.match(docStr, /Backend Engineer — ScaleGrid • Full-time • Bengaluru, India\s+Jan 2024 – Present/);
  assert.match(docStr, /Technologies: Node\.js, MySQL, Redis, Docker/);
  assert.doesNotMatch(docStr, /SecretCorp|Hidden Internship Role/);
  // Exact order check: Education -> Work Experience -> Projects -> Technical Skills -> Achievements -> Certifications
  const iEdu = docStr.indexOf('EDUCATION');
  const iExp = docStr.indexOf('WORK EXPERIENCE');
  const iProj = docStr.indexOf('PROJECTS');
  const iSkills = docStr.indexOf('TECHNICAL SKILLS');
  const iAch = docStr.indexOf('ACHIEVEMENTS');
  const iCert = docStr.indexOf('CERTIFICATIONS');
  assert.ok(
    iEdu < iExp && iExp < iProj && iProj < iSkills && iSkills < iAch && iAch < iCert,
    `Expected Education -> Experience -> Projects -> Skills -> Achievements -> Certifications order, got indices: ${[iEdu, iExp, iProj, iSkills, iAch, iCert]}`
  );
});

test('TEST 13: Indian standards - +91 default 10-digit phone, Indian degrees & INR fresher JD matching', async () => {
  const resume = makeBaseValidResume();
  resume.personalInfo.phone = '9876543210'; // no +91 prefix — must validate under IN default
  resume.education = [
    { degree: 'B.Tech', institution: 'XYZ University', startDate: '2021', endDate: '2025', showScore: true, gradingScale: '10.0', cgpa: '8.7 CGPA' },
    { degree: 'Class XII (Senior Secondary / Intermediate)', institution: 'ABC Senior Secondary School', startDate: '2020', endDate: '2021', showScore: true, gradingScale: 'percentage', cgpa: '91.4%' },
    { degree: 'Class X (Secondary)', institution: 'ABC Public School', startDate: '2018', endDate: '2019', showScore: false, cgpa: '' },
  ];
  const report = await validateAndScoreResume(resume, null, deterministicDeps);
  assert.equal(report.categories.find((c) => c.key === 'personal').status, STATUS.PASSED);
  assert.equal(report.categories.find((c) => c.key === 'education').status, STATUS.PASSED);
  assert.equal(report.approvalState, 'READY');

  const jd = evaluateJobDescriptionMatch(
    resume,
    'Hiring Indian Fresher Software Developer (CTC ₹6 LPA). Must know React, Node.js, JavaScript, and MySQL. B.Tech or MCA freshers welcome.'
  );
  assert.equal(jd.evaluated, true);
  assert.ok(jd.matchScore >= 80, `Expected high JD match for Indian fresher with matching skills, got ${jd.matchScore}`);
});

test('TEST 14: Currently pursuing education, measurableImpact, credentialId, custom skill categories & grammar audit', async () => {
  const resume = makeBaseValidResume();
  resume.education = [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'XYZ University',
      startDate: '2024',
      endDate: '',
      currentlyPursuing: true,
      showScore: true,
      gradingScale: '10.0',
      cgpa: '9.1',
    },
  ];
  resume.projects[0].measurableImpact = 'Reduced query execution latency by 45% across 1,500+ active accounts.';
  resume.skills.customCategories = [
    { id: 'cat-1', label: 'Testing & QA', items: ['Playwright', 'Node Test Runner'] },
  ];
  resume.certifications = [
    {
      certificationName: 'AWS Certified Developer',
      issuingOrganization: 'Amazon Web Services',
      issueDate: 'Aug 2024',
      credentialId: 'AWS-DEV-9981',
      credentialLink: 'https://aws.amazon.com/certification',
    },
  ];

  const cleanReport = await validateAndScoreResume(resume, null, deterministicDeps);
  assert.equal(cleanReport.atsProfile.profileType, 'student');
  assert.equal(cleanReport.categories.find((c) => c.key === 'education').status, STATUS.PASSED);
  assert.equal(cleanReport.categories.find((c) => c.key === 'skills').status, STATUS.PASSED);

  // DOCX includes custom skill category, measurableImpact, credentialId & Present
  const docxBuf = await generateResumeDocxBuffer(resume);
  const { value: docText } = await (await import('mammoth')).default.extractRawText({ buffer: docxBuf });
  assert.match(docText, /Testing & QA: Playwright, Node Test Runner/);
  assert.match(docText, /Reduced query execution latency by 45%/);
  assert.match(docText, /AWS-DEV-9981/);
  assert.match(docText, /2024–Present/);

  // Grammar typo / lowercase i lowers ATS Formatting & Readability deterministically and raises issue
  const typoResume = structuredClone(resume);
  typoResume.summary.professionalSummary = 'teh experiance i gained from projects';
  const typoReport = await validateAndScoreResume(typoResume, null, deterministicDeps);
  assert.ok(typoReport.issues.some((i) => i.id === 'ats-grammar-readability'));
  const atsCat = typoReport.categories.find((c) => c.key === 'atsFormatting');
  assert.equal(atsCat.status, STATUS.NEEDS_IMPROVEMENT);
  assert.ok(atsCat.score < 20);
});
