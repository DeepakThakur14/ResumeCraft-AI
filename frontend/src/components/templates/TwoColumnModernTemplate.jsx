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

const SIDEBAR_KEYS = new Set(['skills', 'languages', 'certifications', 'achievements']);

export function buildTwoColumnModernLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#0f766e';
  const headingColor = settings.headingColor || '#0f172a';
  const textColor = settings.textColor || '#334155';

  const visibleSections = getOrderedVisibleSections(resume, DEFAULT_SECTION_ORDER);
  const sidebarOrder = visibleSections.filter((k) => SIDEBAR_KEYS.has(k));
  const mainOrder = visibleSections.filter((k) => !SIDEBAR_KEYS.has(k));

  const sidebarHeader = (
    <div className="mb-5">
      {personalInfo.profilePhoto && (
        <div className="mb-4 flex justify-center">
          <img
            src={personalInfo.profilePhoto}
            alt={personalInfo.fullName || 'Profile'}
            className="w-24 h-24 rounded-full object-cover border-2 border-white/80 shadow"
          />
        </div>
      )}
      <h3 className="text-[0.88em] font-bold uppercase tracking-widest text-white/80 border-b border-white/25 pb-1 mb-2.5">
        Contact
      </h3>
      <ContactLinksRow
        personalInfo={personalInfo}
        inverse
        vertical
        showIcons
        headerStyle={settings.headerStyle || 'auto'}
      />
    </div>
  );

  const sidebarHeading = (title) => (
    <h3 className="resume-section-heading text-[0.88em] font-bold uppercase tracking-widest text-white/85 border-b border-white/25 pb-1 mb-2">
      {title}
    </h3>
  );

  const sidebarBlocks = [];
  sidebarOrder.forEach((sectionKey) => {
    if (sectionKey === 'skills') {
      const populated = getPopulatedSkillCategories(resume.skills);
      const effectiveStyle = resolveSkillsStyle(settings.skillsStyle, 'pills');
      if (populated.length) {
        sidebarBlocks.push(
          ...buildSectionBlocks('side-skills', sidebarHeading('Technical Skills'), [
            <div key="sb-skills" className="space-y-2.5 text-[0.88em]">
              {populated.map((cat) => (
                <div key={cat.key}>
                  <p className="font-semibold text-white/95 mb-1 text-[0.92em]">{cat.label}</p>
                  {effectiveStyle === 'inline' ? (
                    <p className="text-white/90 text-[0.86em] leading-snug">{cat.items.join(', ')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {cat.items.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-white/15 text-white text-[0.86em] border border-white/20"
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
    } else if (sectionKey === 'languages' && resume.languages?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks('side-lang', sidebarHeading('Languages'), [
          <div key="sb-lang" className="space-y-1 text-[0.9em] text-white/95">
            {resume.languages.map((l, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span className="font-semibold">{l.language}</span>
                <span className="text-white/75 text-[0.88em]">{l.proficiency}</span>
              </div>
            ))}
          </div>,
        ])
      );
    } else if (sectionKey === 'certifications' && resume.certifications?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks(
          'side-certs',
          sidebarHeading('Certifications'),
          resume.certifications.map((cert, idx) => (
            <div key={idx} className={`${idx > 0 ? 'mt-2' : ''} text-[0.88em] text-white/95`}>
              <p className="font-semibold leading-snug">{cert.certificationName}</p>
              <p className="text-white/75 text-[0.88em]">
                {cert.issuingOrganization}
                {cert.issueDate ? ` • ${cert.issueDate}` : ''}
                {cert.credentialId ? ` • ID: ${cert.credentialId}` : ''}
              </p>
              {cert.credentialLink && (
                <a
                  href={formatExternalUrl(cert.credentialLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[0.84em] underline text-white/90"
                >
                  View Credential
                </a>
              )}
            </div>
          ))
        )
      );
    } else if (sectionKey === 'achievements' && resume.achievements?.length) {
      sidebarBlocks.push(
        ...buildSectionBlocks(
          'side-ach',
          sidebarHeading('Achievements'),
          resume.achievements.map((ach, idx) => (
            <div key={idx} className={`${idx > 0 ? 'mt-2' : ''} text-[0.88em] text-white/95`}>
              <p className="font-semibold leading-snug">{ach.title}</p>
              {ach.organization && <p className="text-white/75 text-[0.86em]">{ach.organization}</p>}
            </div>
          ))
        )
      );
    }
  });

  const mainHeader = (
    <div className="pb-3.5 mb-2 border-b-2" style={{ borderColor: `${primaryColor}30` }}>
      <h1 className="text-[2.1em] font-extrabold tracking-tight leading-tight" style={{ color: headingColor }}>
        {personalInfo.fullName || 'Your Full Name'}
      </h1>
      {personalInfo.professionalTitle && (
        <p className="text-[1.08em] font-semibold mt-0.5" style={{ color: primaryColor }}>
          {personalInfo.professionalTitle}
        </p>
      )}
    </div>
  );

  const renderMainHeading = (title) => (
    <div className="resume-section-heading mb-2 pb-1 border-b" style={{ borderColor: `${primaryColor}35` }}>
      <h3 className="text-[1.0em] font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
        {title}
      </h3>
    </div>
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

  return {
    layoutMode: 'two-column',
    sidebarPosition: 'left',
    sidebarWidthPercent: 33,
    sidebarStyle: {
      backgroundColor: primaryColor,
      color: '#ffffff',
    },
    sidebarHeader,
    sidebarBlocks,
    mainHeader,
    mainBlocks,
  };
}
