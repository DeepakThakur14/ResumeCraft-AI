import {
  BulletList,
  ProjectExternalLinks,
  buildSectionBlocks,
  getPopulatedSkillCategories,
  getVisibleExperienceEntries,
  resolveSkillsStyle,
} from './TemplateHelpers';
import {
  formatAcademicScore,
  formatExternalUrl,
  formatMonthYearConsistent,
} from '../../../utils/resumeHelpers';

/**
 * Generates clean, paginated blocks for any section key based on style options.
 * Keeps section headings attached to the first entry so headings never orphan across A4 pages.
 */
export function renderStandardSectionBlocks({
  sectionKey,
  resume,
  headingColor,
  primaryColor,
  textColor,
  renderHeading,
  skillStyle = 'pills', // 'pills' | 'inline' | 'grid' | 'compact'
  plainLinks = false,
  timelineBorder = false,
  compact = false,
}) {
  const s = resume;
  const mutedColor = '#64748b';

  switch (sectionKey) {
    case 'summary': {
      const text = s.summary?.professionalSummary?.trim() || s.summary?.careerObjective?.trim();
      if (!text) return [];
      const objective =
        s.summary?.careerObjective?.trim() && s.summary?.professionalSummary?.trim()
          ? s.summary.careerObjective.trim()
          : '';
      return buildSectionBlocks('summary', renderHeading('Professional Summary'), [
        <div key="summary-body" className="text-[0.96em] leading-relaxed" style={{ color: textColor }}>
          <p className="whitespace-pre-line">{text}</p>
          {objective && (
            <p className="mt-1.5 text-[0.92em]" style={{ color: mutedColor }}>
              <span className="font-semibold" style={{ color: headingColor }}>
                Career Focus:{' '}
              </span>
              {objective}
            </p>
          )}
        </div>,
      ]);
    }

    case 'experience': {
      const visibleExp = getVisibleExperienceEntries(s.experience);
      if (!visibleExp.length) return [];
      const entries = visibleExp.map((exp, idx) => {
        const endLabel = exp.currentlyWorking ? 'Present' : exp.endDate;
        const dateRange = [exp.startDate, endLabel].filter(Boolean).join(' – ');
        return (
          <div
            key={`exp-${idx}`}
            className={`${idx > 0 ? 'mt-3' : ''} ${
              timelineBorder ? 'pl-3.5 border-l-2 relative' : ''
            }`}
            style={timelineBorder ? { borderColor: `${primaryColor}45` } : undefined}
          >
            {timelineBorder && (
              <span
                className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
            )}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <div>
                <h4 className="font-bold text-[1.02em]" style={{ color: headingColor }}>
                  {exp.jobTitle || 'Role Title'}
                </h4>
                <p className="font-semibold text-[0.94em]" style={{ color: primaryColor }}>
                  {exp.company || 'Company Name'}
                  {exp.employmentType ? (
                    <span className="font-normal text-[0.9em]" style={{ color: mutedColor }}>
                      {' '}
                      &bull; {exp.employmentType}
                    </span>
                  ) : null}
                  {exp.location?.trim() ? (
                    <span className="font-normal text-[0.9em]" style={{ color: mutedColor }}>
                      {' '}
                      &bull; {exp.location.trim()}
                    </span>
                  ) : null}
                </p>
              </div>
              {dateRange && (
                <span className="text-[0.86em] font-medium shrink-0 text-right" style={{ color: mutedColor }}>
                  {dateRange}
                </span>
              )}
            </div>
            <BulletList text={exp.responsibilities} color={textColor} bulletColor={primaryColor} compact={compact} />
            {exp.achievements?.trim() && (
              <div className="mt-1">
                <BulletList text={exp.achievements} color={textColor} bulletColor={primaryColor} compact={compact} />
              </div>
            )}
            {exp.technologiesUsed?.trim() && (
              <p className="text-[0.88em] mt-1" style={{ color: textColor }}>
                <span className="font-semibold" style={{ color: primaryColor }}>
                  Technologies:{' '}
                </span>
                {exp.technologiesUsed.trim()}
              </p>
            )}
          </div>
        );
      });
      return buildSectionBlocks('experience', renderHeading('Work Experience'), entries);
    }

    case 'internships': {
      if (!s.internships?.length) return [];
      const entries = s.internships.map((intern, idx) => (
        <div key={`intern-${idx}`} className={idx > 0 ? 'mt-2.5' : ''}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <div>
              <h4 className="font-bold text-[1.0em]" style={{ color: headingColor }}>
                {intern.role || 'Intern'}
              </h4>
              <p className="font-semibold text-[0.92em]" style={{ color: primaryColor }}>
                {intern.company}
                {intern.location ? (
                  <span className="font-normal" style={{ color: mutedColor }}>
                    {' '}
                    &bull; {intern.location}
                  </span>
                ) : null}
              </p>
            </div>
            {(intern.startDate || intern.endDate) && (
              <span className="text-[0.85em] font-medium" style={{ color: mutedColor }}>
                {[intern.startDate, intern.endDate].filter(Boolean).join(' – ')}
              </span>
            )}
          </div>
          <BulletList text={intern.description} color={textColor} bulletColor={primaryColor} compact={compact} />
        </div>
      ));
      return buildSectionBlocks('internships', renderHeading('Internships'), entries);
    }

    case 'projects': {
      if (!s.projects?.length) return [];
      const entries = s.projects.map((proj, idx) => (
        <div
          key={`proj-${idx}`}
          className={`${idx > 0 ? 'mt-3' : ''} ${
            timelineBorder ? 'pl-3.5 border-l-2 relative' : ''
          }`}
          style={timelineBorder ? { borderColor: `${primaryColor}45` } : undefined}
        >
          {timelineBorder && (
            <span
              className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h4 className="font-bold text-[1.01em]" style={{ color: headingColor }}>
                {proj.projectName || 'Project Title'}
              </h4>
              {proj.projectRole && (
                <span className="text-[0.88em] font-medium" style={{ color: mutedColor }}>
                  ({proj.projectRole})
                </span>
              )}
            </div>
            <ProjectExternalLinks project={proj} accentColor={primaryColor} plainLinks={plainLinks} />
          </div>
          {proj.technologiesUsed && (
            <p className="text-[0.86em] font-medium mt-0.5" style={{ color: primaryColor }}>
              Tech Stack: <span style={{ color: textColor }}>{proj.technologiesUsed}</span>
            </p>
          )}
          <BulletList text={proj.projectDescription} color={textColor} bulletColor={primaryColor} compact={compact} />
          {proj.measurableImpact?.trim() && (
            <p className="text-[0.88em] mt-1 pl-4" style={{ color: textColor }}>
              <span className="font-semibold" style={{ color: headingColor }}>
                Impact:{' '}
              </span>
              {proj.measurableImpact.trim()}
            </p>
          )}
        </div>
      ));
      return buildSectionBlocks('projects', renderHeading('Projects'), entries);
    }

    case 'education': {
      const validEdu = (s.education || []).filter((edu) =>
        Boolean(edu?.degree?.trim() || edu?.institution?.trim() || edu?.startDate?.trim() || edu?.endDate?.trim())
      );
      if (!validEdu.length) return [];
      const entries = validEdu.map((edu, idx) => {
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

        return (
          <div
            key={`edu-${idx}`}
            className={`flex items-baseline justify-between gap-x-3 text-[0.95em] leading-snug ${
              idx > 0 ? 'mt-1.5' : ''
            }`}
          >
            <div className="min-w-0 flex-1">
              {deg && (
                <span className="font-bold" style={{ color: headingColor }}>
                  {deg}
                </span>
              )}
              {inst && (
                <span className="font-normal" style={{ color: textColor }}>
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
              <span
                className="text-[0.9em] font-medium shrink-0 text-right tabular-nums"
                style={{ color: mutedColor }}
              >
                {dateRange}
              </span>
            )}
          </div>
        );
      });
      return buildSectionBlocks('education', renderHeading('Education'), entries);
    }

    case 'skills': {
      const populated = getPopulatedSkillCategories(s.skills);
      if (!populated.length) return [];
      const effectiveSkillStyle = resolveSkillsStyle(s.settings?.skillsStyle, skillStyle);

      const skillNode =
        effectiveSkillStyle === 'inline' ? (
          <div className="space-y-1 text-[0.92em]">
            {populated.map((cat) => (
              <div key={cat.key}>
                <span className="font-bold" style={{ color: headingColor }}>
                  {cat.label}:{' '}
                </span>
                <span style={{ color: textColor }}>{cat.items.join(', ')}</span>
              </div>
            ))}
          </div>
        ) : effectiveSkillStyle === 'grid' ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.9em]">
            {populated.map((cat) => (
              <div key={cat.key} className="p-2 rounded border border-slate-200/80 bg-slate-50/50">
                <p className="font-bold text-[0.86em] uppercase tracking-wide mb-1" style={{ color: primaryColor }}>
                  {cat.label}
                </p>
                <p style={{ color: textColor }}>{cat.items.join(' • ')}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5 text-[0.9em]">
            {populated.map((cat) => (
              <div key={cat.key} className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-semibold min-w-[140px]" style={{ color: headingColor }}>
                  {cat.label}:
                </span>
                <div className="flex flex-wrap gap-1 flex-1">
                  {cat.items.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded text-[0.86em] font-medium"
                      style={{
                        backgroundColor: `${primaryColor}12`,
                        color: headingColor,
                        border: `1px solid ${primaryColor}25`,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        );

      return buildSectionBlocks('skills', renderHeading('Technical Skills'), [skillNode]);
    }

    case 'certifications': {
      if (!s.certifications?.length) return [];
      const entries = s.certifications.map((cert, idx) => {
        const formattedDate = formatMonthYearConsistent(cert.issueDate || '');
        const credId = String(cert.credentialId || '').trim();
        return (
          <div key={`cert-${idx}`} className={`${idx > 0 ? 'mt-1.5' : ''} flex items-baseline justify-between gap-3 text-[0.93em]`}>
            <div>
              <span className="font-semibold" style={{ color: headingColor }}>
                {cert.certificationName}
              </span>
              {cert.issuingOrganization && (
                <span style={{ color: textColor }}> &mdash; {cert.issuingOrganization}</span>
              )}
              {credId && (
                <span className="ml-1.5 text-[0.88em]" style={{ color: mutedColor }}>
                  (ID: {credId})
                </span>
              )}
              {cert.credentialLink && (
                <a
                  href={formatExternalUrl(cert.credentialLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-[0.88em] hover:underline"
                  style={{ color: primaryColor }}
                >
                  [Credential]
                </a>
              )}
            </div>
            {formattedDate && (
              <span className="text-[0.86em] shrink-0 tabular-nums" style={{ color: mutedColor }}>
                {formattedDate}
              </span>
            )}
          </div>
        );
      });
      return buildSectionBlocks('certifications', renderHeading('Certifications'), entries);
    }

    case 'achievements': {
      if (!s.achievements?.length) return [];
      const entries = s.achievements.map((ach, idx) => (
        <div key={`ach-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-[0.95em]" style={{ color: headingColor }}>
              {ach.title}
              {ach.organization ? (
                <span className="font-normal" style={{ color: primaryColor }}>
                  {' '}
                  &bull; {ach.organization}
                </span>
              ) : null}
            </p>
            {ach.date && (
              <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>
                {ach.date}
              </span>
            )}
          </div>
          {ach.description && (
            <p className="text-[0.9em] mt-0.5 leading-snug" style={{ color: textColor }}>
              {ach.description}
            </p>
          )}
        </div>
      ));
      return buildSectionBlocks('achievements', renderHeading('Achievements & Awards'), entries);
    }

    case 'languages': {
      if (!s.languages?.length) return [];
      const node = (
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[0.92em]">
          {s.languages.map((lang, idx) => (
            <span key={idx} style={{ color: textColor }}>
              <strong style={{ color: headingColor }}>{lang.language}</strong>
              {lang.proficiency ? ` (${lang.proficiency})` : ''}
            </span>
          ))}
        </div>
      );
      return buildSectionBlocks('languages', renderHeading('Languages'), [node]);
    }

    case 'volunteer': {
      if (!s.volunteer?.length) return [];
      const entries = s.volunteer.map((vol, idx) => (
        <div key={`vol-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-[0.95em]" style={{ color: headingColor }}>
              {vol.role}
              {vol.organization ? (
                <span className="font-normal" style={{ color: primaryColor }}>
                  {' '}
                  &mdash; {vol.organization}
                </span>
              ) : null}
            </p>
            {(vol.startDate || vol.endDate) && (
              <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>
                {[vol.startDate, vol.endDate].filter(Boolean).join(' – ')}
              </span>
            )}
          </div>
          {vol.description && (
            <p className="text-[0.9em] mt-0.5 leading-snug" style={{ color: textColor }}>
              {vol.description}
            </p>
          )}
        </div>
      ));
      return buildSectionBlocks('volunteer', renderHeading('Volunteer Experience'), entries);
    }

    case 'publications': {
      const items = (s.publications || []).filter((p) => p.title?.trim());
      if (!items.length) return [];
      const entries = items.map((pub, idx) => (
        <div key={`pub-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-[0.95em]" style={{ color: headingColor }}>
              {pub.title}
              {pub.venue ? <span className="font-normal" style={{ color: primaryColor }}> &bull; {pub.venue}</span> : null}
              {pub.link && (
                <a
                  href={formatExternalUrl(pub.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-[0.88em] hover:underline"
                  style={{ color: primaryColor }}
                >
                  [Link]
                </a>
              )}
            </p>
            {pub.date && <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>{pub.date}</span>}
          </div>
          {pub.description && <p className="text-[0.9em] mt-0.5 leading-snug" style={{ color: textColor }}>{pub.description}</p>}
        </div>
      ));
      return buildSectionBlocks('publications', renderHeading('Publications'), entries);
    }

    case 'coursework': {
      const items = (s.coursework || []).filter((c) => c.courseName?.trim());
      if (!items.length) return [];
      const entries = items.map((c, idx) => (
        <div key={`cw-${idx}`} className={idx > 0 ? 'mt-1.5' : ''}>
          <div className="flex items-baseline justify-between gap-3 text-[0.94em]">
            <p className="font-semibold" style={{ color: headingColor }}>
              {c.courseName}
              {c.institution ? <span className="font-normal" style={{ color: textColor }}> &mdash; {c.institution}</span> : null}
            </p>
            {c.grade && <span className="text-[0.85em] font-medium shrink-0" style={{ color: primaryColor }}>{c.grade}</span>}
          </div>
          {c.description && <p className="text-[0.89em] mt-0.5 leading-snug" style={{ color: textColor }}>{c.description}</p>}
        </div>
      ));
      return buildSectionBlocks('coursework', renderHeading('Relevant Coursework'), entries);
    }

    case 'leadership': {
      const items = (s.leadership || []).filter((l) => l.role?.trim() || l.organization?.trim());
      if (!items.length) return [];
      const entries = items.map((l, idx) => (
        <div key={`lead-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-[0.95em]" style={{ color: headingColor }}>
              {l.role}
              {l.organization ? <span className="font-normal" style={{ color: primaryColor }}> &mdash; {l.organization}</span> : null}
            </p>
            {(l.startDate || l.endDate) && (
              <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>
                {[l.startDate, l.endDate].filter(Boolean).join(' – ')}
              </span>
            )}
          </div>
          <BulletList text={l.description} color={textColor} bulletColor={primaryColor} compact={compact} />
        </div>
      ));
      return buildSectionBlocks('leadership', renderHeading('Leadership Experience'), entries);
    }

    case 'awards': {
      const items = (s.awards || []).filter((a) => a.title?.trim());
      if (!items.length) return [];
      const entries = items.map((a, idx) => (
        <div key={`aw-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-[0.95em]" style={{ color: headingColor }}>
              {a.title}
              {a.issuer ? <span className="font-normal" style={{ color: primaryColor }}> &bull; {a.issuer}</span> : null}
            </p>
            {a.date && <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>{a.date}</span>}
          </div>
          {a.description && <p className="text-[0.9em] mt-0.5 leading-snug" style={{ color: textColor }}>{a.description}</p>}
        </div>
      ));
      return buildSectionBlocks('awards', renderHeading('Awards'), entries);
    }

    case 'research': {
      const items = (s.research || []).filter((r) => r.title?.trim() || r.role?.trim());
      if (!items.length) return [];
      const entries = items.map((r, idx) => (
        <div key={`res-${idx}`} className={idx > 0 ? 'mt-2.5' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h4 className="font-bold text-[0.98em]" style={{ color: headingColor }}>{r.title}</h4>
              {(r.role || r.institution) && (
                <p className="text-[0.92em] font-medium" style={{ color: primaryColor }}>
                  {[r.role, r.institution].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
            {(r.startDate || r.endDate) && (
              <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>
                {[r.startDate, r.endDate].filter(Boolean).join(' – ')}
              </span>
            )}
          </div>
          <BulletList text={r.description} color={textColor} bulletColor={primaryColor} compact={compact} />
        </div>
      ));
      return buildSectionBlocks('research', renderHeading('Research Experience'), entries);
    }

    case 'hobbies': {
      const items = (s.hobbies || []).filter((h) => h.interest?.trim());
      if (!items.length) return [];
      const node = (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.92em]">
          {items.map((h, idx) => (
            <span key={idx} style={{ color: textColor }}>
              <strong style={{ color: headingColor }}>{h.interest}</strong>
              {h.details ? ` (${h.details})` : ''}
            </span>
          ))}
        </div>
      );
      return buildSectionBlocks('hobbies', renderHeading('Hobbies & Interests'), [node]);
    }

    case 'memberships': {
      const items = (s.memberships || []).filter((m) => m.organization?.trim());
      if (!items.length) return [];
      const entries = items.map((m, idx) => (
        <div key={`mem-${idx}`} className={`${idx > 0 ? 'mt-1.5' : ''} flex items-baseline justify-between gap-3 text-[0.93em]`}>
          <span>
            <strong style={{ color: headingColor }}>{m.organization}</strong>
            {m.role ? <span style={{ color: textColor }}> &mdash; {m.role}</span> : null}
          </span>
          {(m.startDate || m.endDate) && (
            <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>
              {[m.startDate, m.endDate].filter(Boolean).join(' – ')}
            </span>
          )}
        </div>
      ));
      return buildSectionBlocks('memberships', renderHeading('Professional Memberships'), entries);
    }

    case 'references': {
      const items = (s.references || []).filter((r) => r.name?.trim());
      if (!items.length) return [];
      const entries = items.map((r, idx) => (
        <div key={`ref-${idx}`} className={idx > 0 ? 'mt-2' : ''}>
          <p className="font-semibold text-[0.94em]" style={{ color: headingColor }}>
            {r.name}
            {r.titleOrg ? <span className="font-normal" style={{ color: textColor }}> &mdash; {r.titleOrg}</span> : null}
          </p>
          {(r.contact || r.relationship) && (
            <p className="text-[0.88em]" style={{ color: mutedColor }}>
              {[r.contact, r.relationship].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>
      ));
      return buildSectionBlocks('references', renderHeading('References'), entries);
    }

    default: {
      if (String(sectionKey).startsWith('custom-')) {
        const cs = (s.customSections || []).find((c) => c.id === sectionKey);
        const validEntries = (cs?.entries || []).filter((e) => e.title?.trim() || e.description?.trim());
        if (!cs || !cs.title?.trim() || !validEntries.length) return [];
        const entries = validEntries.map((e, idx) => (
          <div key={`${sectionKey}-item-${idx}`} className={idx > 0 ? 'mt-2.5' : ''}>
            <div className="flex items-baseline justify-between gap-3">
              <div>
                {e.title && <h4 className="font-bold text-[0.98em]" style={{ color: headingColor }}>{e.title}</h4>}
                {e.subtitle && <p className="text-[0.92em] font-medium" style={{ color: primaryColor }}>{e.subtitle}</p>}
              </div>
              {e.date && <span className="text-[0.85em] shrink-0" style={{ color: mutedColor }}>{e.date}</span>}
            </div>
            <BulletList text={e.description} color={textColor} bulletColor={primaryColor} compact={compact} />
          </div>
        ));
        return buildSectionBlocks(sectionKey, renderHeading(cs.title), entries);
      }
      return [];
    }
  }
}
