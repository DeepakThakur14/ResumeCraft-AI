import {
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Globe,
  ExternalLink,
  Link2,
} from 'lucide-react';
import {
  displayUrlLabel,
  formatExternalUrl,
  splitLines,
} from '../../../utils/resumeHelpers';

import { TECHNICAL_SKILL_CATEGORIES } from '../../../constants/defaultResume.js';

/**
 * Official LeetCode SVG brand logo (#FFA116 orange), padded consistently with 24x24 Lucide icons.
 */
export function LeetCodeIcon({ size = 13, width, height, className = 'shrink-0 block', style = {} }) {
  const px = width || height || size || 13;
  return (
    <svg
      role="img"
      viewBox="-1.5 -1.5 27 27"
      width={px}
      height={px}
      fill="#FFA116"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: `${px}px`,
        height: `${px}px`,
        flexShrink: 0,
        verticalAlign: 'middle',
        ...style,
      }}
    >
      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
    </svg>
  );
}

export const SKILL_CATEGORIES = [
  ...TECHNICAL_SKILL_CATEGORIES,
  { key: 'softSkills', label: 'Soft Skills' },
];

export function getPopulatedSkillCategories(skills = {}) {
  const std = SKILL_CATEGORIES
    .filter((cat) => Array.isArray(skills?.[cat.key]) && skills[cat.key].length > 0)
    .map((cat) => ({
      key: cat.key,
      label: cat.label,
      items: skills[cat.key],
    }));

  const custom = Array.isArray(skills?.customCategories)
    ? skills.customCategories
        .filter((cc) => cc && cc.label?.trim() && Array.isArray(cc.items) && cc.items.length > 0)
        .map((cc, idx) => ({
          key: cc.id || `custom-skill-${idx}`,
          label: cc.label.trim(),
          items: cc.items,
        }))
    : [];

  return [...std, ...custom];
}

export function resolveHeaderIcons(headerStyle = 'auto', templateDefault = true) {
  if (headerStyle === 'plain') return false;
  if (headerStyle === 'icons') return true;
  return templateDefault;
}

export function resolveSkillsStyle(skillsStyle = 'auto', templateDefault = 'pills') {
  if (skillsStyle && skillsStyle !== 'auto') return skillsStyle;
  return templateDefault;
}

export function hasSkills(skills = {}) {
  return getPopulatedSkillCategories(skills).length > 0;
}

export function hasNonEmptyEntry(arr = []) {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  return arr.some((item) =>
    Object.values(item || {}).some((v) => String(v ?? '').trim().length > 0)
  );
}

export function getVisibleExperienceEntries(experience = []) {
  if (!Array.isArray(experience)) return [];
  return experience.filter((exp) => {
    if (!exp || exp.hidden) return false;
    return Boolean(
      exp.jobTitle?.trim() ||
        exp.company?.trim() ||
        exp.responsibilities?.trim() ||
        exp.achievements?.trim() ||
        exp.technologiesUsed?.trim()
    );
  });
}

export function isSectionVisible(resume, sectionKey) {
  const hidden = resume?.settings?.hiddenSections || [];
  if (hidden.includes(sectionKey)) return false;

  if (String(sectionKey).startsWith('custom-')) {
    const cs = (resume?.customSections || []).find((c) => c.id === sectionKey);
    if (!cs || !cs.title?.trim()) return false;
    return hasNonEmptyEntry(cs.entries);
  }

  switch (sectionKey) {
    case 'summary':
      return Boolean(
        resume?.summary?.professionalSummary?.trim() || resume?.summary?.careerObjective?.trim()
      );
    case 'education':
      return hasNonEmptyEntry(resume?.education);
    case 'skills':
      return hasSkills(resume?.skills);
    case 'experience':
      return getVisibleExperienceEntries(resume?.experience).length > 0;
    case 'projects':
      return hasNonEmptyEntry(resume?.projects);
    case 'certifications':
      return hasNonEmptyEntry(resume?.certifications);
    case 'achievements':
      return hasNonEmptyEntry(resume?.achievements);
    case 'internships':
      return hasNonEmptyEntry(resume?.internships);
    case 'languages':
      return hasNonEmptyEntry(resume?.languages);
    case 'volunteer':
      return hasNonEmptyEntry(resume?.volunteer);
    case 'publications':
      return hasNonEmptyEntry(resume?.publications);
    case 'coursework':
      return hasNonEmptyEntry(resume?.coursework);
    case 'leadership':
      return hasNonEmptyEntry(resume?.leadership);
    case 'awards':
      return hasNonEmptyEntry(resume?.awards);
    case 'research':
      return hasNonEmptyEntry(resume?.research);
    case 'hobbies':
      return hasNonEmptyEntry(resume?.hobbies);
    case 'memberships':
      return hasNonEmptyEntry(resume?.memberships);
    case 'references':
      return hasNonEmptyEntry(resume?.references);
    default:
      return false;
  }
}

