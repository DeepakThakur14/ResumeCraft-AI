import { Terminal } from 'lucide-react';
import { ContactLinksRow, getOrderedVisibleSections } from './shared/TemplateHelpers';
import { renderStandardSectionBlocks } from './shared/StandardEntries';
import { DEFAULT_SECTION_ORDER } from '../../constants/defaultResume';

export function buildSoftwareDeveloperLayout(resume) {
  const { personalInfo = {}, settings = {} } = resume;
  const primaryColor = settings.primaryColor || '#0284c7';
  const headingColor = settings.headingColor || '#0f172a';
  const textColor = settings.textColor || '#334155';

  const header = (
    <div className="pb-3.5 mb-2 border-b border-slate-200">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div
            className="flex w-fit items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 text-white text-[0.78em] font-mono mb-1.5"
            style={{ lineHeight: '14px' }}
          >
            <Terminal size={12} width={12} height={12} className="shrink-0 block" style={{ color: '#38bdf8' }} />
            <span style={{ lineHeight: '14px' }}>{personalInfo.professionalTitle || 'Software Engineer'}</span>
          </div>
          <h1 className="text-[2.2em] font-extrabold tracking-tight leading-none" style={{ color: headingColor }}>
            {personalInfo.fullName || 'Your Name'}
          </h1>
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
            className="w-18 h-18 rounded-xl object-cover border border-slate-200 shrink-0"
            style={{ width: '72px', height: '72px' }}
          />
        )}
      </div>
    </div>
  );

  const renderHeading = (title) => (
    <div className="resume-section-heading flex items-center gap-2 mb-2">
      <span className="font-mono font-bold text-[0.92em]" style={{ color: primaryColor }}>
        ##
      </span>
      <h3
        className="text-[1.02em] font-bold uppercase tracking-wide"
        style={{ color: headingColor }}
      >
        {title}
      </h3>
      <div className="flex-1 h-[1px] bg-slate-200" />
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
    })
  );

  return {
    layoutMode: 'single',
    header,
    blocks,
  };
}
