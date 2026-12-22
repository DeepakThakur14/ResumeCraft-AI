export const SECTION_CONFIGS = {
  education: {
    title: 'Education',
    subtitle: 'Add qualifications, institutions, years, and optional CGPA / Percentage.',
    emptyItem: {
      degree: '',
      institution: '',
      startDate: '',
      endDate: '',
      currentlyPursuing: false,
      showScore: false,
      gradingScale: '10.0',
      cgpa: '',
    },
    getSummaryTitle: (item) => item.degree || item.institution,
    getSummarySubtitle: (item) =>
      [
        item.institution,
        [item.startDate, item.endDate].filter(Boolean).join('–'),
        (item.showScore !== undefined ? Boolean(item.showScore) : Boolean(item.cgpa?.trim())) &&
        item.cgpa?.trim()
          ? item.cgpa.trim()
          : '',
      ]
        .filter(Boolean)
        .join(' • '),
    fields: [
      { key: 'degree', label: 'Qualification / Degree *', placeholder: 'B.Tech in Computer Science & Engineering', required: true, fullWidth: true },
      { key: 'institution', label: 'Institution Name *', placeholder: 'XYZ University', required: true, fullWidth: true },
      { key: 'startDate', label: 'Start Year', placeholder: '2024' },
      { key: 'endDate', label: 'End Year / Expected Graduation', placeholder: '2028 or Present' },
      {
        key: 'gradingScale',
        label: 'Grading Scale',
        type: 'select',
        options: ['10.0', '4.0', 'percentage'],
      },
      { key: 'cgpa', label: 'CGPA / Percentage (Optional)', placeholder: '8.9 / 10' },
    ],
  },

  experience: {
    title: 'Work Experience',
    subtitle: 'Optional for students and freshers. Include full-time, part-time, contract, or freelance roles.',
    emptyItem: {
      jobTitle: '',
      company: '',
      employmentType: 'Full-time',
      location: '',
      startDate: '',
      endDate: '',
      currentlyWorking: false,
      responsibilities: '',
      achievements: '',
      technologiesUsed: '',
      hidden: false,
    },
    getSummaryTitle: (item) =>
      [item.jobTitle, item.company].filter(Boolean).join(' at '),
    getSummarySubtitle: (item) =>
      [
        item.employmentType,
        item.location,
        [item.startDate, item.currentlyWorking ? 'Present' : item.endDate].filter(Boolean).join(' – '),
      ]
        .filter(Boolean)
        .join(' • '),
    fields: [
      { key: 'jobTitle', label: 'Job Title *', placeholder: 'Software Engineer', required: true },
      { key: 'company', label: 'Company Name *', placeholder: 'NexaCloud Systems', required: true },
      {
        key: 'employmentType',
        label: 'Employment Type',
        type: 'select',
        options: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'],
      },
      { key: 'location', label: 'Location (Optional)', placeholder: 'Bengaluru, India or Remote' },
      { key: 'startDate', label: 'Start Date', placeholder: 'Jul 2022' },
      { key: 'endDate', label: 'End Date', placeholder: 'Present' },
      {
        key: 'responsibilities',
        label: 'Responsibilities',
        type: 'textarea',
        rows: 3,
        placeholder: 'Built RESTful APIs in Express.js...\nOptimized MySQL queries...',
        fullWidth: true,
        aiAssist: true,
      },
      {
        key: 'achievements',
        label: 'Key Achievements',
        type: 'textarea',
        rows: 3,
        placeholder: 'Reduced p95 latency by 42%...\nAutomated CI/CD test coverage...',
        fullWidth: true,
        aiAssist: true,
      },
      {
        key: 'technologiesUsed',
        label: 'Technologies Used',
        placeholder: 'React, Node.js, PostgreSQL, Docker',
        fullWidth: true,
      },
    ],
  },

  projects: {
    title: 'Projects',
    subtitle: 'Showcase technical, research, or product projects.',
    emptyItem: {
      projectName: '',
      projectRole: '',
      technologiesUsed: '',
      projectDescription: '',
      measurableImpact: '',
      githubLink: '',
      liveDemoLink: '',
    },
    getSummaryTitle: (item) => item.projectName,
    getSummarySubtitle: (item) =>
      [item.projectRole, item.technologiesUsed].filter(Boolean).join(' • '),
    fields: [
      { key: 'projectName', label: 'Project Name *', placeholder: 'ResumeCraft AI', required: true },
      { key: 'projectRole', label: 'Project Role', placeholder: 'Full Stack Developer' },
      {
        key: 'technologiesUsed',
        label: 'Technologies Used',
        placeholder: 'React, Node.js, Express, MySQL, Tailwind CSS',
        fullWidth: true,
      },
      {
        key: 'projectDescription',
        label: 'Project Description (One bullet per line)',
        type: 'textarea',
        rows: 4,
        placeholder: 'Built a real-time split-screen resume editor with PDF export...\nImplemented deterministic ATS validation checks...',
        fullWidth: true,
        aiAssist: true,
      },
      {
        key: 'measurableImpact',
        label: 'Measurable Impact (Optional — enter only real verified metrics)',
        placeholder: 'e.g. Reduced PDF formatting issues by 90% across 300+ test exports',
        fullWidth: true,
      },
      { key: 'githubLink', label: 'GitHub Link', type: 'url', placeholder: 'https://github.com/username/repo' },
      { key: 'liveDemoLink', label: 'Live Demo Link', type: 'url', placeholder: 'https://myproject.vercel.app' },
    ],
  },

  certifications: {
    title: 'Certifications',
    subtitle: 'Add professional licenses, cloud certifications, and courses.',
    emptyItem: {
      certificationName: '',
      issuingOrganization: '',
      issueDate: '',
      credentialId: '',
      credentialLink: '',
    },
    getSummaryTitle: (item) => item.certificationName,
    getSummarySubtitle: (item) =>
      [item.issuingOrganization, item.issueDate, item.credentialId ? `ID: ${item.credentialId}` : '']
        .filter(Boolean)
        .join(' • '),
    fields: [
      { key: 'certificationName', label: 'Certification Name *', placeholder: 'AWS Certified Developer', required: true, fullWidth: true },
      { key: 'issuingOrganization', label: 'Issuing Organization', placeholder: 'Amazon Web Services' },
      { key: 'issueDate', label: 'Issue Date (e.g. Aug 2024)', placeholder: 'Aug 2024', formatMonthYearOnBlur: true },
      { key: 'credentialId', label: 'Credential ID (Optional)', placeholder: 'e.g. AWS-DEV-94821' },
      { key: 'credentialLink', label: 'Credential URL (Optional)', type: 'url', placeholder: 'https://credly.com/...' },
    ],
  },

  achievements: {
    title: 'Achievements',
    subtitle: 'Hackathons, scholarships, rankings, or awards.',
    emptyItem: {
      title: '',
      organization: '',
      date: '',
      description: '',
    },
    getSummaryTitle: (item) => item.title,
    getSummarySubtitle: (item) =>
      [item.organization, item.date].filter(Boolean).join(' • '),
    fields: [
      { key: 'title', label: 'Achievement Title *', placeholder: '1st Place — National Hackathon', required: true, fullWidth: true },
      { key: 'organization', label: 'Organization / Event', placeholder: 'Smart India Hackathon' },
      { key: 'date', label: 'Date / Year', placeholder: '2024' },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        rows: 2,
        placeholder: 'Brief details or impact...',
        fullWidth: true,
      },
    ],
  },

  internships: {
    title: 'Internships',
    subtitle: 'Highlight industry internships or summer fellowships.',
    emptyItem: {
      company: '',
      role: '',
      location: '',
      startDate: '',
      endDate: '',
      description: '',
    },
    getSummaryTitle: (item) => [item.role, item.company].filter(Boolean).join(' at '),
    getSummarySubtitle: (item) =>
      [item.location, [item.startDate, item.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' • '),
    fields: [
      { key: 'role', label: 'Internship Role *', placeholder: 'Software Engineering Intern', required: true },
      { key: 'company', label: 'Company *', placeholder: 'ZestPay Digital', required: true },
      { key: 'location', label: 'Location', placeholder: 'Remote / Bengaluru' },
      { key: 'startDate', label: 'Start Date', placeholder: 'May 2024' },
      { key: 'endDate', label: 'End Date', placeholder: 'Jul 2024' },
      {
        key: 'description',
        label: 'Key Contributions (One bullet per line)',
        type: 'textarea',
        rows: 3,
        placeholder: 'Implemented analytics dashboard endpoints...',
        fullWidth: true,
        aiAssist: true,
      },
    ],
  },

  languages: {
    title: 'Languages',
    subtitle: 'List spoken and written languages with proficiency.',
    emptyItem: {
      language: '',
      proficiency: 'Fluent',
    },
    getSummaryTitle: (item) => item.language,
    getSummarySubtitle: (item) => item.proficiency,
    fields: [
      { key: 'language', label: 'Language *', placeholder: 'English', required: true },
      {
        key: 'proficiency',
        label: 'Proficiency',
        type: 'select',
        options: ['Native / Bilingual', 'Fluent', 'Professional', 'Intermediate', 'Conversational', 'Basic'],
      },
    ],
  },

  volunteer: {
    title: 'Volunteer Experience',
    subtitle: 'Community leadership, mentoring, or non-profit work.',
    emptyItem: {
      organization: '',
      role: '',
      location: '',
      startDate: '',
      endDate: '',
      description: '',
    },
    getSummaryTitle: (item) => [item.role, item.organization].filter(Boolean).join(' — '),
    getSummarySubtitle: (item) =>
      [item.location, [item.startDate, item.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' • '),
    fields: [
      { key: 'role', label: 'Role *', placeholder: 'Technical Mentor', required: true },
      { key: 'organization', label: 'Organization *', placeholder: 'CodeForGood', required: true },
      { key: 'location', label: 'Location', placeholder: 'Remote' },
      { key: 'startDate', label: 'Start Date', placeholder: '2023' },
      { key: 'endDate', label: 'End Date', placeholder: 'Present' },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        rows: 2,
        placeholder: 'Describe community impact...',
        fullWidth: true,
      },
    ],
  },

  publications: {
    title: 'Publications',
    subtitle: 'Peer-reviewed papers, technical articles, or patents.',
    emptyItem: { title: '', venue: '', date: '', link: '', description: '' },
    getSummaryTitle: (item) => item.title,
    getSummarySubtitle: (item) => [item.venue, item.date].filter(Boolean).join(' • '),
    fields: [
      { key: 'title', label: 'Publication Title *', placeholder: 'Cross-Lingual NLP Alignment', required: true, fullWidth: true },
      { key: 'venue', label: 'Journal / Conference / Publisher', placeholder: 'ACL 2025' },
      { key: 'date', label: 'Date / Year', placeholder: '2025' },
      { key: 'link', label: 'Paper / DOI URL', type: 'url', placeholder: 'https://aclanthology.org/...', fullWidth: true },
      { key: 'description', label: 'Abstract / Contribution', type: 'textarea', rows: 2, placeholder: 'Brief summary of research contribution...', fullWidth: true },
    ],
  },

  coursework: {
    title: 'Relevant Coursework',
    subtitle: 'Key technical subjects and academic specializations.',
    emptyItem: { courseName: '', institution: '', grade: '', description: '' },
    getSummaryTitle: (item) => item.courseName,
    getSummarySubtitle: (item) => [item.institution, item.grade].filter(Boolean).join(' • '),
    fields: [
      { key: 'courseName', label: 'Course Name *', placeholder: 'Distributed Systems', required: true, fullWidth: true },
      { key: 'institution', label: 'Institution / Platform', placeholder: 'NIT Jaipur' },
      { key: 'grade', label: 'Grade / Term', placeholder: 'A+ (Sem 6)' },
      { key: 'description', label: 'Topics Covered', type: 'textarea', rows: 2, placeholder: 'Consensus protocols, replication, fault tolerance...', fullWidth: true },
    ],
  },

  leadership: {
    title: 'Leadership Experience',
    subtitle: 'Student clubs, technical societies, or team captaincy roles.',
    emptyItem: { organization: '', role: '', startDate: '', endDate: '', description: '' },
    getSummaryTitle: (item) => [item.role, item.organization].filter(Boolean).join(' — '),
    getSummarySubtitle: (item) => [item.startDate, item.endDate].filter(Boolean).join(' – '),
    fields: [
      { key: 'role', label: 'Leadership Role *', placeholder: 'Technical Lead', required: true },
      { key: 'organization', label: 'Organization / Club *', placeholder: 'ACM Student Chapter', required: true },
      { key: 'startDate', label: 'Start Date', placeholder: '2023' },
      { key: 'endDate', label: 'End Date', placeholder: '2025' },
      { key: 'description', label: 'Impact & Initiatives', type: 'textarea', rows: 2, placeholder: 'Organized 500-participant national hackathon...', fullWidth: true },
    ],
  },

  awards: {
    title: 'Awards',
    subtitle: 'Scholarships, medals, and distinction honors.',
    emptyItem: { title: '', issuer: '', date: '', description: '' },
    getSummaryTitle: (item) => item.title,
    getSummarySubtitle: (item) => [item.issuer, item.date].filter(Boolean).join(' • '),
    fields: [
      { key: 'title', label: 'Award Title *', placeholder: 'Dean’s Academic Excellence Award', required: true, fullWidth: true },
      { key: 'issuer', label: 'Issuing Organization', placeholder: 'IIT Kanpur' },
      { key: 'date', label: 'Date / Year', placeholder: '2024' },
      { key: 'description', label: 'Details', type: 'textarea', rows: 2, placeholder: 'Awarded to top 1% of graduating cohort...', fullWidth: true },
    ],
  },

  research: {
    title: 'Research Experience',
    subtitle: 'Academic labs, thesis work, and funded research projects.',
    emptyItem: { title: '', institution: '', role: '', startDate: '', endDate: '', description: '' },
    getSummaryTitle: (item) => [item.role, item.title].filter(Boolean).join(' — '),
    getSummarySubtitle: (item) => [item.institution, [item.startDate, item.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' • '),
    fields: [
      { key: 'title', label: 'Research Topic / Lab *', placeholder: 'Systems & Security Lab', required: true },
      { key: 'role', label: 'Role', placeholder: 'Undergraduate Researcher' },
      { key: 'institution', label: 'Institution', placeholder: 'IIIT Hyderabad', fullWidth: true },
      { key: 'startDate', label: 'Start Date', placeholder: 'May 2024' },
      { key: 'endDate', label: 'End Date', placeholder: 'Present' },
      { key: 'description', label: 'Research Methodology & Results', type: 'textarea', rows: 3, placeholder: 'Evaluated zero-knowledge proof latency across mobile devices...', fullWidth: true, aiAssist: true },
    ],
  },

  hobbies: {
    title: 'Hobbies and Interests',
    subtitle: 'Personal creative, athletic, or intellectual pursuits.',
    emptyItem: { interest: '', details: '' },
    getSummaryTitle: (item) => item.interest,
    getSummarySubtitle: (item) => item.details,
    fields: [
      { key: 'interest', label: 'Hobby / Interest *', placeholder: 'Competitive Programming / Chess', required: true, fullWidth: true },
      { key: 'details', label: 'Details (Optional)', placeholder: 'FIDE rated 1750; open-source contributor', fullWidth: true },
    ],
  },

  memberships: {
    title: 'Professional Memberships',
    subtitle: 'Professional organizations and engineering societies.',
    emptyItem: { organization: '', role: '', startDate: '', endDate: '' },
    getSummaryTitle: (item) => item.organization,
    getSummarySubtitle: (item) => [item.role, [item.startDate, item.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' • '),
    fields: [
      { key: 'organization', label: 'Organization *', placeholder: 'IEEE Computer Society', required: true, fullWidth: true },
      { key: 'role', label: 'Membership Level / Role', placeholder: 'Student Member' },
      { key: 'startDate', label: 'Since', placeholder: '2023' },
      { key: 'endDate', label: 'End Date', placeholder: 'Present', fullWidth: true },
    ],
  },

  references: {
    title: 'References',
    subtitle: 'Professional or academic mentors who can vouch for your work.',
    emptyItem: { name: '', titleOrg: '', contact: '', relationship: '' },
    getSummaryTitle: (item) => item.name,
    getSummarySubtitle: (item) => [item.titleOrg, item.contact].filter(Boolean).join(' • '),
    fields: [
      { key: 'name', label: 'Reference Name *', placeholder: 'Dr. Arvind Sharma', required: true },
      { key: 'titleOrg', label: 'Title & Organization', placeholder: 'Associate Professor, NIT Jaipur' },
      { key: 'contact', label: 'Email / Phone', placeholder: 'arvind.sharma@nit.ac.in' },
      { key: 'relationship', label: 'Relationship', placeholder: 'B.Tech Thesis Advisor' },
    ],
  },
};