export function getOrderedVisibleSections(resume, defaultOrder) {
  const customIds = (resume?.customSections || []).map((c) => c.id).filter(Boolean);
  const baseOrder =
    Array.isArray(resume?.settings?.sectionOrder) && resume.settings.sectionOrder.length > 0
      ? resume.settings.sectionOrder
      : defaultOrder;
  const fullOrder = [
    ...baseOrder,
    ...defaultOrder.filter((k) => !baseOrder.includes(k)),
    ...customIds.filter((k) => !baseOrder.includes(k)),
  ];
  return fullOrder.filter((key) => isSectionVisible(resume, key));
}

export function ContactLinksRow({
  personalInfo = {},
  color = '#334155',
  accentColor = '#2563eb',
  showIcons = true,
  headerStyle = 'auto',
  centered = false,
  separator = null,
  vertical = false,
  inverse = false,
}) {
  const effectiveShowIcons = resolveHeaderIcons(headerStyle, showIcons);
  const effectiveSeparator =
    !effectiveShowIcons && !vertical ? separator || '|' : separator;
  const items = [];
  if (personalInfo.email) {
    items.push({
      key: 'email',
      icon: Mail,
      label: personalInfo.email,
      href: `mailto:${personalInfo.email}`,
    });
  }
  if (personalInfo.phone) {
    items.push({
      key: 'phone',
      icon: Phone,
      label: personalInfo.phone,
      href: `tel:${personalInfo.phone.replace(/\s+/g, '')}`,
    });
  }
  if (personalInfo.location) {
    items.push({
      key: 'location',
      icon: MapPin,
      label: personalInfo.location,
      href: null,
    });
  }
  if (personalInfo.linkedin) {
    items.push({
      key: 'linkedin',
      icon: Linkedin,
      label: displayUrlLabel(personalInfo.linkedin),
      href: formatExternalUrl(personalInfo.linkedin),
    });
  }
  if (personalInfo.github) {
    items.push({
      key: 'github',
      icon: Github,
      label: displayUrlLabel(personalInfo.github),
      href: formatExternalUrl(personalInfo.github),
    });
  }
  if (personalInfo.leetcode?.trim()) {
    items.push({
      key: 'leetcode',
      icon: LeetCodeIcon,
      label: displayUrlLabel(personalInfo.leetcode),
      href: formatExternalUrl(personalInfo.leetcode),
      tooltip: 'LeetCode Profile',
      isBrandLink: true,
    });
  }
  if (personalInfo.portfolio?.trim()) {
    items.push({
      key: 'portfolio',
      icon: Globe,
      label: displayUrlLabel(personalInfo.portfolio),
      href: formatExternalUrl(personalInfo.portfolio),
    });
  }
  if (Array.isArray(personalInfo.additionalFields)) {
    personalInfo.additionalFields.forEach((field, idx) => {
      if (field?.hidden) return;
      const val = String(field?.value || '').trim();
      if (!val) return;
      const looksLikeUrl =
        Boolean(field.isUrl) ||
        /^https?:\/\//i.test(val) ||
        /^www\./i.test(val) ||
        /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(val);
      items.push({
        key: field.id || `add-${idx}`,
        icon: Link2,
        label: looksLikeUrl
          ? `${field.label ? `${field.label}: ` : ''}${displayUrlLabel(val)}`
          : `${field.label ? `${field.label}: ` : ''}${val}`,
        href: looksLikeUrl ? formatExternalUrl(val) : null,
      });
    });
  }

  if (items.length === 0) return null;

  return (
    <div
      data-contact-row="true"
      className={`resume-contact-row ${
        vertical ? 'resume-contact-row-vertical' : ''
      } ${centered && !vertical ? 'resume-contact-row-centered' : ''}`}
      style={{
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        flexWrap: vertical ? 'nowrap' : 'wrap',
        alignItems: vertical ? 'flex-start' : 'center',
        justifyContent: centered && !vertical ? 'center' : 'flex-start',
        columnGap: vertical ? '0px' : effectiveSeparator ? '0px' : '14px',
        rowGap: vertical ? '6px' : '6px',
        color: inverse ? '#f8fafc' : color,
        fontSize: '0.88em',
        lineHeight: 1.25,
      }}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const iconColor = item.isBrandLink
          ? undefined
          : inverse
            ? '#e2e8f0'
            : accentColor;

        const iconBox = effectiveShowIcons ? (
          <span
            data-contact-icon="true"
            className="resume-contact-icon"
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              width: '1.05em',
              minWidth: '1.05em',
              height: '1.05em',
              flex: '0 0 1.05em',
              lineHeight: 0,
            }}
          >
            <Icon
              width="1.05em"
              height="1.05em"
              strokeWidth={1.9}
              style={{
                display: 'block',
                width: '100%',
                height: '100%',
                flexShrink: 0,
                verticalAlign: 'middle',
                ...(iconColor ? { color: iconColor } : {}),
              }}
            />
          </span>
        ) : null;

        const textSpan = (
          <span
            data-contact-text="true"
            className="resume-contact-text"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              lineHeight: 1.25,
              margin: 0,
              padding: 0,
              whiteSpace: vertical ? 'normal' : 'nowrap',
              overflowWrap: vertical ? 'anywhere' : 'normal',
            }}
          >
            {item.label}
          </span>
        );

        const itemBoxStyle = {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          lineHeight: 1.25,
          whiteSpace: vertical ? 'normal' : 'nowrap',
          maxWidth: '100%',
          minWidth: 0,
          color: 'inherit',
          textDecoration: 'none',
          verticalAlign: 'middle',
        };

        const contentNode = item.href ? (
          <a
            data-contact-item="true"
            href={item.href}
            target={item.href.startsWith('http') || item.isBrandLink ? '_blank' : undefined}
            rel="noopener noreferrer"
            title={item.tooltip}
            aria-label={item.tooltip ? `${item.tooltip}: ${item.label}` : undefined}
            className="resume-contact-item hover:underline"
            style={itemBoxStyle}
          >
            {iconBox}
            {textSpan}
          </a>
        ) : (
          <span
            data-contact-item="true"
            className="resume-contact-item"
            style={itemBoxStyle}
          >
            {iconBox}
            {textSpan}
          </span>
        );

        if (effectiveSeparator && !vertical) {
          return (
            <span
              key={item.key}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                lineHeight: 1.25,
                whiteSpace: 'nowrap',
              }}
            >
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  style={{
                    opacity: 0.45,
                    marginLeft: '9px',
                    marginRight: '9px',
                    lineHeight: 1.25,
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  {effectiveSeparator}
                </span>
              )}
              {contentNode}
            </span>
          );
        }

        return (
          <span
            key={item.key}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              maxWidth: '100%',
              minWidth: 0,
              lineHeight: 1.25,
            }}
          >
            {contentNode}
          </span>
        );
      })}
    </div>
  );
}

