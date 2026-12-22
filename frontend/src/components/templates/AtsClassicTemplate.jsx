import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

export function buildAtsClassicLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#111827';
  const headingColor = settings.headingColor || '#111827';
  const textColor = settings.textColor || '#1f2937';

  const header = (
    <div className="text-center pb-3 mb-2 border-b-2" style={{ borderColor: headingColor }}>
      <h1 className="text-[2.1em] font-bold tracking-wide uppercase leading-tight" style={{ color: headingColor }}>
        {personalInfo.fullName || 'YOUR FULL NAME'}
      </h1>
      {personalInfo.professionalTitle && (
        <p className="text-[1.05em] font-medium mt-0.5" style={{ color: textColor }}>
          {personalInfo.professionalTitle}
        </p>
      )}
      <div className="mt-2">
        <ContactLinksRow
          personalInfo={personalInfo}
          color={textColor}
          accentColor={primaryColor}
          showIcons={false}
          headerStyle={settings.headerStyle || 'auto'}
          centered
          separator="|"
        />
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading mb-1.5 pb-0.5 border-b" style={{ borderColor: headingColor }}>
      <h3
        className="text-[1.0em] font-bold uppercase tracking-wider"
        style={{ color: headingColor }}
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
      skillStyle: 'inline',
      compact: true,
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
