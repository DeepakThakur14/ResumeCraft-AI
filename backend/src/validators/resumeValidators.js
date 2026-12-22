import { z } from 'zod';

const str = (max = 500) => z.string().max(max).optional().default('');

export const resumePayloadSchema = z.object({
  title: z.string().trim().min(1, 'Resume title is required').max(180),
  templateSlug: z.string().trim().min(1).max(64).default('modern-professional'),
  personalInfo: z
    .object({
      fullName: str(160),
      professionalTitle: str(180),
      email: str(190),
      phone: str(40),
      location: str(160),
      locationVerified: z.boolean().optional().default(false),
      locationMetadata: z.any().optional(),
      linkedin: str(255),
      github: str(255),
      leetcode: str(255),
      portfolio: str(255),
      profilePhoto: z.string().max(2000000).optional().default(''),
      additionalFields: z
        .array(
          z.object({
            id: str(80),
            type: str(60),
            label: str(120),
            value: str(500),
            isUrl: z.boolean().optional().default(false),
            hidden: z.boolean().optional().default(false),
          })
        )
        .default([]),
    })
    .default({}),
  summary: z
    .object({
      careerObjective: str(3000),
      professionalSummary: str(4000),
    })
    .default({}),
  education: z
    .array(
      z.object({
        degree: str(200),
        institution: str(200),
        startDate: str(40),
        endDate: str(40),
        currentlyPursuing: z.boolean().optional().default(false),
        showScore: z.boolean().optional(),
        gradingScale: str(20).default('10.0'),
        cgpa: str(60),
      })
    )
    .default([]),
  skills: z
    .object({
      programmingLanguages: z.array(z.string().max(120)).default([]),
      frontend: z.array(z.string().max(120)).default([]),
      backend: z.array(z.string().max(120)).default([]),
      databases: z.array(z.string().max(120)).default([]),
      frameworks: z.array(z.string().max(120)).default([]),
      cloud: z.array(z.string().max(120)).default([]),
      dataScience: z.array(z.string().max(120)).default([]),
      aiml: z.array(z.string().max(120)).default([]),
      tools: z.array(z.string().max(120)).default([]),
      developerTools: z.array(z.string().max(120)).default([]),
      coreSubjects: z.array(z.string().max(120)).default([]),
      softSkills: z.array(z.string().max(120)).default([]),
      customCategories: z
        .array(
          z.object({
            id: str(80),
            label: str(80),
            items: z.array(z.string().max(120)).default([]),
          })
        )
        .default([]),
    })
    .default({}),
  experience: z
    .array(
      z.object({
        company: str(180),
        jobTitle: str(180),
        employmentType: str(60),
        location: str(160),
        startDate: str(40),
        endDate: str(40),
        currentlyWorking: z.boolean().optional().default(false),
        responsibilities: str(6000),
        achievements: str(6000),
        technologiesUsed: str(255),
        hidden: z.boolean().optional().default(false),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        projectName: str(180),
        projectRole: str(140),
        technologiesUsed: str(255),
        projectDescription: str(5000),
        measurableImpact: str(1000),
        githubLink: str(255),
        liveDemoLink: str(255),
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        certificationName: str(200),
        issuingOrganization: str(180),
        issueDate: str(40),
        credentialId: str(120),
        credentialLink: str(255),
      })
    )
    .default([]),
  achievements: z
    .array(
      z.object({
        title: str(200),
        organization: str(180),
        date: str(40),
        description: str(2000),
      })
    )
    .default([]),
  internships: z
    .array(
      z.object({
        company: str(180),
        role: str(180),
        location: str(160),
        startDate: str(40),
        endDate: str(40),
        description: str(4000),
      })
    )
    .default([]),
  languages: z
    .array(
      z.object({
        language: str(80),
        proficiency: str(60),
      })
    )
    .default([]),
  volunteer: z
    .array(
      z.object({
        organization: str(180),
        role: str(180),
        location: str(160),
        startDate: str(40),
        endDate: str(40),
        description: str(3000),
      })
    )
    .default([]),
  publications: z.array(z.record(z.any())).default([]),
  coursework: z.array(z.record(z.any())).default([]),
  leadership: z.array(z.record(z.any())).default([]),
  awards: z.array(z.record(z.any())).default([]),
  research: z.array(z.record(z.any())).default([]),
  hobbies: z.array(z.record(z.any())).default([]),
  memberships: z.array(z.record(z.any())).default([]),
  references: z.array(z.record(z.any())).default([]),
  customSections: z
    .array(
      z.object({
        id: str(80),
        title: str(180),
        entries: z.array(z.record(z.any())).default([]),
      })
    )
    .default([]),
  settings: z
    .object({
      fontFamily: z.string().max(120).default("'Inter', sans-serif"),
      fontSize: z.coerce.number().min(8).max(14).default(10.5),
      primaryColor: z.string().max(20).default('#2563eb'),
      headingColor: z.string().max(20).default('#0f172a'),
      textColor: z.string().max(20).default('#334155'),
      sectionSpacing: z.coerce.number().min(6).max(30).default(14),
      lineSpacing: z.coerce.number().min(1.1).max(2.0).default(1.45),
      pageMargin: z.coerce.number().min(8).max(26).default(14),
      headerStyle: z.enum(['auto', 'icons', 'plain']).default('auto'),
      skillsStyle: z.enum(['auto', 'pills', 'grid', 'inline']).default('auto'),
      sectionOrder: z.array(z.string().max(80)).default([]),
      hiddenSections: z.array(z.string().max(80)).default([]),
      activeOptionalSections: z.array(z.string().max(80)).default([]),
    })
    .default({}),
});
