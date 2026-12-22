import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

export function buildDataScientistLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#4f46e5';
  const headingColor = settings.headingColor || '#1e1b4b';
  const textColor = settings.textColor || '#334155';

  const header = (
    <div
      className="rounded-xl p-5 mb-2 text-white"
      style={{ backgroundColor: primaryColor }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-[2.1em] font-bold tracking-tight leading-tight text-white">
            {personalInfo.fullName || 'Your Full Name'}
          </h1>
          {personalInfo.professionalTitle && (
            <p className="text-[1.08em] font-medium text-white/90 mt-0.5">
              {personalInfo.professionalTitle}
            </p>
          )}
          <div className="mt-3">
            <ContactLinksRow
              personalInfo={personalInfo}
              inverse
              showIcons
              headerStyle={settings.headerStyle || 'auto'}
            />
          </div>
        </div>
        {personalInfo.profilePhoto && (
          <img
            src={personalInfo.profilePhoto}
            alt={personalInfo.fullName || 'Profile'}
            className="w-20 h-20 rounded-xl object-cover border-2 border-white/60 shrink-0"
          />
        )}
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading mb-2 flex items-center gap-2.5">
      <h3
        className="text-[1.02em] font-bold uppercase tracking-wider"
        style={{ color: primaryColor }}
      >
        {title}
      </h3>
      <span className="flex-1 h-[1.5px]" style={{ backgroundColor: `${primaryColor}30` }} />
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
      skillStyle: 'grid',
      timelineBorder: true,
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
