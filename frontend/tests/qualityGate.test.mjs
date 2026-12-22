import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateResumeQuality, QUALITY_STATUS } from '../src/utils/resumeQualityGate.js';
import { RESUME_TEMPLATES } from '../src/constants/templates.js';
import { createEmptyResume } from '../src/constants/defaultResume.js';
import { formatAcademicScore, formatMonthYearConsistent, normalizeResumeData } from '../src/utils/resumeHelpers.js';

const fullSample = structuredClone(RESUME_TEMPLATES[2].sampleData);

test('Scenario 1: Completely filled resume passes READY with high score', () => {
  const data = structuredClone(fullSample);
  data.personalInfo.locationVerified = true;
  const report = evaluateResumeQuality(data);
  assert.equal(report.approvalState, 'READY');
  assert.ok(report.overallScore >= 90, `Expected >= 90, got ${report.overallScore}`);
  assert.equal(report.criticalErrors.length, 0);
});

test('Scenario 2: Resume with missing education flags Education NEEDS IMPROVEMENT', () => {
  const data = structuredClone(fullSample);
  data.education = [];
  const report = evaluateResumeQuality(data);
  const eduCat = report.categories.find((c) => c.key === 'education');
  assert.equal(eduCat.status, QUALITY_STATUS.NEEDS_IMPROVEMENT);
  assert.equal(eduCat.score, 0);
  assert.ok(report.issues.some((i) => i.id === 'education-missing'));
});

test('Scenario 3: Invalid email abc@ produces CRITICAL ERROR and ACTION REQUIRED', () => {
  const data = structuredClone(fullSample);
  data.personalInfo.email = 'abc@';
  const report = evaluateResumeQuality(data);
  assert.equal(report.approvalState, 'ACTION REQUIRED');
  const pCat = report.categories.find((c) => c.key === 'personal');
  assert.equal(pCat.status, QUALITY_STATUS.CRITICAL_ERROR);
  assert.ok(report.criticalErrors.some((i) => i.id === 'personal-invalid-email'));
});

test('Scenario 4: Random location & GitHub strings award 0 points for those checks (never 9/10)', () => {
  const data = structuredClone(fullSample);
  data.personalInfo.linkedin = '';
  data.personalInfo.location = 'Bjyfrdfjgv';
  data.personalInfo.github = 'khgutytfy';
  data.personalInfo.portfolio = 'khgtudtytf';
  const report = evaluateResumeQuality(data);
  const pCat = report.categories.find((c) => c.key === 'personal');
  assert.equal(pCat.status, QUALITY_STATUS.NEEDS_IMPROVEMENT);
  assert.ok(pCat.score <= 5, `Expected <= 5, got ${pCat.score}`);
});

test('Scenario 5: Empty project descriptions are flagged with Fix with AI capability', () => {
  const data = structuredClone(fullSample);
  data.projects[0].projectDescription = '';
  const report = evaluateResumeQuality(data);
  const projIssue = report.issues.find((i) => i.id === 'projects-weak-desc-0');
  assert.ok(projIssue);
  assert.equal(projIssue.canFixWithAi, true);
});

test('Scenario 6: Duplicate skills across categories are detected cleanly', () => {
  const data = structuredClone(fullSample);
  data.skills.frameworks.push('typescript');
  const report = evaluateResumeQuality(data);
  const dupIssue = report.issues.find((i) => i.id === 'skills-duplicates');
  assert.ok(dupIssue);
  assert.equal(dupIssue.canFixWithAi, true);
});

test('Scenario 7: Contradictory education dates are caught accurately', () => {
  const data = structuredClone(fullSample);
  data.education[0].startDate = '2024';
  data.education[0].endDate = '2020';
  const report = evaluateResumeQuality(data);
  assert.ok(report.issues.some((i) => i.id === 'education-contradictory-dates-0'));
});

test('Scenario 8: Resume with no work experience marks Experience NOT APPLICABLE without penalty', () => {
  const fresher = structuredClone(RESUME_TEMPLATES[3].sampleData);
  fresher.personalInfo.locationVerified = true;
  const report = evaluateResumeQuality(fresher);
  const expCat = report.categories.find((c) => c.key === 'experience');
  assert.equal(expCat.status, QUALITY_STATUS.NOT_APPLICABLE);
  assert.equal(expCat.applicable, false);
  assert.ok(report.overallScore >= 85, `Fresher should not be penalized; got ${report.overallScore}`);
});

