import {
  ContactLinksRow,
  getOrderedVisibleSections,
  getPopulatedSkillCategories,
  buildSectionBlocks,
  resolveSkillsStyle,
} from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';
import { formatExternalUrl } from '../../utils/resumeHelpers';

const RIGHT_RAIL_KEYS = new Set(['skills', 'certifications', 'achievements', 'languages']);

export function buildCreativeProfessionalLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#7c3aed';
  const headingColor = settings.headingColor || '#1e1b4b';
  const textColor = settings.textColor || '#334155';

  const visibleSections = getOrderedVisibleSections(resume, DEFAULT_SECTION_ORDER);
  const rightOrder = visibleSections.filter((k) => RIGHT_RAIL_KEYS.has(k));
  const mainOrder = visibleSections.filter((k) => !RIGHT_RAIL_KEYS.has(k));

  const mainHeader = (
    <div
      className="rounded-xl p-4 mb-2 text-white"
      style={{
        backgroundColor: primaryColor,
      }}
    >
      <h1 className="text-[2.15em] font-extrabold tracking-tight leading-tight text-white">
        {personalInfo.fullName || 'Creative Name'}
      </h1>
      {personalInfo.professionalTitle && (
        <p className="text-[1.06em] font-medium text-white/90 mt-0.5">
          {personalInfo.professionalTitle}
        </p>
      )}
    </div>
  );

  const sidebarHeader = (
    <div
      className="rounded-xl p-3.5 mb-3 border"
      style={{ backgroundColor: `${primaryColor}0c`, borderColor: `${primaryColor}25` }}
    >
      {personalInfo.profilePhoto && (
        <div className="mb-3 flex justify-center">
          <img
            src={personalInfo.profilePhoto}
            alt={personalInfo.fullName || 'Profile'}
            className="w-20 h-20 rounded-xl object-cover border-2"
            style={{ borderColor: primaryColor }}
          />
        </div>
      )}
      <h3
        className="text-[0.86em] font-bold uppercase tracking-wider mb-2"
        style={{ color: primaryColor }}
      >
        Connect
      </h3>
      <ContactLinksRow
        personalInfo={personalInfo}
        color={textColor}
        accentColor={primaryColor}
        vertical
        showIcons
        headerStyle={settings.headerStyle || 'auto'}
      />
    </div>
  );

  const renderMainHeading = (title) => (
    <div className="resume-section-heading flex items-center gap-2 mb-2">
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: primaryColor }} />
      <h3 className="text-[1.02em] font-bold uppercase tracking-wider" style={{ color: headingColor }}>
        {title}
      </h3>
    </div>
  );

  const renderRailHeading = (title) => (
    <h3
      className="resume-section-heading text-[0.88em] font-bold uppercase tracking-wider pb-1 mb-2 border-b-2"
      style={{ color: primaryColor, borderColor: `${primaryColor}45` }}
    >
      {title}
    </h3>
  );

  const mainBlocks = mainOrder.flatMap((sectionKey) =>
    renderStandardSectionBlocks({
      sectionKey,
      resume,
      headingColor,
      primaryColor,
      textColor,
      renderHeading: renderMainHeading,
      skillStyle: 'pills',
    })
  );

  const sidebarBlocks = [];
  rightOrder.forEach((sectionKey) => {
    if (sectionKey === 'skills') {
      const populated = getPopulatedSkillCategories(resume.skills);
      const effectiveStyle = resolveSkillsStyle(settings.skillsStyle, 'pills');
      if (populated.length) {
        sidebarBlocks.push(
          ...buildSectionBlocks('cr-skills', renderRailHeading('Expertise & Tools'), [
            <div key="cr-sk" className="space-y-2 text-[0.88em]">
              {populated.map((cat) => (
                <div key={cat.key}>
                  <p className="font-semibold mb-1" style={{ color: headingColor }}>
                    {cat.label}
                  </p>
                  {effectiveStyle === 'inline' ? (
                    <p className="text-[0.86em] leading-snug" style={{ color: textColor }}>
                      {cat.items.join(', ')}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {cat.items.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-[0.86em] font-medium"
                          style={{
                            backgroundColor: `${primaryColor}14`,
                            color: headingColor,
                          }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>,
          ])
        );
      }
    } else if (sectionKey === 'certifications' && resume.certifications?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks(
          'cr-certs',
          renderRailHeading('Certifications'),
          resume.certifications.map((cert, idx) => (
            <div key={idx} className={`${idx > 0 ? 'mt-2' : ''} text-[0.88em]`}>
              <p className="font-semibold" style={{ color: headingColor }}>
                {cert.certificationName}
              </p>
              <p style={{ color: textColor }}>
                {cert.issuingOrganization}
                {cert.issueDate ? ` • ${cert.issueDate}` : ''}
                {cert.credentialId ? ` • ID: ${cert.credentialId}` : ''}
              </p>
              {cert.credentialLink && (
                <a
                  href={formatExternalUrl(cert.credentialLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[0.85em] hover:underline"
                  style={{ color: primaryColor }}
                >
                  Credential
                </a>
              )}
            </div>
          ))
        )
      );
    } else if (sectionKey === 'achievements' && resume.achievements?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks(
          'cr-ach',
          renderRailHeading('Honors & Awards'),
          resume.achievements.map((ach, idx) => (
            <div key={idx} className={`${idx > 0 ? 'mt-2' : ''} text-[0.88em]`}>
              <p className="font-semibold" style={{ color: headingColor }}>
                {ach.title}
              </p>
              {ach.organization && <p style={{ color: primaryColor }}>{ach.organization}</p>}
              {ach.description && <p className="text-[0.9em] mt-0.5" style={{ color: textColor }}>{ach.description}</p>}
            </div>
          ))
        )
      );
    } else if (sectionKey === 'languages' && resume.languages?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks('cr-lang', renderRailHeading('Languages'), [
          <div key="cr-l" className="space-y-1 text-[0.88em]">
            {resume.languages.map((l, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="font-semibold" style={{ color: headingColor }}>
                  {l.language}
                </span>
                <span style={{ color: textColor }}>{l.proficiency}</span>
              </div>
            ))}
          </div>,
        ])
      );
    }
  });

  return {
    layoutMode: 'two-column',
    sidebarPosition: 'right',
    sidebarWidthPercent: 35,
    sidebarStyle: {
      backgroundColor: '#f8fafc',
      color: textColor,
      borderLeft: `1px solid ${primaryColor}20`,
    },
    sidebarHeader,
    sidebarBlocks,
    mainHeader,
    mainBlocks,
  };
}