export function BulletList({ text, color, bulletColor, compact = false }) {
  const lines = splitLines(text);
  if (lines.length === 0) return null;
  return (
    <ul
      className={`list-disc pl-4 ${compact ? 'space-y-0.5 mt-1' : 'space-y-1 mt-1.5'}`}
      style={{ color }}
    >
      {lines.map((line, i) => (
        <li key={i} className="leading-snug" style={{ markerColor: bulletColor }}>
          {line}
        </li>
      ))}
    </ul>
  );
}

export function ProjectExternalLinks({ project, accentColor, plainLinks = false }) {
  if (!project.githubLink && !project.liveDemoLink) return null;
  return (
    <span
      className="inline-flex items-center gap-2.5 text-[0.86em] font-medium resume-project-links"
      style={{ lineHeight: 1.25 }}
    >
      {project.githubLink && (
        <a
          href={formatExternalUrl(project.githubLink)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:underline"
          style={{ color: accentColor, lineHeight: 1.25, display: 'inline-flex', alignItems: 'center' }}
        >
          {!plainLinks && (
            <span
              className="resume-project-link-icon"
              aria-hidden="true"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '1.05em', height: '1.05em', flex: '0 0 1.05em', lineHeight: 0 }}
            >
              <Github style={{ display: 'block', width: '100%', height: '100%', flexShrink: 0 }} />
            </span>
          )}
          <span className="resume-project-link-text" style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1.25 }}>
            {plainLinks ? `[GitHub: ${displayUrlLabel(project.githubLink)}]` : 'GitHub'}
          </span>
        </a>
      )}
      {project.liveDemoLink && (
        <a
          href={formatExternalUrl(project.liveDemoLink)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:underline"
          style={{ color: accentColor, lineHeight: 1.25, display: 'inline-flex', alignItems: 'center' }}
        >
          {!plainLinks && (
            <span
              className="resume-project-link-icon"
              aria-hidden="true"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '1.05em', height: '1.05em', flex: '0 0 1.05em', lineHeight: 0 }}
            >
              <ExternalLink style={{ display: 'block', width: '100%', height: '100%', flexShrink: 0 }} />
            </span>
          )}
          <span className="resume-project-link-text" style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1.25 }}>
            {plainLinks ? `[Live Demo: ${displayUrlLabel(project.liveDemoLink)}]` : 'Live Demo'}
          </span>
        </a>
      )}
    </span>
  );
}

/**
 * Helper to create atomic paginated blocks where a section heading stays attached
 * to its first item so headings are never orphaned at page bottom.
 */
export function buildSectionBlocks(sectionKey, headingNode, entryNodes = []) {
  if (!entryNodes || entryNodes.length === 0) return [];
  const blocks = [];
  blocks.push({
    id: `${sectionKey}-0`,
    node: (
      <div className="resume-entry">
        {headingNode}
        {entryNodes[0]}
      </div>
    ),
  });
  for (let i = 1; i < entryNodes.length; i += 1) {
    blocks.push({
      id: `${sectionKey}-${i}`,
      node: <div className="resume-entry">{entryNodes[i]}</div>,
    });
  }
  return blocks;
}