test('Scenario 9: Resume with optional sections omitted or hidden produces zero false warnings', () => {
  const data = structuredClone(fullSample);
  data.personalInfo.locationVerified = true;
  data.certifications = [];
  data.achievements = [];
  data.internships = [];
  data.languages = [];
  data.volunteer = [];
  data.settings.hiddenSections = ['certifications', 'achievements', 'internships', 'languages', 'volunteer'];
  const report = evaluateResumeQuality(data);
  const credCat = report.categories.find((c) => c.key === 'credentials');
  assert.equal(credCat.status, QUALITY_STATUS.NOT_APPLICABLE);
  assert.equal(report.approvalState, 'READY');
});

test('Scenario 10: Mandatory Core only gives 10/10 Personal Info; missing mandatory Phone triggers CRITICAL ERROR; LeetCode & Additional Fields validate accurately', () => {
  const data = structuredClone(fullSample);
  data.personalInfo = {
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
  data.certifications = [];
  data.achievements = [];
  const report = evaluateResumeQuality(data);
  const pCat = report.categories.find((c) => c.key === 'personal');
  assert.equal(pCat.status, QUALITY_STATUS.PASSED);
  assert.equal(pCat.score, 10);
  assert.equal(report.approvalState, 'READY');

  // Missing mandatory phone -> CRITICAL ERROR
  const noPhone = structuredClone(data);
  noPhone.personalInfo.phone = '';
  const noPhoneReport = evaluateResumeQuality(noPhone);
  assert.equal(noPhoneReport.approvalState, 'ACTION REQUIRED');
  assert.ok(noPhoneReport.criticalErrors.some((i) => i.id === 'personal-missing-phone'));

  // Wrong-domain additional field caught; hidden additional field skipped
  const withAdditional = structuredClone(data);
  withAdditional.personalInfo.leetcode = 'https://leetcode.com/u/rahulsharma_dev';
  withAdditional.personalInfo.additionalFields = [
    { id: '1', type: 'hackerrank', label: 'HackerRank', isUrl: true, value: 'https://wrongsite.com/user', hidden: false },
    { id: '2', type: 'codechef', label: 'CodeChef', isUrl: true, value: 'https://wrongsite.com/hidden', hidden: true },
  ];
  const afReport = evaluateResumeQuality(withAdditional);
  assert.ok(afReport.issues.some((i) => i.id === 'personal-invalid-additional-1'));
  assert.ok(!afReport.issues.some((i) => i.id === 'personal-invalid-additional-2'));
});

test('Scenario 11: Compact Education without location/board/CGPA scores full 15/15 and respects showScore toggle', () => {
  const data = structuredClone(fullSample);
  data.personalInfo.locationVerified = true;
  data.education = [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'XYZ University',
      startDate: '2024',
      endDate: '2028',
      showScore: false,
      cgpa: '9.9 / 4.0', // invalid if enabled, ignored cleanly when showScore is toggled off
    },
    {
      degree: 'Class XII (Senior Secondary / Intermediate)',
      institution: 'ABC Senior Secondary School',
      startDate: '2022',
      endDate: '2023',
      showScore: true,
      gradingScale: 'percentage',
      cgpa: '',
    },
  ];
  const report = evaluateResumeQuality(data);
  const eduCat = report.categories.find((c) => c.key === 'education');
  assert.equal(eduCat.status, QUALITY_STATUS.PASSED);
  assert.equal(eduCat.score, 15);
});

test('Scenario 12: Separate Student, Fresher & Experienced ATS profiles; hidden/empty Experience ignored cleanly', () => {
  // Student with ongoing education and academic projects only
  const student = structuredClone(fullSample);
  student.personalInfo.locationVerified = true;
  student.education[0].endDate = 'Present';
  student.experience = [{ jobTitle: '', company: '', employmentType: 'Full-time', hidden: false }];
  const sRep = evaluateResumeQuality(student);
  assert.equal(sRep.atsProfile.profileType, 'student');
  assert.equal(sRep.approvalState, 'READY');
  assert.equal(sRep.categories.find((c) => c.key === 'experience').status, QUALITY_STATUS.NOT_APPLICABLE);

  // Fresher with completed degree & all experience entries hidden
  const fresher = structuredClone(student);
  fresher.education[0].endDate = '2022';
  fresher.experience = [{ jobTitle: 'Intern', company: 'HiddenCo', responsibilities: 'Hidden', hidden: true }];
  const fRep = evaluateResumeQuality(fresher);
  assert.equal(fRep.atsProfile.profileType, 'fresher');
  assert.equal(fRep.categories.find((c) => c.key === 'experience').applicable, false);

  // Experienced Professional with active role
  const exp = structuredClone(fresher);
  exp.experience = [
    {
      jobTitle: 'Backend Developer',
      company: 'CloudCo',
      startDate: '2023',
      currentlyWorking: true,
      responsibilities: 'Built Express APIs and MySQL schemas.',
      hidden: false,
    },
  ];
  const eRep = evaluateResumeQuality(exp);
  assert.equal(eRep.atsProfile.profileType, 'experienced');
  assert.equal(eRep.categories.find((c) => c.key === 'experience').status, QUALITY_STATUS.PASSED);
});

