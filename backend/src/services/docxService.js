import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  ExternalHyperlink,
  AlignmentType,
  BorderStyle,
  TabStopType,
} from 'docx';
import mammoth from 'mammoth';

function splitLines(text = '') {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-*]+/, '').trim())
    .filter(Boolean);
}

function headingParagraph(title, accentHex = '1E293B') {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex.replace('#', '') },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 22,
        color: accentHex.replace('#', ''),
      }),
    ],
  });
}

function buildSkillLines(skills = {}) {
  const labels = [
    ['programmingLanguages', 'Programming Languages'],
    ['frontend', 'Frontend'],
    ['backend', 'Backend'],
    ['databases', 'Databases'],
    ['frameworks', 'Frameworks'],
    ['cloud', 'Cloud'],
    ['dataScience', 'Data Science'],
    ['aiml', 'AI/ML'],
    ['tools', 'Tools'],
    ['developerTools', 'Tools'],
    ['coreSubjects', 'Core Computer Science'],
    ['softSkills', 'Soft Skills'],
  ];

  const lines = [];
  const seenLabels = new Set();
  for (const [key, label] of labels) {
    const arr = Array.isArray(skills[key]) ? skills[key].filter(Boolean) : [];
    if (arr.length === 0 || seenLabels.has(label)) continue;
    seenLabels.add(label);
    lines.push({ label, items: arr });
  }
  const customCats = Array.isArray(skills.customCategories) ? skills.customCategories : [];
  for (const cc of customCats) {
    const label = String(cc?.label || '').trim();
    const arr = Array.isArray(cc?.items) ? cc.items.filter(Boolean) : [];
    if (!label || arr.length === 0 || seenLabels.has(label)) continue;
    seenLabels.add(label);
    lines.push({ label, items: arr });
  }
  return lines;
}

