import { buildModernProfessionalLayout } from './ModernProfessionalTemplate';
import { buildAtsClassicLayout } from './AtsClassicTemplate';
import { buildAtsCleanLayout } from './AtsCleanTemplate';
import { buildSoftwareDeveloperLayout } from './SoftwareDeveloperTemplate';
import { buildFresherResumeLayout } from './FresherResumeTemplate';
import { buildDataScientistLayout } from './DataScientistTemplate';
import { buildMinimalProfessionalLayout } from './MinimalProfessionalTemplate';
import { buildExecutiveResumeLayout } from './ExecutiveResumeTemplate';
import { buildTwoColumnModernLayout } from './TwoColumnModernTemplate';
import { buildAcademicResumeLayout } from './AcademicResumeTemplate';
import { buildCreativeProfessionalLayout } from './CreativeProfessionalTemplate';

export function buildTemplateLayout(resume) {
  const slug = resume?.templateSlug || 'modern-professional';

  switch (slug) {
    case 'ats-standard':
      return buildAtsCleanLayout(resume);
    case 'ats-classic':
    case 'indian-software-developer':
      return buildAtsClassicLayout(resume);
    case 'software-developer':
    case 'java-developer':
    case 'python-developer':
    case 'full-stack-developer':
      return buildSoftwareDeveloperLayout(resume);
    case 'fresher-resume':
    case 'indian-fresher':
    case 'internship-applicant':
      return buildFresherResumeLayout(resume);
    case 'data-scientist':
      return buildDataScientistLayout(resume);
    case 'data-analyst':
    case 'aiml-engineer':
      return buildModernProfessionalLayout(resume);
    case 'minimal-professional':
      return buildMinimalProfessionalLayout(resume);
    case 'executive-resume':
      return buildExecutiveResumeLayout(resume);
    case 'two-column-modern':
      return buildTwoColumnModernLayout(resume);
    case 'academic-resume':
      return buildAcademicResumeLayout(resume);
    case 'creative-professional':
      return buildCreativeProfessionalLayout(resume);
    case 'modern-professional':
    default:
      return buildModernProfessionalLayout(resume);
  }
}
