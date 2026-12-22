import { pool } from '../config/db.js';

const SKILL_CATEGORIES = [
  'programmingLanguages',
  'frontend',
  'backend',
  'databases',
  'frameworks',
  'cloud',
  'dataScience',
  'aiml',
  'tools',
  'developerTools',
  'coreSubjects',
  'softSkills',
];

const DEFAULT_SECTION_ORDER = [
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
];

function parseJsonSafe(value, fallback) {
  if (!value) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

const EXTENSIBLE_OPTIONAL_KEYS = [
  'publications',
  'coursework',
  'leadership',
  'awards',
  'research',
  'hobbies',
  'memberships',
  'references',
];

async function insertChildRecords(conn, resumeId, data) {
  const p = data.personalInfo || {};
  const sum = data.summary || {};

  await conn.query(
    `INSERT INTO resume_personal_info
      (resume_id, full_name, professional_title, email, phone, location, linkedin, github, leetcode, portfolio, profile_photo, career_objective, professional_summary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      resumeId,
      p.fullName || '',
      p.professionalTitle || '',
      p.email || '',
      p.phone || '',
      p.location || '',
      p.linkedin || '',
      p.github || '',
      p.leetcode || '',
      p.portfolio || '',
      p.profilePhoto || '',
      sum.careerObjective || '',
      sum.professionalSummary || '',
    ]
  );

  const additionalFields = Array.isArray(p.additionalFields) ? p.additionalFields : [];
  for (let i = 0; i < additionalFields.length; i += 1) {
    const f = additionalFields[i];
    await conn.query(
      `INSERT INTO resume_additional_info (resume_id, sort_order, field_id, field_type, field_label, field_value, is_url, is_hidden)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resumeId,
        i,
        f.id || `add-${i}`,
        f.type || 'custom',
        f.label || '',
        f.value || '',
        f.isUrl ? 1 : 0,
        f.hidden ? 1 : 0,
      ]
    );
  }

  for (let i = 0; i < (data.education || []).length; i += 1) {
    const e = data.education[i];
    const showScore = e.showScore !== undefined ? Boolean(e.showScore) : Boolean(e.cgpa?.trim());
    const currentlyPursuing = Boolean(
      e.currentlyPursuing || /^(present|current|ongoing|pursuing)$/i.test(String(e.endDate || '').trim())
    );
    await conn.query(
      `INSERT INTO resume_education (resume_id, sort_order, degree, institution, start_date, end_date, currently_pursuing, show_score, grading_scale, cgpa)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resumeId,
        i,
        e.degree || '',
        e.institution || '',
        e.startDate || '',
        currentlyPursuing && !String(e.endDate || '').trim() ? 'Present' : e.endDate || '',
        currentlyPursuing ? 1 : 0,
        showScore ? 1 : 0,
        e.gradingScale || '10.0',
        e.cgpa || '',
      ]
    );
  }

  for (let i = 0; i < (data.experience || []).length; i += 1) {
    const exp = data.experience[i];
    await conn.query(
      `INSERT INTO resume_experience
        (resume_id, sort_order, company, job_title, employment_type, location, start_date, end_date, currently_working, responsibilities, achievements, technologies_used, is_hidden)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resumeId,
        i,
        exp.company || '',
        exp.jobTitle || '',
        exp.employmentType || 'Full-time',
        exp.location || '',
        exp.startDate || '',
        exp.currentlyWorking ? 'Present' : exp.endDate || '',
        exp.currentlyWorking ? 1 : 0,
        exp.responsibilities || '',
        exp.achievements || '',
        exp.technologiesUsed || '',
        exp.hidden ? 1 : 0,
      ]
    );
  }

  for (let i = 0; i < (data.projects || []).length; i += 1) {
    const proj = data.projects[i];
    await conn.query(
      `INSERT INTO resume_projects (resume_id, sort_order, project_name, project_role, technologies_used, project_description, measurable_impact, github_link, live_demo_link)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resumeId,
        i,
        proj.projectName || '',
        proj.projectRole || '',
        proj.technologiesUsed || '',
        proj.projectDescription || '',
        proj.measurableImpact || '',
        proj.githubLink || '',
        proj.liveDemoLink || '',
      ]
    );
  }

  const skills = data.skills || {};
  for (const category of SKILL_CATEGORIES) {
    const list = Array.isArray(skills[category]) ? skills[category] : [];
    for (let i = 0; i < list.length; i += 1) {
      const skillName = String(list[i]).trim();
      if (!skillName) continue;
      await conn.query(
        `INSERT INTO resume_skills (resume_id, category, skill_name, sort_order) VALUES (?, ?, ?, ?)`,
        [resumeId, category, skillName, i]
      );
    }
  }
  const customSkillCats = Array.isArray(skills.customCategories) ? skills.customCategories : [];
  for (const cc of customSkillCats) {
    const label = String(cc?.label || '').trim();
    const list = Array.isArray(cc?.items) ? cc.items : [];
    if (!label) continue;
    const catKey = `custom:${label.slice(0, 56)}`;
    for (let i = 0; i < list.length; i += 1) {
      const skillName = String(list[i]).trim();
      if (!skillName) continue;
      await conn.query(
        `INSERT INTO resume_skills (resume_id, category, skill_name, sort_order) VALUES (?, ?, ?, ?)`,
        [resumeId, catKey, skillName, i]
      );
    }
  }

  for (let i = 0; i < (data.certifications || []).length; i += 1) {
    const c = data.certifications[i];
    await conn.query(
      `INSERT INTO resume_certifications (resume_id, sort_order, certification_name, issuing_organization, issue_date, credential_id, credential_link)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [resumeId, i, c.certificationName || '', c.issuingOrganization || '', c.issueDate || '', c.credentialId || '', c.credentialLink || '']
    );
  }

  for (let i = 0; i < (data.achievements || []).length; i += 1) {
    const a = data.achievements[i];
    await conn.query(
      `INSERT INTO resume_achievements (resume_id, sort_order, title, organization, achievement_date, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [resumeId, i, a.title || '', a.organization || '', a.date || '', a.description || '']
    );
  }

  for (let i = 0; i < (data.internships || []).length; i += 1) {
    const intr = data.internships[i];
    await conn.query(
      `INSERT INTO resume_internships (resume_id, sort_order, company, role, location, start_date, end_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [resumeId, i, intr.company || '', intr.role || '', intr.location || '', intr.startDate || '', intr.endDate || '', intr.description || '']
    );
  }

  for (let i = 0; i < (data.languages || []).length; i += 1) {
    const l = data.languages[i];
    await conn.query(
      `INSERT INTO resume_languages (resume_id, sort_order, language_name, proficiency) VALUES (?, ?, ?, ?)`,
      [resumeId, i, l.language || '', l.proficiency || 'Fluent']
    );
  }

  for (let i = 0; i < (data.volunteer || []).length; i += 1) {
    const v = data.volunteer[i];
    await conn.query(
      `INSERT INTO resume_volunteer (resume_id, sort_order, organization, role, location, start_date, end_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [resumeId, i, v.organization || '', v.role || '', v.location || '', v.startDate || '', v.endDate || '', v.description || '']
    );
  }

  let optOrder = 0;
  for (const optKey of EXTENSIBLE_OPTIONAL_KEYS) {
    const arr = Array.isArray(data[optKey]) ? data[optKey] : [];
    if (arr.length > 0) {
      await conn.query(
        `INSERT INTO resume_optional_sections (resume_id, section_key, section_title, sort_order, entries_json)
         VALUES (?, ?, ?, ?, ?)`,
        [resumeId, optKey, optKey, optOrder, JSON.stringify(arr)]
      );
      optOrder += 1;
    }
  }

  for (const cs of data.customSections || []) {
    await conn.query(
      `INSERT INTO resume_optional_sections (resume_id, section_key, section_title, sort_order, entries_json)
       VALUES (?, ?, ?, ?, ?)`,
      [resumeId, cs.id || `custom-${optOrder}`, cs.title || 'Custom Section', optOrder, JSON.stringify(cs.entries || [])]
    );
    optOrder += 1;
  }

  const s = data.settings || {};
  await conn.query(
    `INSERT INTO resume_settings
      (resume_id, font_family, font_size, primary_color, heading_color, text_color, section_spacing, line_spacing, page_margin, header_style, skills_style, section_order, hidden_sections, active_optional_sections)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      resumeId,
      s.fontFamily || "'Inter', sans-serif",
      Number(s.fontSize ?? 10.5),
      s.primaryColor || '#2563eb',
      s.headingColor || '#0f172a',
      s.textColor || '#334155',
      Number(s.sectionSpacing ?? 14),
      Number(s.lineSpacing ?? 1.45),
      Number(s.pageMargin ?? 14),
      s.headerStyle || 'auto',
      s.skillsStyle || 'auto',
      JSON.stringify(Array.isArray(s.sectionOrder) && s.sectionOrder.length ? s.sectionOrder : DEFAULT_SECTION_ORDER),
      JSON.stringify(Array.isArray(s.hiddenSections) ? s.hiddenSections : []),
      JSON.stringify(Array.isArray(s.activeOptionalSections) ? s.activeOptionalSections : []),
    ]
  );
}