export async function generateResumeDocxBuffer(resume = {}) {
  const p = resume.personalInfo || {};
  const settings = resume.settings || {};
  const hidden = new Set(settings.hiddenSections || []);
  const primaryHex = (settings.primaryColor || '#2563eb').replace('#', '');
  const children = [];

  // Name & Title
  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: p.fullName || 'Your Name',
          bold: true,
          size: 36,
          color: '0F172A',
        }),
      ],
    })
  );

  if (p.professionalTitle) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: p.professionalTitle,
            bold: true,
            size: 24,
            color: primaryHex,
          }),
        ],
      })
    );
  }

  // Contact Row
  const contactRuns = [];
  const addSeparator = () => {
    if (contactRuns.length > 0) {
      contactRuns.push(new TextRun({ text: '  |  ', size: 19, color: '64748B' }));
    }
  };
  if (p.email) {
    addSeparator();
    contactRuns.push(
      new ExternalHyperlink({
        link: `mailto:${p.email}`,
        children: [new TextRun({ text: p.email, size: 19, color: primaryHex, underline: {} })],
      })
    );
  }
  if (p.phone) {
    addSeparator();
    contactRuns.push(new TextRun({ text: p.phone, size: 19, color: '334155' }));
  }
  if (p.location) {
    addSeparator();
    contactRuns.push(new TextRun({ text: p.location, size: 19, color: '334155' }));
  }
  for (const linkField of [p.linkedin, p.github, p.leetcode, p.portfolio]) {
    if (!linkField?.trim()) continue;
    const href = /^https?:\/\//i.test(linkField) ? linkField : `https://${linkField}`;
    addSeparator();
    contactRuns.push(
      new ExternalHyperlink({
        link: href,
        children: [new TextRun({ text: linkField, size: 19, color: primaryHex, underline: {} })],
      })
    );
  }
  if (Array.isArray(p.additionalFields)) {
    for (const f of p.additionalFields) {
      if (f?.hidden) continue;
      const val = String(f?.value || '').trim();
      if (!val) continue;
      addSeparator();
      const looksLikeUrl = Boolean(f.isUrl) || /^https?:\/\//i.test(val) || /^www\./i.test(val);
      if (looksLikeUrl) {
        const href = /^https?:\/\//i.test(val) ? val : `https://${val}`;
        contactRuns.push(
          new ExternalHyperlink({
            link: href,
            children: [
              new TextRun({
                text: f.label ? `${f.label}: ${val}` : val,
                size: 19,
                color: primaryHex,
                underline: {},
              }),
            ],
          })
        );
      } else {
        contactRuns.push(
          new TextRun({
            text: f.label ? `${f.label}: ${val}` : val,
            size: 19,
            color: '334155',
          })
        );
      }
    }
  }
  if (contactRuns.length > 0) {
    children.push(new Paragraph({ spacing: { after: 140 }, children: contactRuns }));
  }

  const defaultFullOrder = [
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
  const baseOrder = Array.isArray(settings.sectionOrder) && settings.sectionOrder.length
    ? settings.sectionOrder
    : defaultFullOrder;
  const customIds = (resume.customSections || []).map((c) => c.id).filter(Boolean);
  const order = [
    ...baseOrder,
    ...defaultFullOrder.filter((k) => !baseOrder.includes(k)),
    ...customIds.filter((k) => !baseOrder.includes(k)),
  ];

  for (const key of order) {
    if (hidden.has(key)) continue;

    if (key === 'summary') {
      const text = resume.summary?.professionalSummary?.trim() || resume.summary?.careerObjective?.trim();
      if (!text) continue;
      children.push(headingParagraph('Professional Summary', primaryHex));
      children.push(new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text, size: 20 })] }));
    } else if (key === 'experience') {
      const visibleExp = (resume.experience || []).filter(
        (exp) =>
          exp &&
          !exp.hidden &&
          Boolean(
            exp.jobTitle?.trim() ||
              exp.company?.trim() ||
              exp.responsibilities?.trim() ||
              exp.achievements?.trim() ||
              exp.technologiesUsed?.trim()
          )
      );
      if (visibleExp.length === 0) continue;
      children.push(headingParagraph('Work Experience', primaryHex));
      for (const exp of visibleExp) {
        const endLabel = exp.currentlyWorking ? 'Present' : exp.endDate;
        const dateRange = [exp.startDate, endLabel].filter(Boolean).join(' – ');
        const metaParts = [exp.company, exp.employmentType, exp.location].filter((v) => String(v || '').trim());
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            tabStops: [{ type: TabStopType.RIGHT, position: 10466 }],
            children: [
              new TextRun({ text: exp.jobTitle || '', bold: true, size: 21 }),
              new TextRun({ text: metaParts.length ? ` — ${metaParts.join(' • ')}` : '', size: 20 }),
              ...(dateRange
                ? [
                    new TextRun({
                      text: `\t${dateRange}`,
                      size: 19,
                      color: '64748B',
                    }),
                  ]
                : []),
            ],
          })
        );
        for (const line of [...splitLines(exp.responsibilities), ...splitLines(exp.achievements)]) {
          children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: line, size: 20 })] }));
        }
        if (exp.technologiesUsed?.trim()) {
          children.push(
            new Paragraph({
              spacing: { before: 20, after: 40 },
              children: [
                new TextRun({ text: 'Technologies: ', bold: true, size: 19 }),
                new TextRun({ text: exp.technologiesUsed.trim(), size: 19 }),
              ],
            })
          );
        }
      }
    } else if (key === 'projects' && resume.projects?.length) {
      children.push(headingParagraph('Projects', primaryHex));
      for (const proj of resume.projects) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({ text: proj.projectName || '', bold: true, size: 21 }),
              new TextRun({ text: proj.projectRole ? ` (${proj.projectRole})` : '', size: 19, color: '64748B' }),
            ],
          })
        );
        if (proj.technologiesUsed) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [
                new TextRun({ text: 'Technologies: ', bold: true, size: 19 }),
                new TextRun({ text: proj.technologiesUsed, size: 19 }),
              ],
            })
          );
        }
        for (const line of splitLines(proj.projectDescription)) {
          children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: line, size: 20 })] }));
        }
        if (proj.measurableImpact?.trim()) {
          children.push(
            new Paragraph({
              spacing: { before: 20, after: 30 },
              children: [
                new TextRun({ text: 'Impact: ', bold: true, size: 19 }),
                new TextRun({ text: proj.measurableImpact.trim(), size: 19 }),
              ],
            })
          );
        }
        if (proj.githubLink?.trim() || proj.liveDemoLink?.trim()) {
          const linkRuns = [];
          if (proj.githubLink?.trim()) {
            const href = /^https?:\/\//i.test(proj.githubLink) ? proj.githubLink : `https://${proj.githubLink}`;
            linkRuns.push(
              new ExternalHyperlink({
                link: href,
                children: [new TextRun({ text: 'GitHub Repository', size: 18, color: primaryHex, underline: {} })],
              })
            );
          }
          if (proj.liveDemoLink?.trim()) {
            if (linkRuns.length > 0) linkRuns.push(new TextRun({ text: '  |  ', size: 18, color: '64748B' }));
            const href = /^https?:\/\//i.test(proj.liveDemoLink) ? proj.liveDemoLink : `https://${proj.liveDemoLink}`;
            linkRuns.push(
              new ExternalHyperlink({
                link: href,
                children: [new TextRun({ text: 'Live Demo', size: 18, color: primaryHex, underline: {} })],
              })
            );
          }
          children.push(new Paragraph({ spacing: { after: 30 }, children: linkRuns }));
        }
      }
    } else if (key === 'education' && resume.education?.length) {
      const validEdu = resume.education.filter((edu) =>
        Boolean(edu?.degree?.trim() || edu?.institution?.trim() || edu?.startDate?.trim() || edu?.endDate?.trim())
      );
      if (validEdu.length > 0) {
        children.push(headingParagraph('Education', primaryHex));
        for (const edu of validEdu) {
          const deg = edu.degree?.trim() || '';
          const inst = edu.institution?.trim() || '';
          const endTrim = edu.endDate?.trim() || '';
          const effectiveEnd = edu.currentlyPursuing
            ? endTrim
              ? /^(present|current|ongoing|pursuing)$/i.test(endTrim)
                ? 'Present'
                : `${endTrim} (Pursuing)`
              : 'Present'
            : endTrim;
          const dateRange = [edu.startDate?.trim(), effectiveEnd].filter(Boolean).join('–');
          const showMarks =
            (edu.showScore !== undefined ? Boolean(edu.showScore) : Boolean(edu.cgpa?.trim())) &&
            Boolean(edu.cgpa?.trim());
          const scoreText = showMarks ? edu.cgpa.trim() : '';

          const runs = [];
          if (deg) runs.push(new TextRun({ text: deg, bold: true, size: 20 }));
          if (deg && inst) runs.push(new TextRun({ text: ', ', size: 20 }));
          if (inst) runs.push(new TextRun({ text: inst, size: 20 }));
          if (scoreText) {
            runs.push(
              new TextRun({
                text: `${deg || inst ? ' • ' : ''}${scoreText}`,
                size: 19,
                color: primaryHex,
              })
            );
          }
          if (dateRange) {
            runs.push(
              new TextRun({
                text: `\t${dateRange}`,
                size: 19,
                color: '64748B',
              })
            );
          }

          children.push(
            new Paragraph({
              spacing: { before: 50, after: 40 },
              tabStops: [{ type: TabStopType.RIGHT, position: 10466 }],
              children: runs,
            })
          );
        }
      }
    } else if (key === 'skills') {
      const skillLines = buildSkillLines(resume.skills);
      if (skillLines.length === 0) continue;
      children.push(headingParagraph('Technical Skills', primaryHex));
      for (const line of skillLines) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: `${line.label}: `, bold: true, size: 20 }),
              new TextRun({ text: line.items.join(', '), size: 20 }),
            ],
          })
        );
      }
    } else if (key === 'internships' && resume.internships?.length) {
      children.push(headingParagraph('Internships', primaryHex));
      for (const intr of resume.internships) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 30 },
            children: [
              new TextRun({ text: `${intr.role || ''} — ${intr.company || ''}`, bold: true, size: 21 }),
              new TextRun({
                text: intr.startDate || intr.endDate ? ` (${[intr.startDate, intr.endDate].filter(Boolean).join(' – ')})` : '',
                size: 19,
                color: '64748B',
              }),
            ],
          })
        );
        for (const line of splitLines(intr.description)) {
          children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: line, size: 20 })] }));
        }
      }
    } else if (key === 'certifications' && resume.certifications?.length) {
      children.push(headingParagraph('Certifications', primaryHex));
      for (const cert of resume.certifications) {
        const meta = [cert.issuingOrganization, cert.issueDate, cert.credentialId ? `ID: ${cert.credentialId}` : '']
          .filter(Boolean)
          .join(' • ');
        const runs = [
          new TextRun({ text: cert.certificationName || '', bold: true, size: 20 }),
          ...(meta ? [new TextRun({ text: ` — ${meta}`, size: 19 })] : []),
        ];
        if (cert.credentialLink?.trim()) {
          const href = /^https?:\/\//i.test(cert.credentialLink) ? cert.credentialLink : `https://${cert.credentialLink}`;
          runs.push(new TextRun({ text: '  ', size: 19 }));
          runs.push(
            new ExternalHyperlink({
              link: href,
              children: [new TextRun({ text: '[Credential]', size: 18, color: primaryHex, underline: {} })],
            })
          );
        }
        children.push(new Paragraph({ children: runs }));
      }
    } else if (key === 'achievements' && resume.achievements?.length) {
      children.push(headingParagraph('Achievements', primaryHex));
      for (const ach of resume.achievements) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: ach.title || '', bold: true, size: 20 }),
              new TextRun({ text: ach.description ? ` — ${ach.description}` : '', size: 19 }),
            ],
          })
        );
      }
    } else if (key === 'languages' && resume.languages?.length) {
      children.push(headingParagraph('Languages', primaryHex));
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: resume.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ''}`).join('  •  '),
              size: 20,
            }),
          ],
        })
      );
    } else if (key === 'volunteer' && resume.volunteer?.length) {
      children.push(headingParagraph('Volunteer Experience', primaryHex));
      for (const v of resume.volunteer) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${v.role || ''} — ${v.organization || ''}`, bold: true, size: 20 }),
              new TextRun({ text: v.description ? `: ${v.description}` : '', size: 19 }),
            ],
          })
        );
      }
    } else if (
      ['publications', 'coursework', 'leadership', 'awards', 'research', 'hobbies', 'memberships', 'references'].includes(key) ||
      String(key).startsWith('custom-')
    ) {
      const customSec = String(key).startsWith('custom-')
        ? (resume.customSections || []).find((c) => c.id === key)
        : null;
      if (customSec?.hidden) continue;
      const items = customSec ? customSec.entries || [] : resume[key] || [];
      const validItems = items.filter((it) => Object.values(it || {}).some((v) => String(v ?? '').trim()));
      const titleMap = {
        publications: 'Publications',
        coursework: 'Relevant Coursework',
        leadership: 'Leadership Experience',
        awards: 'Awards',
        research: 'Research Experience',
        hobbies: 'Hobbies & Interests',
        memberships: 'Professional Memberships',
        references: 'References',
      };
      const headingTitle = customSec ? customSec.title : titleMap[key];
      if (headingTitle && validItems.length) {
        children.push(headingParagraph(headingTitle, primaryHex));
        for (const it of validItems) {
          const itemTitle = it.title || it.heading || it.courseName || it.role || it.organization || it.interest || it.name || '';
          const itemSub =
            it.venue ||
            it.publisher ||
            it.institution ||
            (it.role && it.organization && it.organization !== itemTitle ? it.organization : '') ||
            (it.role && itemTitle === it.organization ? it.role : '') ||
            it.issuer ||
            it.titleOrg ||
            it.subtitle ||
            it.subheading ||
            it.details ||
            it.relationship ||
            '';
          const itemDate = it.date || it.dateRange || it.grade || it.contact || [it.startDate, it.endDate].filter(Boolean).join(' – ');
          children.push(
            new Paragraph({
              spacing: { before: 60, after: 30 },
              children: [
                new TextRun({ text: itemTitle, bold: true, size: 20 }),
                new TextRun({ text: itemSub ? ` — ${itemSub}` : '', size: 19 }),
                new TextRun({ text: itemDate ? ` (${itemDate})` : '', size: 18, color: '64748B' }),
              ],
            })
          );
          if (it.description) {
            for (const line of splitLines(it.description)) {
              children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: line, size: 19 })] }));
            }
          }
        }
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

