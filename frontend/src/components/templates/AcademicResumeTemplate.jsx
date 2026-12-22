import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';

const ACADEMIC_DEFAULT_ORDER = [
  'summary',
  'education',
  'experience',
  'projects',
  'internships',
  'achievements',
  'skills',
  'certifications',
  'volunteer',
  'languages',
];

export function buildAcademicResumeLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#1e3a8a';
  const headingColor = settings.headingColor || '#1e293b';
  const textColor = settings.textColor || '#1f2937';

  const header = (
    <div className="pb-3.5 mb-2 border-b-2" style={{ borderColor: primaryColor }}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-[260px]">
          <h1 className="text-[2.1em] font-bold tracking-tight leading-tight" style={{ color: headingColor }}>
            {personalInfo.fullName || 'Scholar Name'}
          </h1>
          {personalInfo.professionalTitle && (
            <p className="text-[1.02em] italic font-medium mt-0.5" style={{ color: primaryColor }}>
              {personalInfo.professionalTitle}
            </p>
          )}
        </div>
        <div className="max-w-[260px]">
          <ContactLinksRow
            personalInfo={personalInfo}
            color={textColor}
            accentColor={primaryColor}
            vertical
            showIcons
            headerStyle={settings.headerStyle || 'auto'}
          />
        </div>
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading mb-2 pb-0.5 border-b" style={{ borderColor: `${primaryColor}55` }}>
      <h3
        className="text-[1.02em] font-bold uppercase tracking-wide"
        style={{ color: primaryColor }}
      >
        {title}
      </h3>
    </div>
  );

  const visibleSections = getOrderedVisibleSections(resume, ACADEMIC_DEFAULT_ORDER);
  const blocks = visibleSections.flatMap((sectionKey) =>
    renderStandardSectionBlocks({
      sectionKey,
      resume,
      headingColor,
      primaryColor,
      textColor,
      renderHeading,
      skillStyle: 'inline',
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