async function clearChildRecords(conn, resumeId) {
  const tables = [
    'resume_personal_info',
    'resume_additional_info',
    'resume_education',
    'resume_experience',
    'resume_projects',
    'resume_skills',
    'resume_certifications',
    'resume_achievements',
    'resume_settings',
    'resume_internships',
    'resume_languages',
    'resume_volunteer',
    'resume_optional_sections',
  ];
  for (const tbl of tables) {
    await conn.query(`DELETE FROM ${tbl} WHERE resume_id = ?`, [resumeId]);
  }
}

async function hydrateResume(conn, resumeRow) {
  const resumeId = resumeRow.id;

  const [
    [personalRows],
    [additionalRows],
    [educationRows],
    [experienceRows],
    [projectRows],
    [skillRows],
    [certRows],
    [achRows],
    [settingsRows],
    [internshipRows],
    [languageRows],
    [volunteerRows],
    [optionalRows],
  ] = await Promise.all([
    conn.query('SELECT * FROM resume_personal_info WHERE resume_id = ? LIMIT 1', [resumeId]),
    conn.query('SELECT * FROM resume_additional_info WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_education WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_experience WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_projects WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_skills WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_certifications WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_achievements WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_settings WHERE resume_id = ? LIMIT 1', [resumeId]),
    conn.query('SELECT * FROM resume_internships WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_languages WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_volunteer WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
    conn.query('SELECT * FROM resume_optional_sections WHERE resume_id = ? ORDER BY sort_order ASC', [resumeId]),
  ]);

  const p = personalRows[0] || {};
  const st = settingsRows[0] || {};

  const skills = {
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
  };
  const customCatMap = new Map();
  for (const row of skillRows) {
    if (String(row.category || '').startsWith('custom:')) {
      const label = row.category.slice('custom:'.length).trim() || 'Custom Skills';
      if (!customCatMap.has(label)) {
        const obj = { id: `cat-${customCatMap.size}`, label, items: [] };
        customCatMap.set(label, obj);
        skills.customCategories.push(obj);
      }
      customCatMap.get(label).items.push(row.skill_name);
    } else {
      const targetCat = row.category === 'developerTools' ? 'tools' : row.category;
      if (skills[targetCat]) {
        skills[targetCat].push(row.skill_name);
      }
    }
  }

  const optionalMap = {};
  for (const k of EXTENSIBLE_OPTIONAL_KEYS) optionalMap[k] = [];
  const customSections = [];
  for (const row of optionalRows) {
    const entries = parseJsonSafe(row.entries_json, []);
    if (String(row.section_key).startsWith('custom-')) {
      customSections.push({
        id: row.section_key,
        title: row.section_title || 'Custom Section',
        entries,
      });
    } else if (optionalMap[row.section_key]) {
      optionalMap[row.section_key] = entries;
    }
  }

  return {
    id: resumeRow.id,
    title: resumeRow.title,
    templateSlug: resumeRow.template_slug,
    createdAt: resumeRow.created_at,
    updatedAt: resumeRow.updated_at,
    personalInfo: {
      fullName: p.full_name || '',
      professionalTitle: p.professional_title || '',
      email: p.email || '',
      phone: p.phone || '',
      location: p.location || '',
      linkedin: p.linkedin || '',
      github: p.github || '',
      leetcode: p.leetcode || '',
      portfolio: p.portfolio || '',
      profilePhoto: p.profile_photo || '',
      additionalFields: additionalRows.map((a) => ({
        id: a.field_id,
        type: a.field_type,
        label: a.field_label,
        value: a.field_value,
        isUrl: Boolean(a.is_url),
        hidden: Boolean(a.is_hidden),
      })),
    },
    summary: {
      careerObjective: p.career_objective || '',
      professionalSummary: p.professional_summary || '',
    },
    education: educationRows.map((e) => ({
      degree: e.degree,
      institution: e.institution,
      startDate: e.start_date,
      endDate: e.end_date,
      currentlyPursuing: Boolean(e.currently_pursuing || /^(present|current|ongoing|pursuing)$/i.test(String(e.end_date || '').trim())),
      showScore: e.show_score !== undefined ? Boolean(e.show_score) : Boolean(e.cgpa),
      gradingScale: e.grading_scale || '10.0',
      cgpa: e.cgpa,
    })),
    skills,
    experience: experienceRows.map((exp) => ({
      company: exp.company,
      jobTitle: exp.job_title,
      employmentType: exp.employment_type,
      location: exp.location || '',
      startDate: exp.start_date,
      endDate: exp.end_date,
      currentlyWorking: Boolean(exp.currently_working),
      responsibilities: exp.responsibilities || '',
      achievements: exp.achievements || '',
      technologiesUsed: exp.technologies_used || '',
      hidden: Boolean(exp.is_hidden),
    })),
    projects: projectRows.map((proj) => ({
      projectName: proj.project_name,
      projectRole: proj.project_role,
      technologiesUsed: proj.technologies_used,
      projectDescription: proj.project_description || '',
      measurableImpact: proj.measurable_impact || '',
      githubLink: proj.github_link,
      liveDemoLink: proj.live_demo_link,
    })),
    certifications: certRows.map((c) => ({
      certificationName: c.certification_name,
      issuingOrganization: c.issuing_organization,
      issueDate: c.issue_date,
      credentialId: c.credential_id || '',
      credentialLink: c.credential_link,
    })),
    achievements: achRows.map((a) => ({
      title: a.title,
      organization: a.organization,
      date: a.achievement_date,
      description: a.description || '',
    })),
    internships: internshipRows.map((i) => ({
      company: i.company,
      role: i.role,
      location: i.location,
      startDate: i.start_date,
      endDate: i.end_date,
      description: i.description || '',
    })),
    languages: languageRows.map((l) => ({
      language: l.language_name,
      proficiency: l.proficiency,
    })),
    volunteer: volunteerRows.map((v) => ({
      organization: v.organization,
      role: v.role,
      location: v.location,
      startDate: v.start_date,
      endDate: v.end_date,
      description: v.description || '',
    })),
    ...optionalMap,
    customSections,
    settings: {
      fontFamily: st.font_family || "'Inter', sans-serif",
      fontSize: Number(st.font_size ?? 10.5),
      primaryColor: st.primary_color || '#2563eb',
      headingColor: st.heading_color || '#0f172a',
      textColor: st.text_color || '#334155',
      sectionSpacing: Number(st.section_spacing ?? 14),
      lineSpacing: Number(st.line_spacing ?? 1.45),
      pageMargin: Number(st.page_margin ?? 14),
      headerStyle: st.header_style || 'auto',
      skillsStyle: st.skills_style || 'auto',
      sectionOrder: parseJsonSafe(st.section_order, DEFAULT_SECTION_ORDER),
      hiddenSections: parseJsonSafe(st.hidden_sections, []),
      activeOptionalSections: parseJsonSafe(st.active_optional_sections, []),
    },
  };
}

export async function listUserResumes(userId) {
  const [rows] = await pool.query(
    'SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC',
    [userId]
  );
  const results = [];
  for (const row of rows) {
    results.push(await hydrateResume(pool, row));
  }
  return results;
}

export async function getResumeById(resumeId, userId) {
  const [rows] = await pool.query(
    'SELECT * FROM resumes WHERE id = ? AND user_id = ? LIMIT 1',
    [resumeId, userId]
  );
  if (rows.length === 0) return null;
  return hydrateResume(pool, rows[0]);
}

export async function createResume(userId, payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      'INSERT INTO resumes (user_id, title, template_slug) VALUES (?, ?, ?)',
      [userId, payload.title, payload.templateSlug]
    );
    const resumeId = result.insertId;
    await insertChildRecords(conn, resumeId, payload);
    await conn.commit();

    const [rows] = await conn.query('SELECT * FROM resumes WHERE id = ? LIMIT 1', [resumeId]);
    return hydrateResume(conn, rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateResume(resumeId, userId, payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.query(
      'SELECT id FROM resumes WHERE id = ? AND user_id = ? LIMIT 1',
      [resumeId, userId]
    );
    if (existing.length === 0) {
      await conn.rollback();
      return null;
    }

    await conn.query(
      'UPDATE resumes SET title = ?, template_slug = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [payload.title, payload.templateSlug, resumeId, userId]
    );

    await clearChildRecords(conn, resumeId);
    await insertChildRecords(conn, resumeId, payload);
    await conn.commit();

    const [rows] = await conn.query('SELECT * FROM resumes WHERE id = ? LIMIT 1', [resumeId]);
    return hydrateResume(conn, rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function duplicateResume(resumeId, userId) {
  const source = await getResumeById(resumeId, userId);
  if (!source) return null;
  const copyPayload = {
    ...source,
    title: `${source.title} (Copy)`.slice(0, 180),
  };
  return createResume(userId, copyPayload);
}

export async function deleteResume(resumeId, userId) {
  const [result] = await pool.query(
    'DELETE FROM resumes WHERE id = ? AND user_id = ?',
    [resumeId, userId]
  );
  return result.affectedRows > 0;
}
