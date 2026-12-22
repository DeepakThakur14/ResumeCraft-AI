import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

export function buildModernProfessionalLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#2563eb';
  const headingColor = settings.headingColor || '#0f172a';
  const textColor = settings.textColor || '#334155';

  const header = (
    <div
      className="rounded-lg p-5 mb-2 border-l-4"
      style={{
        backgroundColor: `${primaryColor}0d`,
        borderLeftColor: primaryColor,
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-[2.15em] font-extrabold tracking-tight leading-tight" style={{ color: headingColor }}>
            {personalInfo.fullName || 'Your Full Name'}
          </h1>
          {personalInfo.professionalTitle && (
            <p className="text-[1.15em] font-semibold mt-0.5" style={{ color: primaryColor }}>
              {personalInfo.professionalTitle}
            </p>
          )}
          <div className="mt-3">
            <ContactLinksRow
              personalInfo={personalInfo}
              color={textColor}
              accentColor={primaryColor}
              showIcons
              headerStyle={settings.headerStyle || 'auto'}
            />
          </div>
        </div>
        {personalInfo.profilePhoto && (
          <img
            src={personalInfo.profilePhoto}
            alt={personalInfo.fullName || 'Profile'}
            className="w-20 h-20 rounded-full object-cover border-2 shrink-0"
            style={{ borderColor: primaryColor }}
          />
        )}
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading mb-2 pb-1 border-b-2" style={{ borderColor: primaryColor }}>
      <h3
        className="text-[1.02em] font-bold uppercase tracking-wider"
        style={{ color: primaryColor }}
      >
        {title}
      </h3>
    </div>
  );

  const visibleSections = getOrderedVisibleSections(resume, DEFAULT_SECTION_ORDER);
  const blocks = visibleSections.flatMap((sectionKey) =>
    renderStandardSectionBlocks({
      sectionKey,
      resume,
      headingColor,
      primaryColor,
      textColor,
      renderHeading,
      skillStyle: 'pills',
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
