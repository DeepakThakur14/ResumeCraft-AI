import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

/**
 * Pure ATS Standard Template:
 * - Strict single-column left-aligned layout
 * - Zero icons, zero photos, zero skill pills/badges/graphics
 * - Standard uppercase section headings & crisp dividers
 * - Selectable PDF text & monotonic top-to-bottom reading order
 */
export function buildAtsCleanLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = '#111827';
  const headingColor = settings.headingColor || '#111827';
  const textColor = settings.textColor || '#1f2937';

  const header = (
    <div className="pb-2.5 mb-2 border-b border-slate-800">
      <h1 className="text-[2.05em] font-bold tracking-tight leading-tight" style={{ color: headingColor }}>
        {personalInfo.fullName || 'Your Full Name'}
      </h1>
      {personalInfo.professionalTitle && (
        <p className="text-[1.04em] font-medium mt-0.5" style={{ color: textColor }}>
          {personalInfo.professionalTitle}
        </p>
      )}
      <div className="mt-1.5">
        <ContactLinksRow
          personalInfo={personalInfo}
          color={textColor}
          accentColor={primaryColor}
          showIcons={false}
          headerStyle={settings.headerStyle || 'auto'}
          separator="|"
        />
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading mb-1.5 pb-0.5 border-b border-slate-400">
      <h3
        className="text-[1.0em] font-bold uppercase tracking-wide"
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
      skillStyle: settings.skillsStyle && settings.skillsStyle !== 'auto' ? settings.skillsStyle : 'inline',
      plainLinks: true,
      compact: true,
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
