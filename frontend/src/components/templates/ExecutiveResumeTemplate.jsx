import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

export function buildExecutiveResumeLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#9f1239';
  const headingColor = settings.headingColor || '#18181b';
  const textColor = settings.textColor || '#3f3f46';

  const header = (
    <div className="text-center pb-4 mb-2">
      <div className="h-[3px] w-20 mx-auto mb-3 rounded-full" style={{ backgroundColor: primaryColor }} />
      <h1 className="text-[2.3em] font-bold tracking-tight leading-tight" style={{ color: headingColor }}>
        {personalInfo.fullName || 'Executive Name'}
      </h1>
      {personalInfo.professionalTitle && (
        <p
          className="text-[1.06em] font-semibold uppercase tracking-[0.14em] mt-1"
          style={{ color: primaryColor }}
        >
          {personalInfo.professionalTitle}
        </p>
      )}
      <div className="mt-3 py-2 border-y border-slate-200">
        <ContactLinksRow
          personalInfo={personalInfo}
          color={textColor}
          accentColor={primaryColor}
          showIcons
          headerStyle={settings.headerStyle || 'auto'}
          centered
        />
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading flex items-center gap-3 my-1.5">
      <span className="flex-1 h-[1px] bg-slate-300" />
      <h3
        className="text-[0.95em] font-bold uppercase tracking-[0.16em]"
        style={{ color: primaryColor }}
      >
        {title}
      </h3>
      <span className="flex-1 h-[1px] bg-slate-300" />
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
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