export async function verifyGeneratedDocxBuffer(docxBuffer, resume = {}) {
  const fileGenerated =
    Buffer.isBuffer(docxBuffer) &&
    docxBuffer.length > 500 &&
    docxBuffer.subarray(0, 2).toString('utf8') === 'PK';

  if (!fileGenerated) {
    return {
      verified: false,
      fileGenerated: false,
      errors: ['Generated file is not a valid DOCX archive.'],
    };
  }

  const result = await mammoth.extractRawText({ buffer: docxBuffer });
  const extracted = String(result.value || '').replace(/\s+/g, ' ').trim();
  const lower = extracted.toLowerCase();

  const p = resume.personalInfo || {};
  const namePresent = !p.fullName?.trim() || lower.includes(p.fullName.trim().toLowerCase());
  const contactPresent = !p.email?.trim() || lower.includes(p.email.trim().toLowerCase());

  const firstEdu = resume.education?.[0]?.degree?.trim() || resume.education?.[0]?.institution?.trim() || '';
  const educationPresent = !firstEdu || lower.includes(firstEdu.toLowerCase());

  const allSkills = Object.values(resume.skills || {}).flat().filter(Boolean);
  const sampleSkill = allSkills[0] ? String(allSkills[0]).trim() : '';
  const skillsPresent = !sampleSkill || lower.includes(sampleSkill.toLowerCase());

  const firstProj = resume.projects?.[0]?.projectName?.trim() || '';
  const projectsPresent = !firstProj || lower.includes(firstProj.toLowerCase());

  const errors = [];
  if (!extracted) errors.push('DOCX text extraction returned empty content.');
  if (!namePresent) errors.push('Full name missing from extracted DOCX text.');
  if (!contactPresent) errors.push('Contact email missing from extracted DOCX text.');
  if (!educationPresent) errors.push('Education details missing from extracted DOCX text.');
  if (!skillsPresent) errors.push('Skills missing from extracted DOCX text.');
  if (!projectsPresent) errors.push('Project details missing from extracted DOCX text.');

  const verified =
    fileGenerated &&
    Boolean(extracted) &&
    namePresent &&
    contactPresent &&
    educationPresent &&
    skillsPresent &&
    projectsPresent;

  return {
    verified,
    fileGenerated,
    selectableText: Boolean(extracted),
    namePresent,
    contactPresent,
    educationPresent,
    skillsPresent,
    projectsPresent,
    extractedCharCount: extracted.length,
    errors,
  };
}
