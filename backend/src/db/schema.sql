-- ResumeCraft AI MySQL Schema

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resumes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL DEFAULT 'Untitled Resume',
  template_slug VARCHAR(64) NOT NULL DEFAULT 'modern-professional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_resumes_user_updated (user_id, updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_personal_info (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL DEFAULT '',
  professional_title VARCHAR(180) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  location VARCHAR(160) NOT NULL DEFAULT '',
  linkedin VARCHAR(255) NOT NULL DEFAULT '',
  github VARCHAR(255) NOT NULL DEFAULT '',
  leetcode VARCHAR(255) NOT NULL DEFAULT '',
  portfolio VARCHAR(255) NOT NULL DEFAULT '',
  profile_photo LONGTEXT NULL,
  career_objective TEXT NULL,
  professional_summary TEXT NULL,
  CONSTRAINT fk_personal_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_education (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  degree VARCHAR(200) NOT NULL DEFAULT '',
  institution VARCHAR(200) NOT NULL DEFAULT '',
  start_date VARCHAR(40) NOT NULL DEFAULT '',
  end_date VARCHAR(40) NOT NULL DEFAULT '',
  currently_pursuing TINYINT(1) NOT NULL DEFAULT 0,
  show_score TINYINT(1) NOT NULL DEFAULT 0,
  grading_scale VARCHAR(20) NOT NULL DEFAULT '10.0',
  cgpa VARCHAR(60) NOT NULL DEFAULT '',
  CONSTRAINT fk_education_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_education_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_experience (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  company VARCHAR(180) NOT NULL DEFAULT '',
  job_title VARCHAR(180) NOT NULL DEFAULT '',
  employment_type VARCHAR(60) NOT NULL DEFAULT 'Full-time',
  location VARCHAR(160) NOT NULL DEFAULT '',
  start_date VARCHAR(40) NOT NULL DEFAULT '',
  end_date VARCHAR(40) NOT NULL DEFAULT '',
  currently_working TINYINT(1) NOT NULL DEFAULT 0,
  responsibilities TEXT NULL,
  achievements TEXT NULL,
  technologies_used VARCHAR(255) NOT NULL DEFAULT '',
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_experience_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_experience_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  project_name VARCHAR(180) NOT NULL DEFAULT '',
  project_role VARCHAR(140) NOT NULL DEFAULT '',
  technologies_used VARCHAR(255) NOT NULL DEFAULT '',
  project_description TEXT NULL,
  measurable_impact TEXT NULL,
  github_link VARCHAR(255) NOT NULL DEFAULT '',
  live_demo_link VARCHAR(255) NOT NULL DEFAULT '',
  CONSTRAINT fk_projects_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_projects_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_skills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  category VARCHAR(64) NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_skills_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_skills_resume (resume_id, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_certifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  certification_name VARCHAR(200) NOT NULL DEFAULT '',
  issuing_organization VARCHAR(180) NOT NULL DEFAULT '',
  issue_date VARCHAR(40) NOT NULL DEFAULT '',
  credential_id VARCHAR(120) NOT NULL DEFAULT '',
  credential_link VARCHAR(255) NOT NULL DEFAULT '',
  CONSTRAINT fk_certs_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_certs_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_achievements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  title VARCHAR(200) NOT NULL DEFAULT '',
  organization VARCHAR(180) NOT NULL DEFAULT '',
  achievement_date VARCHAR(40) NOT NULL DEFAULT '',
  description TEXT NULL,
  CONSTRAINT fk_achievements_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_achievements_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL UNIQUE,
  font_family VARCHAR(120) NOT NULL DEFAULT '''Inter'', sans-serif',
  font_size DECIMAL(4,1) NOT NULL DEFAULT 10.5,
  primary_color VARCHAR(20) NOT NULL DEFAULT '#2563eb',
  heading_color VARCHAR(20) NOT NULL DEFAULT '#0f172a',
  text_color VARCHAR(20) NOT NULL DEFAULT '#334155',
  section_spacing INT NOT NULL DEFAULT 14,
  line_spacing DECIMAL(3,2) NOT NULL DEFAULT 1.45,
  page_margin INT NOT NULL DEFAULT 14,
  header_style VARCHAR(20) NOT NULL DEFAULT 'auto',
  skills_style VARCHAR(20) NOT NULL DEFAULT 'auto',
  section_order JSON NULL,
  hidden_sections JSON NULL,
  active_optional_sections JSON NULL,
  CONSTRAINT fk_settings_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_internships (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  company VARCHAR(180) NOT NULL DEFAULT '',
  role VARCHAR(180) NOT NULL DEFAULT '',
  location VARCHAR(160) NOT NULL DEFAULT '',
  start_date VARCHAR(40) NOT NULL DEFAULT '',
  end_date VARCHAR(40) NOT NULL DEFAULT '',
  description TEXT NULL,
  CONSTRAINT fk_internships_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_internships_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_languages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  language_name VARCHAR(80) NOT NULL DEFAULT '',
  proficiency VARCHAR(60) NOT NULL DEFAULT 'Fluent',
  CONSTRAINT fk_languages_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_languages_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_volunteer (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  organization VARCHAR(180) NOT NULL DEFAULT '',
  role VARCHAR(180) NOT NULL DEFAULT '',
  location VARCHAR(160) NOT NULL DEFAULT '',
  start_date VARCHAR(40) NOT NULL DEFAULT '',
  end_date VARCHAR(40) NOT NULL DEFAULT '',
  description TEXT NULL,
  CONSTRAINT fk_volunteer_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_volunteer_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_additional_info (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  field_id VARCHAR(80) NOT NULL DEFAULT '',
  field_type VARCHAR(60) NOT NULL DEFAULT 'custom',
  field_label VARCHAR(120) NOT NULL DEFAULT '',
  field_value VARCHAR(500) NOT NULL DEFAULT '',
  is_url TINYINT(1) NOT NULL DEFAULT 0,
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_additional_info_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_additional_info_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_optional_sections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL,
  section_key VARCHAR(80) NOT NULL,
  section_title VARCHAR(180) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  entries_json JSON NOT NULL,
  CONSTRAINT fk_optional_sections_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  INDEX idx_optional_sections_resume (resume_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resume_quality_reports (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id INT UNSIGNED NOT NULL UNIQUE,
  overall_score INT NOT NULL DEFAULT 0,
  approval_state VARCHAR(40) NOT NULL DEFAULT 'NEEDS IMPROVEMENT',
  report_json JSON NOT NULL,
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_quality_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