test('Scenario 13: Blank initial resume, +91 default Indian phone validation & 8 Indian ATS templates', () => {
  const blank = createEmptyResume('indian-fresher');
  assert.equal(blank.personalInfo.fullName, '');
  assert.equal(blank.personalInfo.email, '');
  assert.equal(blank.personalInfo.phone, '');
  assert.equal(blank.education.length, 0);
  assert.equal(blank.experience.length, 0);
  assert.equal(blank.projects.length, 0);

  // 10-digit Indian phone without +91 prefix passes under IN default
  const inPhoneData = structuredClone(fullSample);
  inPhoneData.personalInfo.locationVerified = true;
  inPhoneData.personalInfo.phone = '9876543210';
  const inPhoneRep = evaluateResumeQuality(inPhoneData);
  assert.ok(!inPhoneRep.issues.some((i) => i.id === 'personal-invalid-phone'));
  assert.equal(inPhoneRep.approvalState, 'READY');

  // Invalid short digits still fail
  const badPhoneData = structuredClone(inPhoneData);
  badPhoneData.personalInfo.phone = '12345';
  const badPhoneRep = evaluateResumeQuality(badPhoneData);
  assert.ok(badPhoneRep.criticalErrors.some((i) => i.id === 'personal-invalid-phone'));

  // All 8 Indian role templates exist with single-column layout and fictional sample info
  const indianSlugs = [
    'indian-fresher',
    'indian-software-developer',
    'java-developer',
    'python-developer',
    'full-stack-developer',
    'data-analyst',
    'aiml-engineer',
    'internship-applicant',
  ];
  for (const slug of indianSlugs) {
    const tpl = RESUME_TEMPLATES.find((t) => t.slug === slug);
    assert.ok(tpl, `Missing Indian template ${slug}`);
    assert.match(tpl.layout, /Single-(Column|Page)/i, `Indian template ${slug} must use Single-Column ATS layout`);
    assert.doesNotMatch(tpl.layout, /Two-Column/i, `Indian template ${slug} must not be Two-Column`);
    assert.doesNotMatch(JSON.stringify(tpl.sampleData), /deepu14112005|GLA University|Anupam School|Gyan Ganga/i);
  }
});

test('Scenario 14: Pure ATS Standard template, custom skill categories, pursuing status, date/score formatters & grammar audit', () => {
  const atsStd = RESUME_TEMPLATES.find((t) => t.slug === 'ats-standard');
  assert.ok(atsStd, 'Dedicated Pure ATS Standard template must exist');
  assert.equal(atsStd.defaultDesign.headerStyle, 'plain');
  assert.equal(atsStd.defaultDesign.skillsStyle, 'inline');

  assert.equal(formatMonthYearConsistent('2024-08'), 'Aug 2024');
  assert.equal(formatMonthYearConsistent('08/2024'), 'Aug 2024');
  assert.equal(formatMonthYearConsistent('october 2024'), 'Oct 2024');
  assert.equal(formatAcademicScore('8.9', '10.0'), '8.9 / 10');
  assert.equal(formatAcademicScore('93.4', 'percentage'), '93.4%');

  const norm = normalizeResumeData({
    title: 'Student Resume',
    skills: {
      programmingLanguages: ['Java'],
      customCategories: [{ id: 'c1', label: 'Embedded', items: ['Arduino', 'MQTT'] }],
    },
    education: [{ degree: 'B.Tech', institution: 'XYZ University', startDate: '2024', currentlyPursuing: true }],
    projects: [{ projectName: 'Telemetry', measurableImpact: 'Cut packet loss by 35%' }],
    certifications: [{ certificationName: 'AWS CCP', issueDate: '2024-08', credentialId: 'AWS-123' }],
  });
  assert.equal(norm.education[0].endDate, 'Present');
  assert.equal(norm.skills.customCategories[0].label, 'Embedded');
  assert.equal(norm.projects[0].measurableImpact, 'Cut packet loss by 35%');
  assert.equal(norm.certifications[0].issueDate, 'Aug 2024');
  assert.equal(norm.certifications[0].credentialId, 'AWS-123');

  const grammarData = structuredClone(fullSample);
  grammarData.personalInfo.locationVerified = true;
  grammarData.projects[0].projectDescription = 'i built teh system using React.';
  const gRep = evaluateResumeQuality(grammarData);
  assert.ok(gRep.issues.some((i) => i.id === 'ats-grammar-readability'));
});
