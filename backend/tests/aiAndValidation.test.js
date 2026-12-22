import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSummary,
  improveProject,
  fixGrammar,
  rewriteProfessional,
  analyzeAts,
} from '../src/services/aiService.js';
import { resumePayloadSchema } from '../src/validators/resumeValidators.js';
import { registerSchema } from '../src/validators/authValidators.js';

const sampleResume = {
  title: 'Rahul Sharma Resume',
  templateSlug: 'software-developer',
  personalInfo: {
    fullName: 'Rahul Sharma',
    professionalTitle: 'Full Stack Software Engineer',
    email: 'rahul.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Jaipur, Rajasthan, India',
    linkedin: 'https://linkedin.com/in/rahul-sharma-dev',
    github: 'https://github.com/rahulsharma-dev',
  },
  summary: {
    professionalSummary:
      'Full Stack Software Engineer building scalable React, Node.js, and MySQL applications.',
  },
  education: [
    {
      degree: 'B.Tech in Computer Science',
      institution: 'IIIT Allahabad',
      startDate: '2018',
      endDate: '2022',
      cgpa: '8.8 / 10',
    },
  ],
  skills: {
    programmingLanguages: ['JavaScript', 'Python', 'SQL'],
    frameworks: ['React', 'Node.js', 'Express.js'],
    databases: ['MySQL', 'Redis'],
    developerTools: ['Git', 'Docker'],
    coreSubjects: ['System Design', 'REST API'],
    softSkills: ['Collaboration'],
  },
  experience: [
    {
      company: 'NexaCloud',
      jobTitle: 'Software Engineer',
      employmentType: 'Full-time',
      startDate: '2022',
      endDate: 'Present',
      responsibilities: 'Built REST APIs in Express.js and optimized MySQL queries by 40%.',
      achievements: 'Reduced p95 latency by 40% across 1M daily requests.',
    },
  ],
  projects: [
    {
      projectName: 'ResumeCraft AI',
      projectRole: 'Creator',
      technologiesUsed: 'React, Node.js, Express, MySQL',
      projectDescription: 'i worked on a smart resume builder with live preview and pdf export.',
    },
  ],
};

test('AI Summary Generator creates honest summary without inventing unstated facts', async () => {
  const res = await generateSummary(sampleResume);
  assert.ok(res.summary.length > 30);
  assert.match(res.summary, /Full Stack Software Engineer/i);
  assert.doesNotMatch(res.summary, /Kubernetes|Stanford|Harvard/i);
});

test('AI Grammar Correction fixes lowercase i and common spelling typos', async () => {
  const res = await fixGrammar('i worked on teh backend recieve module');
  assert.match(res.improvedText, /^I worked on the backend receive module\.$/);
});

test('AI Professional Rewrite strengthens weak verbs', async () => {
  const res = await rewriteProfessional('i worked on payment microservices');
  assert.match(res.improvedText, /^Engineered and delivered/i);
});

test('AI Project Description Improver formats project bullets cleanly', async () => {
  const res = await improveProject(sampleResume.projects[0], 'Software Engineer');
  assert.ok(res.improvedDescription.length > 20);
});

test('ATS Analysis separates Resume Quality Score from Job Description Match Score', async () => {
  const withJd = await analyzeAts(
    sampleResume,
    'Full Stack Software Engineer',
    'Seeking React, Node.js, MySQL, TypeScript, Docker, and CI/CD experience.'
  );
  assert.ok(withJd.qualityReport.overallScore >= 50 && withJd.qualityReport.overallScore <= 100);
  assert.equal(withJd.jobMatch.evaluated, true);
  assert.ok(withJd.jobMatch.matchScore >= 0 && withJd.jobMatch.matchScore <= 100);
  assert.ok(withJd.jobMatch.missingRequirements.some((r) => /typescript/i.test(r)));

  const withoutJd = await analyzeAts(sampleResume, 'Full Stack Software Engineer', '');
  assert.equal(withoutJd.jobMatch.evaluated, false);
  assert.equal(withoutJd.jobMatch.status, 'NOT EVALUATED');
});

test('Zod resumePayloadSchema accepts valid full resume and rejects empty title', () => {
  const ok = resumePayloadSchema.safeParse(sampleResume);
  assert.equal(ok.success, true);

  const bad = resumePayloadSchema.safeParse({ ...sampleResume, title: '' });
  assert.equal(bad.success, false);
});

test('Zod registerSchema enforces password strength', () => {
  const weak = registerSchema.safeParse({
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'short',
  });
  assert.equal(weak.success, false);

  const strong = registerSchema.safeParse({
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'Password123',
  });
  assert.equal(strong.success, true);
});
