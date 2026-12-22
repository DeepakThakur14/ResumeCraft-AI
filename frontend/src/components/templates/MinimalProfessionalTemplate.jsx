import {
  BulletList,
  ContactLinksRow,
  ProjectExternalLinks,
  getPopulatedSkillCategories,
  getOrderedVisibleSections,
  getVisibleExperienceEntries,
} from './shared/TemplateHelpers';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';
import { formatAcademicScore, formatExternalUrl, formatMonthYearConsistent } from '../../utils/resumeHelpers';

/**
 * Swiss-grid Minimal layout: 24% left label gutter + 76% right content column.
 */
export function buildMinimalProfessionalLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#334155';
  const headingColor = settings.headingColor || '#0f172a';
  const textColor = settings.textColor || '#475569';

  const header = (
    <div className="pb-4 mb-2 border-b border-slate-300">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.25em] font-bold tracking-tight leading-none" style={{ color: headingColor }}>
            {personalInfo.fullName || 'Your Name'}
          </h1>
          {personalInfo.professionalTitle && (
            <p className="text-[1.08em] font-normal mt-1.5" style={{ color: primaryColor }}>
              {personalInfo.professionalTitle}
            </p>
          )}
        </div>
        {personalInfo.profilePhoto && (
          <img
            src={personalInfo.profilePhoto}
            alt={personalInfo.fullName || 'Profile'}
            className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
          />
        )}
      </div>
      <div className="mt-3">
        <ContactLinksRow
          personalInfo={personalInfo}
          color={textColor}
          accentColor={primaryColor}
          showIcons={false}
          headerStyle={settings.headerStyle || 'auto'}
          separator="•"
        />
      </div>
    </div>
  );

  const swissRow = (id, label, content, isFirst = false) => ({
    id,
    node: (
      <div
        className={`resume-entry grid grid-cols-[135px_1fr] gap-4 ${
          isFirst ? 'pt-2.5 border-t border-slate-200' : 'pt-1.5'
        }`}
      >
        <div
          data-pdf-heading={label ? 'true' : undefined}
          className="text-[0.82em] font-bold uppercase tracking-widest pt-0.5"
          style={{ color: primaryColor }}
        >
          {label}
        </div>
        <div style={{ color: textColor }}>{content}</div>
      </div>
    ),
  });

  const visibleSections = getOrderedVisibleSections(resume, DEFAULT_SECTION_ORDER);
  const blocks = [];

  visibleSections.forEach((sectionKey) => {
    if (sectionKey === 'summary') {
      const text = resume.summary?.professionalSummary?.trim() || resume.summary?.careerObjective?.trim();
      if (text) {
        blocks.push(
          swissRow(
            'min-summary',
            'Profile',
            <p className="text-[0.95em] leading-relaxed whitespace-pre-line">{text}</p>,
            true
          )
        );
      }
    } else if (sectionKey === 'experience') {
      const visibleExp = getVisibleExperienceEntries(resume.experience);
      visibleExp.forEach((exp, idx) => {
        const endLabel = exp.currentlyWorking ? 'Present' : exp.endDate;
        const dateRange = [exp.startDate, endLabel].filter(Boolean).join(' – ');
        blocks.push(
          swissRow(
            `min-exp-${idx}`,
            idx === 0 ? 'Experience' : '',
            <div>
              <div className="flex justify-between items-baseline gap-2">
                <h4 className="font-bold text-[1.0em]" style={{ color: headingColor }}>
                  {exp.jobTitle}
                  {exp.company ? <span className="font-normal text-slate-600"> — {exp.company}</span> : null}
                  {exp.location?.trim() ? <span className="font-normal text-slate-400"> • {exp.location.trim()}</span> : null}
                </h4>
                {dateRange && (
                  <span className="text-[0.84em] text-slate-500 shrink-0">{dateRange}</span>
                )}
              </div>
              <BulletList text={exp.responsibilities} color={textColor} bulletColor={primaryColor} compact />
              {exp.achievements?.trim() && (
                <BulletList text={exp.achievements} color={textColor} bulletColor={primaryColor} compact />
              )}
              {exp.technologiesUsed?.trim() && (
                <p className="text-[0.86em] mt-1 text-slate-600">
                  <span className="font-semibold" style={{ color: headingColor }}>Technologies: </span>
                  {exp.technologiesUsed.trim()}
                </p>
              )}
            </div>,
            idx === 0
          )
        );
      });
    } else if (sectionKey === 'projects' && resume.projects?.length) {
      resume.projects.forEach((proj, idx) => {
        blocks.push(
          swissRow(
            `min-proj-${idx}`,
            idx === 0 ? 'Projects' : '',
            <div>
              <div className="flex justify-between items-baseline gap-2">
                <h4 className="font-bold text-[0.98em]" style={{ color: headingColor }}>
                  {proj.projectName}
                  {proj.technologiesUsed ? (
                    <span className="font-normal text-[0.88em] text-slate-500">
                      {' '}
                      &bull; {proj.technologiesUsed}
                    </span>
                  ) : null}
                </h4>
                <ProjectExternalLinks project={proj} accentColor={primaryColor} />
              </div>
              <BulletList text={proj.projectDescription} color={textColor} bulletColor={primaryColor} compact />
              {proj.measurableImpact?.trim() && (
                <p className="text-[0.88em] mt-1 pl-4" style={{ color: textColor }}>
                  <strong style={{ color: headingColor }}>Impact: </strong>
                  {proj.measurableImpact.trim()}
                </p>
              )}
            </div>,
            idx === 0
          )
        );
      });
    } else if (sectionKey === 'education' && resume.education?.length) {
      const validEdu = resume.education.filter((edu) =>
        Boolean(edu?.degree?.trim() || edu?.institution?.trim() || edu?.startDate?.trim() || edu?.endDate?.trim())
      );
      validEdu.forEach((edu, idx) => {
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
        const scoreText = showMarks ? formatAcademicScore(edu.cgpa.trim(), edu.gradingScale || '10.0') : '';

        blocks.push(
          swissRow(
            `min-edu-${idx}`,
            idx === 0 ? 'Education' : '',
            <div className="flex justify-between items-baseline gap-3 text-[0.94em] leading-snug">
              <div className="min-w-0 flex-1">
                {deg && (
                  <span className="font-bold" style={{ color: headingColor }}>
                    {deg}
                  </span>
                )}
                {inst && (
                  <span>
                    {deg ? `, ${inst}` : inst}
                  </span>
                )}
                {scoreText && (
                  <span className="font-medium" style={{ color: primaryColor }}>
                    {deg || inst ? ' • ' : ''}
                    {scoreText}
                  </span>
                )}
              </div>
              {dateRange && (
                <span className="text-[0.88em] text-slate-500 shrink-0 text-right tabular-nums">
                  {dateRange}
                </span>
              )}
            </div>,
            idx === 0
          )
        );
      });
    } else if (sectionKey === 'skills') {
      const populated = getPopulatedSkillCategories(resume.skills);
      if (populated.length) {
        blocks.push(
          swissRow(
            'min-skills',
            'Skills',
            <div className="space-y-1 text-[0.91em]">
              {populated.map((cat) => (
                <p key={cat.key}>
                  <span className="font-semibold" style={{ color: headingColor }}>
                    {cat.label}:{' '}
                  </span>
                  {cat.items.join(', ')}
                </p>
              ))}
            </div>,
            true
          )
        );
      }
    } else if (sectionKey === 'internships' && resume.internships?.length) {
      resume.internships.forEach((intern, idx) => {
        blocks.push(
          swissRow(
            `min-int-${idx}`,
            idx === 0 ? 'Internships' : '',
            <div>
              <div className="flex justify-between items-baseline gap-2">
                <h4 className="font-bold text-[0.96em]" style={{ color: headingColor }}>
                  {intern.role} — {intern.company}
                </h4>
                <span className="text-[0.84em] text-slate-500 shrink-0">
                  {[intern.startDate, intern.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              <BulletList text={intern.description} color={textColor} bulletColor={primaryColor} compact />
            </div>,
            idx === 0
          )
        );
      });
    } else if (sectionKey === 'certifications' && resume.certifications?.length) {
      blocks.push(
        swissRow(
          'min-certs',
          'Certifications',
          <div className="space-y-1 text-[0.92em]">
            {resume.certifications.map((cert, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span>
                  <strong style={{ color: headingColor }}>{cert.certificationName}</strong>
                  {cert.issuingOrganization ? ` — ${cert.issuingOrganization}` : ''}
                  {cert.credentialId ? ` (ID: ${cert.credentialId})` : ''}
                  {cert.credentialLink && (
                    <a
                      href={formatExternalUrl(cert.credentialLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 underline text-[0.88em]"
                      style={{ color: primaryColor }}
                    >
                      Verify
                    </a>
                  )}
                </span>
                <span className="text-slate-500 text-[0.88em] shrink-0">
                  {formatMonthYearConsistent(cert.issueDate || '')}
                </span>
              </div>
            ))}
          </div>,
          true
        )
      );
    } else if (sectionKey === 'achievements' && resume.achievements?.length) {
      blocks.push(
        swissRow(
          'min-ach',
          'Achievements',
          <div className="space-y-1 text-[0.92em]">
            {resume.achievements.map((ach, idx) => (
              <p key={idx}>
                <strong style={{ color: headingColor }}>{ach.title}</strong>
                {ach.organization ? ` (${ach.organization})` : ''}
                {ach.description ? ` — ${ach.description}` : ''}
              </p>
            ))}
          </div>,
          true
        )
      );
    } else if (sectionKey === 'languages' && resume.languages?.length) {
      blocks.push(
        swissRow(
          'min-lang',
          'Languages',
          <p className="text-[0.92em]">
            {resume.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ''}`).join('  •  ')}
          </p>,
          true
        )
      );
    } else if (sectionKey === 'volunteer' && resume.volunteer?.length) {
      blocks.push(
        swissRow(
          'min-vol',
          'Volunteer',
          <div className="space-y-1.5 text-[0.92em]">
            {resume.volunteer.map((v, idx) => (
              <div key={idx}>
                <strong style={{ color: headingColor }}>{v.role}</strong> — {v.organization}{' '}
                <span className="text-slate-500 text-[0.88em]">
                  ({[v.startDate, v.endDate].filter(Boolean).join(' – ')})
                </span>
                {v.description && <p className="text-[0.92em] mt-0.5">{v.description}</p>}
              </div>
            ))}
          </div>,
          true
        )
      );
    } else if (
      ['publications', 'coursework', 'leadership', 'awards', 'research', 'hobbies', 'memberships', 'references'].includes(sectionKey) ||
      String(sectionKey).startsWith('custom-')
    ) {
      const customSec = String(sectionKey).startsWith('custom-')
        ? (resume.customSections || []).find((c) => c.id === sectionKey)
        : null;
      const items = customSec ? customSec.entries || [] : resume[sectionKey] || [];
      const labelMap = {
        publications: 'Publications',
        coursework: 'Coursework',
        leadership: 'Leadership',
        awards: 'Awards',
        research: 'Research',
        hobbies: 'Hobbies',
        memberships: 'Memberships',
        references: 'References',
      };
      const secLabel = customSec ? customSec.title : labelMap[sectionKey];
      const valid = items.filter((it) => Object.values(it || {}).some((v) => String(v ?? '').trim()));
      if (secLabel && valid.length) {
        blocks.push(
          swissRow(
            `min-${sectionKey}`,
            secLabel,
            <div className="space-y-1.5 text-[0.92em]">
              {valid.map((it, idx) => {
                const heading = it.title || it.courseName || it.role || it.organization || it.interest || it.name || '';
                const sub = it.venue || it.institution || it.organization || it.issuer || it.titleOrg || it.subtitle || it.details || '';
                const dt = it.date || it.grade || it.contact || [it.startDate, it.endDate].filter(Boolean).join(' – ');
                return (
                  <div key={idx}>
                    <div className="flex justify-between gap-2">
                      <span>
                        <strong style={{ color: headingColor }}>{heading}</strong>
                        {sub ? ` — ${sub}` : ''}
                      </span>
                      {dt && <span className="text-slate-500 text-[0.86em] shrink-0">{dt}</span>}
                    </div>
                    {it.description && <p className="text-[0.91em] mt-0.5">{it.description}</p>}
                  </div>
                );
              })}
            </div>,
            true
          )
        );
      }
    }
  });

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
