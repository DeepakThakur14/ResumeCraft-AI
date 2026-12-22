import { ContactLinksRow, getOrderedVisibleSections, buildSectionBlocks } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';

const FRESHER_DEFAULT_ORDER = [
  'summary',
  'education',
  'internships',
  'projects',
  'skills',
  'achievements',
  'certifications',
  'volunteer',
  'languages',
  'experience',
];

export function buildFresherResumeLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#0d9488';
  const headingColor = settings.headingColor || '#0f172a';
  const textColor = settings.textColor || '#334155';

  const header = (
    <div className="pb-3 mb-2 border-b-2" style={{ borderColor: `${primaryColor}35` }}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-[2.1em] font-bold tracking-tight leading-tight" style={{ color: headingColor }}>
            {personalInfo.fullName || 'Your Full Name'}
          </h1>
          {personalInfo.professionalTitle && (
            <p className="text-[1.05em] font-semibold mt-0.5" style={{ color: primaryColor }}>
              {personalInfo.professionalTitle}
            </p>
          )}
          <div className="mt-2.5">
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
            className="w-20 h-20 rounded-2xl object-cover border-2 shrink-0"
            style={{ borderColor: primaryColor }}
          />
        )}
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading flex items-center gap-2 mb-2">
      <span className="w-2 h-5 rounded-sm shrink-0" style={{ backgroundColor: primaryColor }} />
      <h3 className="text-[1.02em] font-bold uppercase tracking-wide" style={{ color: headingColor }}>
        {title}
      </h3>
    </div>
  );

  const visibleSections = getOrderedVisibleSections(resume, FRESHER_DEFAULT_ORDER);
  const blocks = visibleSections.flatMap((sectionKey) => {
    if (sectionKey === 'summary') {
      const obj = resume.summary?.careerObjective?.trim() || resume.summary?.professionalSummary?.trim();
      if (!obj) return [];
      return buildSectionBlocks('summary', renderHeading('Career Objective'), [
        <div
          key="fresher-obj"
          className="rounded-lg px-3.5 py-2.5 text-[0.95em] leading-relaxed border"
          style={{
            backgroundColor: `${primaryColor}09`,
            borderColor: `${primaryColor}28`,
            color: textColor,
          }}
        >
          {obj}
        </div>,
      ]);
    }
    return renderStandardSectionBlocks({
      sectionKey,
      resume,
      headingColor,
      primaryColor,
      textColor,
      renderHeading,
      skillStyle: 'pills',
    });
  });

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
