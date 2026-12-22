import dns from 'node:dns/promises';
import net from 'node:net';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { env } from '../config/env.js';

export const STATUS = {
  PASSED: 'PASSED',
  NEEDS_IMPROVEMENT: 'NEEDS IMPROVEMENT',
  CRITICAL_ERROR: 'CRITICAL ERROR',
  NOT_APPLICABLE: 'NOT APPLICABLE',
  VERIFICATION_UNAVAILABLE: 'VERIFICATION UNAVAILABLE',
};

const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]{2,})+$/;

const NAME_VALID_REGEX = /^[\p{L}][\p{L}\s.'-]{0,118}[\p{L}.]$/u;

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const ACTION_VERBS = [
  'architected', 'built', 'created', 'designed', 'developed', 'engineered', 'implemented',
  'launched', 'led', 'managed', 'optimized', 'automated', 'deployed', 'integrated',
  'reduced', 'increased', 'improved', 'streamlined', 'researched', 'delivered', 'scaled',
  'refactored', 'tested', 'configured', 'orchestrated', 'analyzed', 'constructed',
];

const TECH_DEPTH_TERMS = [
  'api', 'rest', 'graphql', 'database', 'sql', 'mysql', 'postgres', 'mongodb', 'redis',
  'auth', 'jwt', 'oauth', 'react', 'node', 'express', 'python', 'docker', 'kubernetes',
  'cloud', 'aws', 'pipeline', 'cache', 'index', 'websocket', 'algorithm', 'ml', 'model',
  'testing', 'ci/cd', 'microservices', 'validation', 'schema', 'responsive', 'ssr', 'pdf',
];

const VAGUE_PROJECT_PATTERNS = [
  /^(made|built|created|did)\s+(a|an|the)?\s*(website|web ?site|app|project|system|page)\s*(using|with|in)?\s*[a-z0-9,\s&+.-]{0,40}\.?$/i,
  /^(simple|basic|small|college|mini|sample)\s+(website|project|app|calculator|todo|crud)\.?$/i,
  /^(todo|test|na|n\/a|none|coming soon|work in progress)\.?$/i,
];

const SKILL_CATEGORY_HINTS = {
  databases: ['mysql', 'postgresql', 'postgres', 'mongodb', 'redis', 'sqlite', 'oracle', 'dynamodb', 'snowflake', 'cassandra', 'mariadb'],
  cloud: ['aws', 'azure', 'gcp', 'google cloud', 'ec2', 's3', 'lambda', 'cloudflare', 'vercel', 'netlify', 'heroku'],
  frontend: ['react', 'react.js', 'vue', 'angular', 'html', 'html5', 'css', 'css3', 'tailwind', 'tailwind css', 'sass', 'next.js', 'redux'],
  backend: ['node.js', 'express', 'express.js', 'django', 'flask', 'fastapi', 'spring boot', 'nestjs', 'graphql', 'rest api'],
  programmingLanguages: ['javascript', 'typescript', 'python', 'java', 'c++', 'c', 'c#', 'go', 'rust', 'sql', 'php', 'ruby', 'kotlin', 'swift'],
};

const KNOWN_TECH_KEYWORDS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go', 'SQL', 'React', 'Next.js',
  'Node.js', 'Express', 'Tailwind CSS', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis',
  'Docker', 'Kubernetes', 'AWS', 'GraphQL', 'PyTorch', 'TensorFlow', 'Scikit-Learn',
  'Pandas', 'Git', 'HTML5', 'CSS3', 'FastAPI', 'Spring Boot',
];

function isPrivateOrLocalHost(hostname = '') {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) return true;
  if (net.isIP(lower)) {
    if (
      lower === '127.0.0.1' ||
      lower === '::1' ||
      lower.startsWith('10.') ||
      lower.startsWith('192.168.') ||
      lower.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(lower)
    ) {
      return true;
    }
  }
  return false;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function validateFullName(raw = '') {
  const name = String(raw || '').trim();
  if (!name) {
    return { valid: false, status: STATUS.CRITICAL_ERROR, reason: 'Full name is required.' };
  }
  if (name.length < 2) {
    return { valid: false, status: STATUS.CRITICAL_ERROR, reason: 'Full name must be at least 2 characters.' };
  }
  if (/\d/.test(name)) {
    return {
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: 'Full name should not contain digits.',
    };
  }
  if (!NAME_VALID_REGEX.test(name)) {
    return {
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: 'Full name contains invalid special characters.',
    };
  }
  if (/(.)\1{4,}/i.test(name)) {
    return {
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: 'Full name appears to be a repeated-character placeholder.',
    };
  }
  // Single long token without core vowels (a/e/i/o/u) or 6+ consecutive hard consonants -> keyboard mash
  if (
    (!name.includes(' ') && name.length >= 7 && !/[aeiou\u00C0-\u024F]/i.test(name)) ||
    /[^aeiouy\u00C0-\u024F\s.'-]{6,}/i.test(name)
  ) {
    return {
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: 'Full name does not look like a valid name.',
    };
  }
  return { valid: true, status: STATUS.PASSED, normalized: name };
}

export async function validateEmailWithMx(rawEmail = '', deps = {}) {
  const normalized = String(rawEmail || '').trim().toLowerCase();
  if (!normalized) {
    return {
      syntaxValid: false,
      mxStatus: STATUS.CRITICAL_ERROR,
      status: STATUS.CRITICAL_ERROR,
      normalized: '',
      reason: 'Email address is required.',
    };
  }

  if (!STRICT_EMAIL_REGEX.test(normalized) || normalized.includes('..')) {
    return {
      syntaxValid: false,
      mxStatus: STATUS.CRITICAL_ERROR,
      status: STATUS.CRITICAL_ERROR,
      normalized,
      reason: `"${normalized}" is not a valid email address.`,
    };
  }

  const domain = normalized.split('@')[1];
  const resolveMxFn = deps.resolveMx || ((d) => dns.resolveMx(d));

  if (!env.validation.enableNetworkChecks && !deps.resolveMx) {
    return {
      syntaxValid: true,
      mxStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      normalized,
      ownershipNote: 'Email syntax verified. Domain MX check disabled; mailbox ownership cannot be confirmed automatically.',
    };
  }

  try {
    const records = await Promise.race([
      resolveMxFn(domain),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2500)),
    ]);
    if (Array.isArray(records) && records.length > 0) {
      return {
        syntaxValid: true,
        mxStatus: STATUS.PASSED,
        status: STATUS.PASSED,
        normalized,
        ownershipNote: 'Email syntax and domain MX mail servers verified (mailbox ownership is not verified without confirmation email).',
      };
    }
    return {
      syntaxValid: true,
      mxStatus: STATUS.CRITICAL_ERROR,
      status: STATUS.CRITICAL_ERROR,
      normalized,
      reason: `Domain "${domain}" has no MX records and cannot receive email.`,
    };
  } catch (err) {
    if (err?.code === 'ENOTFOUND' || err?.code === 'ENODATA') {
      return {
        syntaxValid: true,
        mxStatus: STATUS.CRITICAL_ERROR,
        status: STATUS.CRITICAL_ERROR,
        normalized,
        reason: `Email domain "${domain}" does not exist or has no mail records.`,
      };
    }
    return {
      syntaxValid: true,
      mxStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      normalized,
      ownershipNote: 'Email syntax is valid. Domain MX verification was unavailable; mailbox ownership is not verified.',
    };
  }
}

export function validatePhone(rawPhone = '') {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) {
    return {
      provided: false,
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: 'Phone number is required (+91 default for Indian numbers).',
    };
  }

  const parsed = trimmed.startsWith('+')
    ? parsePhoneNumberFromString(trimmed)
    : parsePhoneNumberFromString(trimmed, 'IN');

  if (!parsed || !parsed.isValid()) {
    const digitsOnly = trimmed.replace(/\D/g, '');
    return {
      provided: true,
      valid: false,
      status: STATUS.CRITICAL_ERROR,
      reason: `"${trimmed}" is not a valid Indian (+91) or international phone number.`,
      suggestedReplacement: digitsOnly.length === 10 && /^[6-9]/.test(digitsOnly) ? `+91 ${digitsOnly}` : undefined,
    };
  }

  return {
    provided: true,
    valid: true,
    status: STATUS.PASSED,
    country: parsed.country || 'IN',
    formatted: parsed.formatInternational(),
  };
}

function isLikelyRandomString(str = '') {
  const s = String(str).trim();
  if (!s) return false;
  if (s.length >= 6 && !s.includes(' ') && !s.includes(',')) {
    const vowels = (s.match(/[aeiouy\u00C0-\u024F]/gi) || []).length;
    if (vowels === 0 || vowels / s.length < 0.15) return true;
  }
  if (/(.)\1{3,}/i.test(s)) return true;
  return false;
}

export async function verifyLocationWithGeocoder(rawLocation = '', deps = {}) {
  const query = String(rawLocation || '').trim();
  if (!query) {
    return {
      provided: false,
      status: STATUS.NOT_APPLICABLE,
      message: 'Location omitted (optional unless required by an employer).',
    };
  }

  // Reject blatantly invalid special characters immediately
  if (/[^ \p{L}0-9,.'()-]/u.test(query) || query.length < 2) {
    return {
      provided: true,
      status: STATUS.NEEDS_IMPROVEMENT,
      valid: false,
      message: `"${query}" is not a valid geographical location.`,
    };
  }

  const geocodeFn = deps.geocodeLocation;
  if (geocodeFn) {
    return geocodeFn(query);
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      status: STATUS.VERIFICATION_UNAVAILABLE,
      valid: null,
      message: 'Location verification unavailable (network checks disabled).',
    };
  }

  try {
    if (env.validation.googleMapsApiKey) {
      const gUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        query
      )}&key=${encodeURIComponent(env.validation.googleMapsApiKey)}`;
      const resp = await fetchWithTimeout(gUrl, {}, 4500);
      if (!resp.ok) {
        return {
          provided: true,
          status: STATUS.VERIFICATION_UNAVAILABLE,
          valid: null,
          message: 'Geocoding service temporarily unavailable.',
        };
      }
      const data = await resp.json();
      if (data.status === 'ZERO_RESULTS') {
        return {
          provided: true,
          status: STATUS.NEEDS_IMPROVEMENT,
          valid: false,
          message: `"${query}" did not match any geographical location.`,
        };
      }
      if (data.status !== 'OK' || !data.results?.length) {
        return {
          provided: true,
          status: STATUS.VERIFICATION_UNAVAILABLE,
          valid: null,
          message: 'Geocoding verification unavailable.',
        };
      }
      const first = data.results[0];
      const findComp = (type) =>
        first.address_components?.find((c) => c.types?.includes(type))?.long_name || '';
      const city = findComp('locality') || findComp('administrative_area_level_2');
      const state = findComp('administrative_area_level_1');
      const country = findComp('country');
      const normalizedLocation = [city, state, country].filter(Boolean).join(', ') || first.formatted_address;

      return {
        provided: true,
        status: STATUS.PASSED,
        valid: true,
        provider: 'Google Maps Geocoding',
        city,
        state,
        country,
        displayName: first.formatted_address,
        normalizedLocation,
        requiresConfirmation: normalizedLocation.toLowerCase() !== query.toLowerCase(),
      };
    }

    // Default: OpenStreetMap Nominatim
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=3&q=${encodeURIComponent(
      query
    )}`;
    const resp = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'ResumeCraft-AI/1.0 (https://github.com/resumecraft-ai)',
          'Accept-Language': 'en',
        },
      },
      4500
    );

    if (!resp.ok) {
      return {
        provided: true,
        status: STATUS.VERIFICATION_UNAVAILABLE,
        valid: null,
        message: `Geocoding verification unavailable (provider status ${resp.status}).`,
      };
    }

    const results = await resp.json();
    if (!Array.isArray(results) || results.length === 0) {
      return {
        provided: true,
        status: STATUS.NEEDS_IMPROVEMENT,
        valid: false,
        provider: 'OpenStreetMap Nominatim',
        message: `"${query}" did not match a real geographical city, state, or country.`,
      };
    }

    // Filter out low-confidence non-place matches if input looks like pure gibberish
    const best = results[0];
    const addr = best.address || {};
    const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
    const state = addr.state || addr.region || '';
    const country = addr.country || '';

    if (!city && !state && !country && isLikelyRandomString(query)) {
      return {
        provided: true,
        status: STATUS.NEEDS_IMPROVEMENT,
        valid: false,
        provider: 'OpenStreetMap Nominatim',
        message: `"${query}" could not be resolved to a valid city, state, or country.`,
      };
    }

    const normalizedLocation = [city, state, country].filter(Boolean).join(', ') || best.display_name;

    return {
      provided: true,
      status: STATUS.PASSED,
      valid: true,
      provider: 'OpenStreetMap Nominatim',
      city,
      state,
      country,
      displayName: best.display_name,
      normalizedLocation,
      requiresConfirmation: normalizedLocation.toLowerCase() !== query.toLowerCase(),
    };
  } catch {
    return {
      provided: true,
      status: STATUS.VERIFICATION_UNAVAILABLE,
      valid: null,
      message: 'Verification unavailable (could not reach geocoding provider).',
    };
  }
}

export async function validateLinkedInUrl(rawUrl = '', deps = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { provided: false, status: STATUS.NOT_APPLICABLE };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `"${trimmed}" is not a valid HTTPS LinkedIn URL (e.g., https://linkedin.com/in/username).`,
      suggestedReplacement: !trimmed.includes('.') && /^[a-zA-Z0-9._-]+$/.test(trimmed)
        ? `https://www.linkedin.com/in/${trimmed}`
        : undefined,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'LinkedIn URL must use HTTPS.',
      suggestedReplacement: `https://${parsed.hostname}${parsed.pathname}`,
    };
  }

  if (host !== 'linkedin.com' && host !== 'www.linkedin.com') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `Invalid LinkedIn domain "${parsed.hostname}". Expected linkedin.com.`,
    };
  }

  if (!/^\/(in|pub)\/[a-zA-Z0-9._%-]{2,100}\/?$/.test(parsed.pathname)) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'LinkedIn URL must point to a profile path (/in/username).',
    };
  }

  const checkUrlFn = deps.checkLinkedIn;
  if (checkUrlFn) {
    return checkUrlFn(parsed.toString());
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: 'Valid LinkedIn profile URL format. Live profile ownership is not verified.',
    };
  }

  try {
    const resp = await fetchWithTimeout(parsed.toString(), { method: 'HEAD', redirect: 'follow' }, 3500);
    if (resp.status >= 200 && resp.status < 400) {
      return {
        provided: true,
        validFormat: true,
        availabilityStatus: STATUS.PASSED,
        status: STATUS.PASSED,
        ownershipNote: 'LinkedIn URL format valid and reachable (profile ownership is not verified).',
      };
    }
    if (resp.status === 404) {
      return {
        provided: true,
        validFormat: true,
        availabilityStatus: STATUS.NEEDS_IMPROVEMENT,
        status: STATUS.NEEDS_IMPROVEMENT,
        reason: 'LinkedIn profile URL returned 404 Not Found.',
      };
    }
    // LinkedIn commonly returns 999 / 403 / 429 to automated checks
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: `Valid LinkedIn profile URL format (automated availability check blocked with status ${resp.status}; profile ownership not verified).`,
    };
  } catch {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: 'Valid LinkedIn profile URL format (live availability check unavailable; profile ownership not verified).',
    };
  }
}

export async function validateGitHubProfile(rawUrl = '', deps = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { provided: false, status: STATUS.NOT_APPLICABLE };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `"${trimmed}" is not a valid HTTPS GitHub URL (expected https://github.com/username).`,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'GitHub profile URL must use HTTPS.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `Hostname "${parsed.hostname}" is not github.com.`,
    };
  }

  const userMatch = parsed.pathname.match(/^\/([a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38})\/?$/);
  if (!userMatch) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'GitHub URL must follow https://github.com/<username>.',
    };
  }

  const username = userMatch[1];
  const checkGithubFn = deps.checkGitHubUser;
  if (checkGithubFn) {
    return checkGithubFn(username, parsed.toString());
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      validFormat: true,
      username,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: 'Valid GitHub URL format. Public API verification disabled; account ownership not verified.',
    };
  }

  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ResumeCraft-AI/1.0',
    };
    if (env.validation.githubToken) {
      headers.Authorization = `Bearer ${env.validation.githubToken}`;
    }
    const resp = await fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }, 4000);
    if (resp.status === 200) {
      return {
        provided: true,
        validFormat: true,
        username,
        profileExists: true,
        availabilityStatus: STATUS.PASSED,
        status: STATUS.PASSED,
        ownershipNote: `GitHub user "${username}" exists publicly (account ownership is not verified).`,
      };
    }
    if (resp.status === 404) {
      return {
        provided: true,
        validFormat: true,
        username,
        profileExists: false,
        availabilityStatus: STATUS.NEEDS_IMPROVEMENT,
        status: STATUS.NEEDS_IMPROVEMENT,
        reason: `GitHub user "${username}" was not found via public GitHub API (404).`,
      };
    }
    return {
      provided: true,
      validFormat: true,
      username,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: `Valid GitHub URL format (GitHub API status ${resp.status}; profile existence/ownership unverified).`,
    };
  } catch {
    return {
      provided: true,
      validFormat: true,
      username,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: 'Valid GitHub URL format (GitHub API unreachable; profile existence/ownership unverified).',
    };
  }
}

export async function validateGitHubRepo(rawUrl = '', deps = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { provided: false, status: STATUS.NOT_APPLICABLE };

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `"${trimmed}" is not a valid HTTPS GitHub repository URL.`,
    };
  }

  if (parsed.protocol !== 'https:' || !['github.com', 'www.github.com'].includes(parsed.hostname.toLowerCase())) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'Repository link must use https://github.com/<owner>/<repo>.',
    };
  }

  const repoMatch = parsed.pathname.match(/^\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9._-]+?)(?:\.git)?\/?$/);
  if (!repoMatch) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'Repository URL must include both owner and repository name.',
    };
  }

  const [, owner, repo] = repoMatch;
  if (deps.checkGitHubRepo) {
    return deps.checkGitHubRepo(owner, repo);
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      note: 'Valid GitHub repository URL format (availability check disabled).',
    };
  }

  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ResumeCraft-AI/1.0',
    };
    if (env.validation.githubToken) headers.Authorization = `Bearer ${env.validation.githubToken}`;
    const resp = await fetchWithTimeout(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers },
      4000
    );
    if (resp.status === 200) {
      return {
        provided: true,
        validFormat: true,
        publicAccessible: true,
        availabilityStatus: STATUS.PASSED,
        status: STATUS.PASSED,
        note: `Public repository "${owner}/${repo}" is accessible (accessibility does not evaluate code quality).`,
      };
    }
    if (resp.status === 404) {
      return {
        provided: true,
        validFormat: true,
        publicAccessible: false,
        availabilityStatus: STATUS.NEEDS_IMPROVEMENT,
        status: STATUS.NEEDS_IMPROVEMENT,
        reason: `Repository "${owner}/${repo}" returned 404 (may be private or nonexistent).`,
      };
    }
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      note: `Valid repository URL format (GitHub API returned ${resp.status}).`,
    };
  } catch {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      note: 'Valid repository URL format (GitHub API unavailable).',
    };
  }
}

export async function validatePublicHttpsUrl(rawUrl = '', label = 'URL', deps = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { provided: false, status: STATUS.NOT_APPLICABLE };

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `"${trimmed}" is not a valid HTTPS URL (e.g., https://example.com).`,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `${label} must use HTTPS for public websites.`,
    };
  }

  if (!parsed.hostname.includes('.') || isPrivateOrLocalHost(parsed.hostname)) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `${label} hostname "${parsed.hostname}" is not a valid public domain.`,
    };
  }

  if (deps.checkPublicUrl) {
    return deps.checkPublicUrl(parsed.toString());
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
    };
  }

  try {
    const resp = await fetchWithTimeout(
      parsed.toString(),
      { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': 'ResumeCraft-AI/1.0' } },
      4000
    );
    if (resp.status >= 200 && resp.status < 400) {
      return {
        provided: true,
        validFormat: true,
        availabilityStatus: STATUS.PASSED,
        status: STATUS.PASSED,
        note: `${label} responded cleanly (HTTP ${resp.status}).`,
      };
    }
    if (resp.status === 404 || resp.status === 410) {
      return {
        provided: true,
        validFormat: true,
        availabilityStatus: STATUS.NEEDS_IMPROVEMENT,
        status: STATUS.NEEDS_IMPROVEMENT,
        reason: `${label} returned HTTP ${resp.status}.`,
      };
    }
    // 401/403/405/429/500-504: bot protection or temporary deployment issue -> NEVER claim permanently nonexistent
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      note: `${label} URL syntax is valid; automated check received HTTP ${resp.status} (site may block bots or have a temporary error).`,
    };
  } catch {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      note: `${label} URL syntax is valid; live server check timed out or was blocked.`,
    };
  }
}

const ADDITIONAL_PLATFORM_DOMAINS = {
  hackerrank: ['hackerrank.com'],
  codechef: ['codechef.com'],
  geeksforgeeks: ['geeksforgeeks.org', 'auth.geeksforgeeks.org'],
  kaggle: ['kaggle.com'],
  stackoverflow: ['stackoverflow.com'],
  researchgate: ['researchgate.net'],
  medium: ['medium.com'],
  twitter: ['x.com', 'twitter.com'],
  behance: ['behance.net'],
  dribbble: ['dribbble.com'],
};

export async function validateLeetCodeUrl(rawUrl = '', deps = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { provided: false, status: STATUS.NOT_APPLICABLE };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `"${trimmed}" is not a valid HTTPS LeetCode URL (e.g., https://leetcode.com/u/username).`,
      suggestedReplacement: !trimmed.includes('.') && /^[a-zA-Z0-9._-]+$/.test(trimmed)
        ? `https://leetcode.com/u/${trimmed}`
        : undefined,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'LeetCode URL must use HTTPS.',
      suggestedReplacement: `https://${parsed.hostname}${parsed.pathname}`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'leetcode.com' && host !== 'www.leetcode.com') {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `Invalid LeetCode domain "${parsed.hostname}". Expected leetcode.com.`,
    };
  }

  if (!/^\/(?:u\/)?[a-zA-Z0-9._-]{2,64}\/?$/.test(parsed.pathname)) {
    return {
      provided: true,
      validFormat: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: 'LeetCode URL must point to a profile path (https://leetcode.com/u/username).',
    };
  }

  if (deps.checkLeetCode) {
    return deps.checkLeetCode(parsed.toString());
  }

  if (!env.validation.enableNetworkChecks) {
    return {
      provided: true,
      validFormat: true,
      availabilityStatus: STATUS.VERIFICATION_UNAVAILABLE,
      status: STATUS.PASSED,
      ownershipNote: 'Valid LeetCode profile URL format (profile ownership not verified).',
    };
  }

  const urlCheck = await validatePublicHttpsUrl(parsed.toString(), 'LeetCode URL', deps);
  if (urlCheck.status !== STATUS.PASSED) {
    return urlCheck;
  }
  return {
    ...urlCheck,
    ownershipNote: urlCheck.note || 'Valid LeetCode profile URL format (profile ownership not verified).',
  };
}

export async function validateAdditionalPersonalField(field = {}, deps = {}) {
  const val = String(field.value || '').trim();
  const label = String(field.label || field.type || field.key || 'Additional Field').trim();
  if (!val || field.hidden) {
    return { provided: false, status: STATUS.NOT_APPLICABLE, label };
  }

  const key = String(field.type || field.key || 'custom').toLowerCase();
  const expectedDomains = ADDITIONAL_PLATFORM_DOMAINS[key];
  const looksLikeUrl =
    Boolean(field.isUrl) || field.fieldType === 'url' || Boolean(expectedDomains) || key === 'other_website' || /^https?:\/\//i.test(val);

  if (!looksLikeUrl) {
    if (isLikelyRandomString(val) || val.length < 2) {
      return {
        provided: true,
        valid: false,
        status: STATUS.NEEDS_IMPROVEMENT,
        label,
        reason: `${label} value "${val}" appears invalid or placeholder text.`,
      };
    }
    return {
      provided: true,
      valid: true,
      status: STATUS.PASSED,
      label,
      note: `${label} validated.`,
    };
  }

  let parsed;
  try {
    parsed = new URL(val);
  } catch {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      label,
      reason: `${label} "${val}" is not a valid HTTPS URL.`,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      label,
      reason: `${label} must use HTTPS.`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.') || isPrivateOrLocalHost(host)) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      label,
      reason: `${label} hostname "${parsed.hostname}" is not a valid public domain.`,
    };
  }

  if (expectedDomains && !expectedDomains.some((d) => host === d || host.endsWith(`.${d}`))) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      label,
      reason: `${label} URL must belong to ${expectedDomains[0]}, got "${parsed.hostname}".`,
    };
  }

  const urlCheck = await validatePublicHttpsUrl(parsed.toString(), label, deps);
  if (urlCheck.status !== STATUS.PASSED) {
    return { provided: true, valid: false, status: urlCheck.status, label, reason: urlCheck.reason };
  }
  return {
    provided: true,
    valid: true,
    status: STATUS.PASSED,
    availabilityStatus: urlCheck.availabilityStatus,
    label,
    note: urlCheck.note || `${label} HTTPS URL verified.`,
  };
}

export function parseEducationDate(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^(present|current|ongoing|pursuing|now)$/i.test(s)) {
    return { isOngoing: true, year: new Date().getFullYear(), value: 999912 };
  }
  const yearMatch = s.match(/\b(19\d{2}|20\d{2})\b/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1], 10);
  let month = 6;
  const lower = s.toLowerCase();
  for (const [mName, mNum] of Object.entries(MONTH_MAP)) {
    if (new RegExp(`\\b${mName}\\b`).test(lower)) {
      month = mNum;
      break;
    }
  }
  return {
    isOngoing: /expected|pursuing/i.test(s),
    year,
    value: year * 100 + month,
  };
}

export function validateCgpa(rawCgpa = '', explicitScale = '') {
  const raw = String(rawCgpa || '').trim();
  if (!raw) {
    return { provided: false, valid: true, status: STATUS.NOT_APPLICABLE };
  }

  const numMatch = raw.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `Academic score "${raw}" could not be parsed numerically.`,
    };
  }

  const val = parseFloat(numMatch[1]);
  let scale = explicitScale;
  if (!scale) {
    if (/%/.test(raw)) scale = 'percentage';
    else if (/\/\s*4(?:\.0)?\b/.test(raw)) scale = '4.0';
    else if (/\/\s*10(?:\.0)?\b/.test(raw)) scale = '10.0';
    else if (val > 10) scale = 'percentage';
    else scale = '10.0';
  }

  if (scale === '4.0' && (val <= 0 || val > 4.0)) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `CGPA "${raw}" exceeds the 4.0 grading scale.`,
    };
  }
  if (scale === '10.0' && (val <= 0 || val > 10.0)) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `CGPA "${raw}" exceeds the 10.0 grading scale.`,
    };
  }
  if (scale === 'percentage' && (val < 0 || val > 100)) {
    return {
      provided: true,
      valid: false,
      status: STATUS.NEEDS_IMPROVEMENT,
      reason: `Percentage "${raw}" must be between 0% and 100%.`,
    };
  }

  return { provided: true, valid: true, status: STATUS.PASSED, value: val, scale };
}

export function analyzeProjectDescriptionQuality(project = {}) {
  const desc = String(project.projectDescription || '').trim();
  const impact = String(project.measurableImpact || '').trim();
  const combined = [desc, impact].filter(Boolean).join('\n');
  const title = String(project.projectName || '').trim();
  const tech = String(project.technologiesUsed || '').trim();

  if (!desc) {
    return {
      score: 0,
      max: 8,
      isVague: true,
      reasons: ['Project description is empty.'],
      dimensions: { clarity: false, actionVerbs: false, technicalDepth: false, outcomes: false },
    };
  }

  const words = desc.split(/\s+/).filter(Boolean);
  const lower = combined.toLowerCase();

  const isExplicitVaguePattern = VAGUE_PROJECT_PATTERNS.some((re) => re.test(desc));
  const clarity = !isExplicitVaguePattern && desc.length >= 45 && words.length >= 8;
  const actionVerbs = ACTION_VERBS.some((v) => new RegExp(`\\b${v}\\b`, 'i').test(lower));
  const technicalDepth =
    TECH_DEPTH_TERMS.some((t) => lower.includes(t)) ||
    (tech && tech.split(/[,•|]/).some((tk) => tk.trim().length >= 2 && lower.includes(tk.trim().toLowerCase())));
  const outcomes =
    impact.length >= 6 ||
    /\d+%|\d+x|\d+\+|\b(latency|throughput|uptime|users|accuracy|faster|reduced|improved|automated|deployed|published)\b/i.test(
      lower
    );

  let score = 0;
  if (clarity) score += 2;
  if (actionVerbs) score += 2;
  if (technicalDepth) score += 2;
  if (outcomes) score += 2;

  const reasons = [];
  if (isExplicitVaguePattern || !clarity) {
    reasons.push(
      `Description for "${title || 'Project'}" is vague or too brief (${words.length} words). Add specific architecture, components, or features you built.`
    );
  }
  if (!actionVerbs) reasons.push('Start bullets with strong action verbs (e.g., Engineered, Implemented, Optimized).');
  if (!technicalDepth) reasons.push('Mention specific technical implementation details (APIs, database design, auth, state, etc.).');
  if (!outcomes) reasons.push('Add a concrete outcome or deliverable (performance gain, users supported, or automated workflow).');

  return {
    score,
    max: 8,
    isVague: isExplicitVaguePattern || score < 4,
    reasons,
    dimensions: { clarity, actionVerbs, technicalDepth, outcomes },
  };
}

const GRAMMAR_TYPO_LIST = [
  'teh', 'recieve', 'experiance', 'responsibilites', 'managment', 'develope',
  'acheive', 'seperate', 'occured', 'enviroment', 'langauge', 'algoritm',
];

export function evaluateGrammarAndReadability(resume = {}) {
  const blocks = [
    { label: 'Summary', text: resume.summary?.professionalSummary || '' },
    { label: 'Career Objective', text: resume.summary?.careerObjective || '' },
    ...(resume.projects || []).map((pr, idx) => ({
      label: pr?.projectName || `Project #${idx + 1}`,
      text: [pr?.projectDescription || '', pr?.measurableImpact || ''].filter(Boolean).join('\n'),
    })),
    ...(resume.experience || [])
      .filter((e) => e && !e.hidden)
      .map((e, idx) => ({
        label: e?.jobTitle || `Experience #${idx + 1}`,
        text: [e?.responsibilities || '', e?.achievements || ''].filter(Boolean).join('\n'),
      })),
    ...(resume.internships || []).map((i, idx) => ({
      label: i?.role || `Internship #${idx + 1}`,
      text: i?.description || '',
    })),
  ].filter((b) => String(b.text || '').trim().length > 0);

  if (blocks.length === 0) {
    return {
      status: STATUS.NOT_APPLICABLE,
      issuesFound: [],
      passedChecks: [],
    };
  }

  const issuesFound = [];
  for (const b of blocks) {
    const raw = String(b.text).trim();
    const typoMatch = GRAMMAR_TYPO_LIST.find((w) => new RegExp(`\\b${w}\\b`, 'i').test(raw));
    if (typoMatch) {
      issuesFound.push(`${b.label}: spelling error "${typoMatch}".`);
    }
    if (/(?:^|\s)i(?:\s|[.,;!?])/.test(raw)) {
      issuesFound.push(`${b.label}: lowercase standalone "i" detected.`);
    }
    if (/\b([a-z]{3,})\s+\1\b/i.test(raw)) {
      issuesFound.push(`${b.label}: repeated consecutive word detected.`);
    }
    const maxSingleLine = Math.max(...raw.split(/\r?\n/).map((l) => l.trim().length));
    if (maxSingleLine > 360) {
      issuesFound.push(`${b.label}: dense paragraph (${maxSingleLine} chars) should be split into concise bullet points.`);
    }
  }

  return {
    status: issuesFound.length === 0 ? STATUS.PASSED : STATUS.NEEDS_IMPROVEMENT,
    issuesFound: [...new Set(issuesFound)],
    passedChecks:
      issuesFound.length === 0
        ? ['Grammar, spelling, and scannable bullet readability passed across narrative sections']
        : [],
  };
}

/**
 * Full deterministic backend validation & earned-point scoring engine.
 */
export async function validateAndScoreResume(resume = {}, domAudit = null, deps = {}) {
  const p = resume.personalInfo || {};
  const settings = resume.settings || {};
  const hiddenSections = new Set(settings.hiddenSections || []);

  const issues = [];
  const categoryResults = [];
  const locationConfirmations = [];
  const skillConfirmations = [];

  const addIssue = (issue) => {
    issues.push(issue);
  };

  // =========================================================
  // 1. PERSONAL INFORMATION (10 pts earned strictly; optional fields never reduce score when empty)
  // =========================================================
  const personalPassed = [];
  const personalFailed = [];
  const personalRecs = [];
  let personalEarned = 0;
  let personalMaxWeight = 10.0; // Mandatory: Full Name (3.5) + Email (3.5) + Phone (3.0)
  let personalHasCritical = false;
  let personalHasWarning = false;
  let personalHasUnavailable = false;

  // Name (Required - 3.5)
  const nameCheck = validateFullName(p.fullName);
  if (nameCheck.valid) {
    personalEarned += 3.5;
    personalPassed.push('Full name verified');
  } else {
    personalHasCritical = true;
    personalFailed.push(nameCheck.reason);
    addIssue({
      id: 'personal-invalid-name',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: STATUS.CRITICAL_ERROR,
      title: 'Invalid or missing Full Name',
      what: nameCheck.reason,
      why: 'Recruiters and ATS systems index candidates by name.',
      how: 'Enter your real full name using standard alphabetical characters.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // Email (Required - 3.5)
  const emailCheck = await validateEmailWithMx(p.email, deps);
  if (!emailCheck.syntaxValid) {
    personalHasCritical = true;
    personalFailed.push(emailCheck.reason);
    addIssue({
      id: 'personal-invalid-email',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: STATUS.CRITICAL_ERROR,
      title: p.email?.trim() ? 'Invalid email address' : 'Email address is missing',
      what: emailCheck.reason,
      why: 'Hiring teams cannot contact candidates without a valid email address.',
      how: 'Enter a valid email address such as name@domain.com.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  } else if (emailCheck.mxStatus === STATUS.CRITICAL_ERROR) {
    personalHasCritical = true;
    personalFailed.push(emailCheck.reason);
    addIssue({
      id: 'personal-invalid-email-mx',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: STATUS.CRITICAL_ERROR,
      title: 'Email domain has no mail server (MX)',
      what: emailCheck.reason,
      why: 'Emails sent to a domain without MX records bounce immediately.',
      how: 'Verify the spelling of your email domain.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  } else if (emailCheck.mxStatus === STATUS.VERIFICATION_UNAVAILABLE) {
    personalEarned += 3.5;
    personalPassed.push('Email syntax valid');
    personalRecs.push(emailCheck.ownershipNote);
  } else {
    personalEarned += 3.5;
    personalPassed.push('Email syntax & domain MX verified (mailbox ownership not verified)');
  }

  // Phone (Required - 3.0)
  const phoneCheck = validatePhone(p.phone);
  if (phoneCheck.valid) {
    personalEarned += 3.0;
    personalPassed.push(`International phone valid (${phoneCheck.formatted})`);
  } else {
    personalHasCritical = true;
    personalFailed.push(phoneCheck.reason);
    addIssue({
      id: phoneCheck.provided ? 'personal-invalid-phone' : 'personal-missing-phone',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'critical',
      status: STATUS.CRITICAL_ERROR,
      title: phoneCheck.provided ? 'Invalid phone number or missing country code' : 'Phone number is required',
      what: phoneCheck.reason,
      why: 'Phone number is a mandatory contact field for recruiter outreach and interview scheduling.',
      how: 'Include country code and digits (e.g., +91 98765 43210).',
      suggestedReplacement: phoneCheck.suggestedReplacement,
      targetSection: 'personal',
      canFixWithAi: Boolean(phoneCheck.suggestedReplacement),
      fixAction: phoneCheck.suggestedReplacement
        ? { type: 'apply-field', field: 'phone', value: phoneCheck.suggestedReplacement }
        : undefined,
    });
  }

  // Professional Title (Optional - validated only when provided)
  const titleTrim = String(p.professionalTitle || '').trim();
  if (titleTrim) {
    personalMaxWeight += 1.5;
    if (titleTrim.length >= 2 && !isLikelyRandomString(titleTrim)) {
      personalEarned += 1.5;
      personalPassed.push('Professional title validated');
    } else {
      personalHasWarning = true;
      personalFailed.push(`Professional title "${titleTrim}" looks invalid.`);
      addIssue({
        id: 'personal-invalid-title',
        category: 'personal',
        categoryLabel: 'Personal Information',
        severity: 'warning',
        status: STATUS.NEEDS_IMPROVEMENT,
        title: 'Professional title needs clarity',
        what: `"${titleTrim}" does not read like a clear role headline.`,
        why: 'A clear role title helps recruiters immediately understand your target position.',
        how: 'Enter a concise title such as Full Stack Developer or Software Engineer.',
        targetSection: 'personal',
        canFixWithAi: false,
      });
    }
  }

  // Location (Optional — Real Geocoding; omitted never reduces score)
  const locCheck = await verifyLocationWithGeocoder(p.location, deps);
  if (!locCheck.provided) {
    personalRecs.push('Location omitted (optional unless required by employer).');
  } else if (locCheck.status === STATUS.PASSED) {
    personalMaxWeight += 3.5;
    personalEarned += 3.5;
    personalPassed.push(`Location matched geographically (${locCheck.normalizedLocation})`);
    if (locCheck.requiresConfirmation) {
      locationConfirmations.push({
        original: p.location,
        normalizedLocation: locCheck.normalizedLocation,
        city: locCheck.city,
        state: locCheck.state,
        country: locCheck.country,
        provider: locCheck.provider,
      });
    }
  } else if (locCheck.status === STATUS.VERIFICATION_UNAVAILABLE) {
    personalHasUnavailable = true;
    personalRecs.push(locCheck.message);
  } else {
    personalMaxWeight += 3.5;
    personalHasWarning = true;
    personalFailed.push(locCheck.message);
    addIssue({
      id: 'personal-invalid-location',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid or unverified location',
      what: locCheck.message,
      why: 'Non-geographical or random location text reduces credibility and breaks location filters.',
      how: 'Enter a real City, State, Country (e.g., Jaipur, Rajasthan, India).',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // LinkedIn (Optional — validated only when provided)
  const linkedinCheck = await validateLinkedInUrl(p.linkedin, deps);
  if (!linkedinCheck.provided) {
    personalRecs.push('Optional LinkedIn profile omitted cleanly.');
  } else if (linkedinCheck.status === STATUS.PASSED) {
    personalMaxWeight += 2.5;
    personalEarned += 2.5;
    personalPassed.push(linkedinCheck.ownershipNote);
  } else {
    personalMaxWeight += 2.5;
    personalHasWarning = true;
    personalFailed.push(linkedinCheck.reason);
    addIssue({
      id: 'personal-invalid-linkedin',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid LinkedIn URL',
      what: linkedinCheck.reason,
      why: 'Malformed links break clickable PDF profile navigation.',
      how: 'Provide a full HTTPS URL like https://www.linkedin.com/in/your-handle.',
      suggestedReplacement: linkedinCheck.suggestedReplacement,
      targetSection: 'personal',
      canFixWithAi: Boolean(linkedinCheck.suggestedReplacement),
      fixAction: linkedinCheck.suggestedReplacement
        ? { type: 'apply-field', field: 'linkedin', value: linkedinCheck.suggestedReplacement }
        : undefined,
    });
  }

  // GitHub (Optional — validated only when provided)
  const githubCheck = await validateGitHubProfile(p.github, deps);
  if (!githubCheck.provided) {
    personalRecs.push('Optional GitHub profile omitted cleanly.');
  } else if (githubCheck.status === STATUS.PASSED) {
    personalMaxWeight += 3.5;
    personalEarned += 3.5;
    personalPassed.push(githubCheck.ownershipNote);
  } else {
    personalMaxWeight += 3.5;
    personalHasWarning = true;
    personalFailed.push(githubCheck.reason);
    addIssue({
      id: 'personal-invalid-github',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid GitHub profile URL',
      what: githubCheck.reason,
      why: 'Random text or non-GitHub URLs fail link validation and prevent engineering review.',
      how: 'Use https://github.com/your-username.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // LeetCode (Optional — validated only when provided)
  const leetcodeCheck = await validateLeetCodeUrl(p.leetcode, deps);
  if (!leetcodeCheck.provided) {
    personalRecs.push('Optional LeetCode URL omitted cleanly.');
  } else if (leetcodeCheck.status === STATUS.PASSED) {
    personalMaxWeight += 2.0;
    personalEarned += 2.0;
    personalPassed.push(leetcodeCheck.ownershipNote);
  } else {
    personalMaxWeight += 2.0;
    personalHasWarning = true;
    personalFailed.push(leetcodeCheck.reason);
    addIssue({
      id: 'personal-invalid-leetcode',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid LeetCode URL',
      what: leetcodeCheck.reason,
      why: 'Broken competitive programming links fail PDF link checks.',
      how: 'Use https://leetcode.com/u/your-username or leave optional field blank.',
      suggestedReplacement: leetcodeCheck.suggestedReplacement,
      targetSection: 'personal',
      canFixWithAi: Boolean(leetcodeCheck.suggestedReplacement),
      fixAction: leetcodeCheck.suggestedReplacement
        ? { type: 'apply-field', field: 'leetcode', value: leetcodeCheck.suggestedReplacement }
        : undefined,
    });
  }

  // Portfolio (Optional — omitted never reduces score)
  const portfolioCheck = await validatePublicHttpsUrl(p.portfolio, 'Portfolio URL', deps);
  if (!portfolioCheck.provided) {
    personalPassed.push('Optional portfolio omitted cleanly');
  } else if (portfolioCheck.status === STATUS.PASSED) {
    personalMaxWeight += 3.0;
    personalEarned += 3.0;
    personalPassed.push(portfolioCheck.note || 'Portfolio HTTPS URL verified');
  } else {
    personalMaxWeight += 3.0;
    personalHasWarning = true;
    personalFailed.push(portfolioCheck.reason);
    addIssue({
      id: 'personal-invalid-portfolio',
      category: 'personal',
      categoryLabel: 'Personal Information',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Invalid Portfolio URL',
      what: portfolioCheck.reason,
      why: 'Invalid website strings create broken hyperlinks in exported documents.',
      how: 'Provide a valid HTTPS website URL or leave the optional field blank.',
      targetSection: 'personal',
      canFixWithAi: false,
    });
  }

  // Optional Additional Information (+ Add More Information fields)
  const additionalFieldChecks = [];
  const rawAdditional = Array.isArray(p.additionalFields) ? p.additionalFields : [];
  for (let i = 0; i < rawAdditional.length; i += 1) {
    const field = rawAdditional[i];
    const afCheck = await validateAdditionalPersonalField(field, deps);
    if (!afCheck.provided) continue;
    additionalFieldChecks.push(afCheck);
    personalMaxWeight += 2.0;
    if (afCheck.valid) {
      personalEarned += 2.0;
      personalPassed.push(afCheck.note);
    } else {
      personalHasWarning = true;
      personalFailed.push(afCheck.reason);
      addIssue({
        id: `personal-invalid-additional-${field.id || i}`,
        category: 'personal',
        categoryLabel: 'Personal Information',
        severity: 'warning',
        status: STATUS.NEEDS_IMPROVEMENT,
        title: `Invalid ${afCheck.label}`,
        what: afCheck.reason,
        why: 'Provided optional links and fields must be valid in the exported resume.',
        how: `Enter a valid ${afCheck.label} URL/value, hide this field, or remove it.`,
        targetSection: 'personal',
        canFixWithAi: false,
      });
    }
  }

  const personalScore = Math.min(10, Math.max(0, Math.round((personalEarned / personalMaxWeight) * 10)));
  const personalStatus = personalHasCritical
    ? STATUS.CRITICAL_ERROR
    : personalHasWarning
    ? STATUS.NEEDS_IMPROVEMENT
    : personalHasUnavailable
    ? STATUS.VERIFICATION_UNAVAILABLE
    : STATUS.PASSED;

  categoryResults.push({
    key: 'personal',
    label: 'Personal Information',
    score: personalScore,
    max: 10,
    status: personalStatus,
    applicable: true,
    passedChecks: personalPassed,
    failedChecks: personalFailed,
    recommendations: personalRecs,
    details: {
      locationCheck: locCheck,
      emailCheck,
      phoneCheck,
      linkedinCheck,
      githubCheck,
      leetcodeCheck,
      portfolioCheck,
      additionalFieldChecks,
    },
  });

  // =========================================================
  // 2. EDUCATION (15 pts earned strictly)
  // =========================================================
  const eduList = Array.isArray(resume.education) ? resume.education : [];
  let eduScore = 0;
  const eduPassed = [];
  const eduFailed = [];
  const eduRecs = [];
  let eduHasWarning = false;
  const currentYear = new Date().getFullYear();

  if (eduList.length === 0) {
    eduHasWarning = true;
    eduFailed.push('No education entries provided.');
    addIssue({
      id: 'education-missing',
      category: 'education',
      categoryLabel: 'Education',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Education section is empty',
      what: 'No academic degree or qualification has been entered.',
      why: 'Recruiters and ATS filters check educational background and graduation timeline.',
      how: 'Add your qualification/degree, institution name, start year, end year, and optional CGPA/percentage.',
      targetSection: 'education',
      canFixWithAi: false,
    });
  } else {
    let validEntriesCount = 0;
    for (let i = 0; i < eduList.length; i += 1) {
      const edu = eduList[i];
      const label = edu.degree?.trim() || edu.institution?.trim() || `Education #${i + 1}`;
      let entryPts = 0;

      const degOk = Boolean(edu.degree?.trim() && edu.degree.trim().length >= 2 && !isLikelyRandomString(edu.degree));
      const instOk = Boolean(
        edu.institution?.trim() && edu.institution.trim().length >= 2 && !isLikelyRandomString(edu.institution)
      );

      if (degOk) entryPts += 5;
      else {
        eduHasWarning = true;
        eduFailed.push(`Invalid or missing qualification in "${label}".`);
        addIssue({
          id: `education-degree-${i}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Missing or invalid qualification (${label})`,
          what: 'Qualification / Degree name is missing or invalid.',
          why: 'Clear qualification names help verify academic eligibility.',
          how: 'Enter a valid qualification such as B.Tech in Computer Science & Engineering.',
          targetSection: 'education',
          canFixWithAi: false,
        });
      }

      if (instOk) entryPts += 5;
      else {
        eduHasWarning = true;
        eduFailed.push(`Missing or invalid institution in "${label}".`);
        addIssue({
          id: `education-institution-${i}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Missing or invalid institution (${label})`,
          what: 'Institution name is missing or invalid.',
          why: 'Institution details verify where you studied.',
          how: 'Enter the full school or university name.',
          targetSection: 'education',
          canFixWithAi: false,
        });
      }

      const startP = parseEducationDate(edu.startDate);
      const effectiveEduEnd = edu.currentlyPursuing && !String(edu.endDate || '').trim()
        ? 'Present'
        : edu.endDate;
      const endP = parseEducationDate(effectiveEduEnd);
      if (!startP || !endP) {
        eduHasWarning = true;
        eduFailed.push(`Missing or unparseable dates in "${label}".`);
        addIssue({
          id: `education-dates-${i}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Invalid or missing education dates (${label})`,
          what: 'Start year or end year is missing or invalid.',
          why: 'Dates confirm graduation status or ongoing enrollment.',
          how: 'Provide valid years (e.g., 2024–2028 or check Currently Pursuing).',
          targetSection: 'education',
          canFixWithAi: false,
        });
      } else if (!endP.isOngoing && startP.value > endP.value) {
        eduHasWarning = true;
        eduFailed.push(`Start year (${edu.startDate}) is after end year (${edu.endDate}) in "${label}".`);
        addIssue({
          id: `education-contradictory-dates-${i}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Contradictory education dates (${label})`,
          what: `Start date (${edu.startDate}) is later than end date (${edu.endDate}).`,
          why: 'Contradictory timelines trigger screening flags.',
          how: 'Correct the start and end years so start <= end.',
          targetSection: 'education',
          canFixWithAi: false,
        });
      } else if (
        startP.year < 1950 ||
        startP.year > currentYear + 2 ||
        (!endP.isOngoing && endP.year - startP.year > 10)
      ) {
        eduHasWarning = true;
        eduFailed.push(`Suspicious education duration (${edu.startDate} – ${edu.endDate}) in "${label}".`);
        addIssue({
          id: `education-suspicious-timeline-${i}`,
          category: 'education',
          categoryLabel: 'Education',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Suspicious education timeline (${label})`,
          what: `Timeline (${edu.startDate} – ${edu.endDate}) spans an unusual range.`,
          why: 'Unusual durations look like typographical errors.',
          how: 'Verify the start and end years for this degree.',
          targetSection: 'education',
          canFixWithAi: false,
        });
      } else {
        entryPts += 5;
      }

      // Optional CGPA / Percentage: checked ONLY when enabled & entered; omitted marks/boards/locations NEVER penalize
      const scoreEnabled = edu.showScore !== undefined ? Boolean(edu.showScore) : Boolean(edu.cgpa?.trim());
      if (scoreEnabled && edu.cgpa?.trim()) {
        const cgpaCheck = validateCgpa(edu.cgpa, edu.gradingScale);
        if (!cgpaCheck.valid) {
          entryPts = Math.max(0, entryPts - 2);
          eduHasWarning = true;
          eduFailed.push(cgpaCheck.reason);
          addIssue({
            id: `education-cgpa-${i}`,
            category: 'education',
            categoryLabel: 'Education',
            severity: 'warning',
            status: STATUS.NEEDS_IMPROVEMENT,
            title: `Invalid CGPA / Percentage (${label})`,
            what: cgpaCheck.reason,
            why: 'Academic score exceeds its declared grading scale.',
            how: 'Select the matching grading scale (10.0, 4.0, or percentage) and enter a valid score.',
            targetSection: 'education',
            canFixWithAi: false,
          });
        }
      }

      if (entryPts >= 14) validEntriesCount += 1;
      eduScore = Math.max(eduScore, Math.min(15, Math.round(entryPts)));
    }
    if (!eduHasWarning) {
      eduPassed.push(`Education verified (${validEntriesCount || eduList.length} complete entry/entries)`);
    }
  }

  categoryResults.push({
    key: 'education',
    label: 'Education',
    score: eduScore,
    max: 15,
    status: eduHasWarning ? STATUS.NEEDS_IMPROVEMENT : STATUS.PASSED,
    applicable: true,
    passedChecks: eduPassed,
    failedChecks: eduFailed,
    recommendations: eduRecs,
  });

  // =========================================================
  // 3. TECHNICAL SKILLS (15 pts earned strictly)
  // =========================================================
  let skillsScore = 0;
  const skillsPassed = [];
  const skillsFailed = [];
  const skillsRecs = [];
  let skillsHasWarning = false;

  const skillsObj = resume.skills || {};
  const allSkillEntries = [];
  const seenExact = new Set();
  const seenNormalized = new Map();
  const duplicateList = [];
  const variantRepeatList = [];
  const invalidSkills = [];
  const misclassified = [];
  let populatedCatCount = 0;

  const expandedSkillEntries = [
    ...Object.entries(skillsObj).filter(([cat, list]) => cat !== 'customCategories' && Array.isArray(list)),
    ...(Array.isArray(skillsObj.customCategories)
      ? skillsObj.customCategories
          .filter((cc) => cc && cc.label?.trim() && Array.isArray(cc.items))
          .map((cc) => [`custom:${cc.label.trim()}`, cc.items])
      : []),
  ];

  for (const [cat, list] of expandedSkillEntries) {
    if (!Array.isArray(list)) continue;
    const validInCat = list.filter((s) => String(s || '').trim());
    if (validInCat.length > 0) populatedCatCount += 1;

    for (const raw of list) {
      const s = String(raw || '').trim();
      if (!s) {
        invalidSkills.push('(empty entry)');
        continue;
      }
      if (
        s.length > 45 ||
        /^(none|n\/a|na|null|test|asdf|qwerty)$/i.test(s) ||
        /[!@#$%^&*=]{2,}/.test(s)
      ) {
        invalidSkills.push(s);
      }

      allSkillEntries.push({ cat, name: s });
      const lower = s.toLowerCase();
      if (seenExact.has(lower)) {
        duplicateList.push(s);
      } else {
        seenExact.add(lower);
      }

      const canonical = lower.replace(/\.js$/i, '').replace(/[\s._-]+/g, '');
      if (seenNormalized.has(canonical) && seenNormalized.get(canonical) !== lower) {
        variantRepeatList.push(`${seenNormalized.get(canonical)} / ${s}`);
      } else {
        seenNormalized.set(canonical, lower);
      }

      // Check irrelevant category placement
      for (const [hintCat, hintList] of Object.entries(SKILL_CATEGORY_HINTS)) {
        if (hintCat !== cat && hintList.includes(lower)) {
          if (
            !(cat === 'frameworks' && ['react', 'react.js', 'express', 'express.js', 'next.js', 'django', 'flask'].includes(lower))
          ) {
            misclassified.push(`"${s}" in ${cat} (better under ${hintCat})`);
          }
        }
      }
    }
  }

  if (hiddenSections.has('skills')) {
    skillsHasWarning = true;
    skillsFailed.push('Technical Skills section is hidden.');
    addIssue({
      id: 'skills-hidden',
      category: 'skills',
      categoryLabel: 'Technical Skills',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Technical Skills section is hidden',
      what: 'Your Skills section is toggled hidden.',
      why: 'Technical screeners rely heavily on structured skills.',
      how: 'Unhide Technical Skills in the editor.',
      targetSection: 'skills',
      canFixWithAi: false,
    });
  } else if (allSkillEntries.length === 0) {
    skillsHasWarning = true;
    skillsFailed.push('No technical skills entered.');
    addIssue({
      id: 'skills-empty',
      category: 'skills',
      categoryLabel: 'Technical Skills',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'No technical skills listed',
      what: 'All skill categories are empty.',
      why: 'Skills are a core requirement for technical screening.',
      how: 'Add your verified skills under the structured categories.',
      targetSection: 'skills',
      canFixWithAi: false,
    });
  } else {
    // 1. Quantity (5 pts)
    if (allSkillEntries.length >= 5) {
      skillsScore += 5;
      skillsPassed.push(`${allSkillEntries.length} skills listed`);
    } else {
      skillsScore += 2;
      skillsHasWarning = true;
      skillsFailed.push(`Only ${allSkillEntries.length} skills listed (aim for 5+ verified skills).`);
      addIssue({
        id: 'skills-sparse',
        category: 'skills',
        categoryLabel: 'Technical Skills',
        severity: 'warning',
        status: STATUS.NEEDS_IMPROVEMENT,
        title: 'Technical skills list is brief',
        what: `Only ${allSkillEntries.length} skills listed.`,
        why: 'Listing all your verified languages, tools, and databases improves discoverability.',
        how: 'Add additional technologies you have hands-on experience with.',
        targetSection: 'skills',
        canFixWithAi: false,
      });
    }

    // 2. Categorization (4 pts)
    if ((allSkillEntries.length < 5 || populatedCatCount >= 2) && misclassified.length === 0) {
      skillsScore += 4;
      skillsPassed.push('Skills cleanly categorized');
    } else {
      skillsScore += misclassified.length > 0 ? 1 : 2;
      skillsHasWarning = true;
      const msg = misclassified.length > 0 ? misclassified.join('; ') : 'All skills placed in one category.';
      skillsFailed.push(msg);
      addIssue({
        id: 'skills-categorization',
        category: 'skills',
        categoryLabel: 'Technical Skills',
        severity: 'warning',
        status: STATUS.NEEDS_IMPROVEMENT,
        title: 'Skill categorization needs adjustment',
        what: msg,
        why: 'Properly grouped skills help recruiters scan Frontend, Backend, Databases, and Tools quickly.',
        how: 'Move skills into their matching technical categories.',
        targetSection: 'skills',
        canFixWithAi: false,
      });
    }

    // 3. Deduplication & Clean Formatting (4 pts)
    if (duplicateList.length === 0 && variantRepeatList.length === 0 && invalidSkills.length === 0) {
      skillsScore += 4;
      skillsPassed.push('Zero duplicate or malformed skills');
    } else {
      skillsHasWarning = true;
      if (duplicateList.length > 0 || variantRepeatList.length > 0) {
        const dupDesc = [...new Set([...duplicateList, ...variantRepeatList])].join(', ');
        skillsFailed.push(`Duplicate/repeated skills: ${dupDesc}`);
        addIssue({
          id: 'skills-duplicates',
          category: 'skills',
          categoryLabel: 'Technical Skills',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Duplicate or repeated skills (${dupDesc})`,
          what: `Repeated entries detected: ${dupDesc}.`,
          why: 'Redundant skill entries clutter your resume.',
          how: 'Keep one clean occurrence per skill.',
          targetSection: 'skills',
          canFixWithAi: true,
          fixAction: { type: 'dedupe-skills' },
        });
      }
      if (invalidSkills.length > 0) {
        skillsFailed.push(`Invalid formatting in skills: ${invalidSkills.join(', ')}`);
        addIssue({
          id: 'skills-invalid-format',
          category: 'skills',
          categoryLabel: 'Technical Skills',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: 'Invalid skill formatting detected',
          what: `Unexpected skill tokens: ${invalidSkills.join(', ')}.`,
          why: 'Skills should be concise technology names rather than sentences or placeholders.',
          how: 'Replace placeholders or long phrases with crisp skill tags.',
          targetSection: 'skills',
          canFixWithAi: false,
        });
      }
    }

    // 4. Cross-check projects vs skills (2 pts — NEVER assume skills are false!)
    skillsScore += 2;
    const projCorpus = (resume.projects || [])
      .map((pr) => `${pr.technologiesUsed || ''} ${pr.projectDescription || ''}`)
      .join(' ')
      .toLowerCase();
    const unconfirmedProjectTech = KNOWN_TECH_KEYWORDS.filter(
      (kw) => projCorpus.includes(kw.toLowerCase()) && !seenExact.has(kw.toLowerCase()) && !seenNormalized.has(kw.toLowerCase().replace(/\.js$/, '').replace(/[\s._-]+/g, ''))
    );
    if (unconfirmedProjectTech.length > 0) {
      skillConfirmations.push(...unconfirmedProjectTech.slice(0, 6));
      skillsRecs.push(
        `Your projects mention ${unconfirmedProjectTech.slice(0, 5).join(', ')} — confirm if you want to add them to Skills (never auto-added).`
      );
    }
    skillsPassed.push('No unsupported skills automatically added');
  }

  categoryResults.push({
    key: 'skills',
    label: 'Technical Skills',
    score: Math.min(15, skillsScore),
    max: 15,
    status: skillsHasWarning ? STATUS.NEEDS_IMPROVEMENT : STATUS.PASSED,
    applicable: true,
    passedChecks: skillsPassed,
    failedChecks: skillsFailed,
    recommendations: skillsRecs,
  });

  // =========================================================
  // 4. WORK EXPERIENCE (Optional: Students/Freshers evaluated separately without penalty!)
  // =========================================================
  const rawExpList = Array.isArray(resume.experience) ? resume.experience : [];
  const visibleExpList = hiddenSections.has('experience')
    ? []
    : rawExpList.filter(
        (exp) =>
          exp &&
          !exp.hidden &&
          Boolean(
            exp.jobTitle?.trim() ||
              exp.company?.trim() ||
              exp.responsibilities?.trim() ||
              exp.achievements?.trim() ||
              exp.technologiesUsed?.trim()
          )
      );
  const internList = hiddenSections.has('internships')
    ? []
    : (Array.isArray(resume.internships) ? resume.internships : []).filter(
        (it) => it && Boolean(it.role?.trim() || it.company?.trim() || it.description?.trim())
      );

  const isFresherNoExp = visibleExpList.length === 0;
  const hasOngoingEdu = eduList.some((e) => {
    if (e?.currentlyPursuing) return true;
    const endParsed = parseEducationDate(e?.endDate);
    return Boolean(endParsed && (endParsed.isOngoing || endParsed.year >= currentYear));
  });
  const careerProfileType = !isFresherNoExp
    ? 'experienced'
    : hasOngoingEdu || (resume.coursework || []).length > 0 || internList.length > 0
    ? 'student'
    : 'fresher';

  const atsProfile = {
    profileType: careerProfileType,
    profileLabel:
      careerProfileType === 'experienced'
        ? 'Experienced Professional'
        : careerProfileType === 'student'
        ? 'Student Profile'
        : 'Fresher Profile',
    experienceRequired: false,
    evaluatedCriteria:
      careerProfileType === 'experienced'
        ? ['Personal Information', 'Education', 'Work Experience', 'Projects', 'Technical Skills', 'Credentials', 'ATS Formatting']
        : [
            'Education',
            'Technical Skills',
            'Academic Projects',
            ...(internList.length > 0 ? ['Internships'] : []),
            ...((resume.certifications || []).length > 0 ? ['Certifications'] : []),
            ...((resume.achievements || []).length > 0 ? ['Achievements'] : []),
          ],
    experienceNote: isFresherNoExp
      ? 'Work Experience omitted or empty — evaluated on Education, Technical Skills, Academic Projects, Internships & Credentials without penalty.'
      : `Evaluated ${visibleExpList.length} active professional role(s) alongside Education, Skills, and Projects.`,
  };

  let expScore = 0;
  let expMax = 10;
  let expStatus = STATUS.PASSED;
  const expPassed = [];
  const expFailed = [];
  const expRecs = [];

  if (isFresherNoExp) {
    expStatus = STATUS.NOT_APPLICABLE;
    expMax = 0;
    expPassed.push(
      internList.length > 0
        ? `${atsProfile.profileLabel}: ${internList.length} internship(s), academic projects, skills & education evaluated cleanly (no work experience penalty).`
        : `${atsProfile.profileLabel}: evaluated on Education, Technical Skills & Academic Projects — zero penalty for missing work experience.`
    );
  } else {
    let bestExpPts = 0;
    let expHasWarning = false;
    for (let i = 0; i < visibleExpList.length; i += 1) {
      const exp = visibleExpList[i];
      const label = [exp.jobTitle, exp.company].filter(Boolean).join(' at ') || `Experience #${i + 1}`;
      let pts = 0;

      if (exp.company?.trim() && !isLikelyRandomString(exp.company)) pts += 2;
      else {
        expHasWarning = true;
        expFailed.push(`Missing or invalid company in "${label}".`);
      }

      if (exp.jobTitle?.trim() && !isLikelyRandomString(exp.jobTitle)) pts += 2;
      else {
        expHasWarning = true;
        expFailed.push(`Missing or invalid job title in "${label}".`);
      }

      const effectiveEnd = exp.currentlyWorking ? 'Present' : exp.endDate;
      const sD = parseEducationDate(exp.startDate);
      const eD = parseEducationDate(effectiveEnd);
      if (sD && eD && (eD.isOngoing || sD.value <= eD.value)) pts += 2;
      else {
        expHasWarning = true;
        expFailed.push(`Invalid or missing dates in "${label}".`);
        addIssue({
          id: `experience-dates-${i}`,
          category: 'experience',
          categoryLabel: 'Experience',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Invalid employment dates (${label})`,
          what: 'Employment start or end date is invalid or contradictory.',
          why: 'Dates establish accurate tenure.',
          how: 'Provide chronological start and end dates (or check Currently Working).',
          targetSection: 'experience',
          canFixWithAi: false,
        });
      }

      if (exp.responsibilities?.trim() && exp.responsibilities.trim().length >= 30) pts += 2;
      else {
        expHasWarning = true;
        expFailed.push(`Responsibilities too brief or missing in "${label}".`);
        addIssue({
          id: `experience-resp-${i}`,
          category: 'experience',
          categoryLabel: 'Experience',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Strengthen responsibilities (${label})`,
          what: 'Responsibilities field is blank or lacks technical detail.',
          why: 'Clear bullet points demonstrate day-to-day scope and impact.',
          how: 'Describe systems built, scale handled, and key outcomes.',
          targetSection: 'experience',
          canFixWithAi: Boolean(exp.responsibilities?.trim()),
          fixAction: exp.responsibilities?.trim()
            ? { type: 'rewrite-experience', index: i, field: 'responsibilities' }
            : undefined,
        });
      }

      if (exp.achievements?.trim()) pts += 2;
      else {
        expHasWarning = true;
        expFailed.push(`Achievements empty in "${label}".`);
        addIssue({
          id: `experience-ach-${i}`,
          category: 'experience',
          categoryLabel: 'Experience',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Add measurable achievements (${label})`,
          what: 'No achievements listed for this role.',
          why: 'Quantified outcomes elevate resumes above generic descriptions.',
          how: 'Add metrics such as latency reductions, cost savings, or user growth.',
          targetSection: 'experience',
          canFixWithAi: false,
        });
      }
      bestExpPts = Math.max(bestExpPts, pts);
    }
    expScore = Math.min(10, bestExpPts);
    expStatus = expHasWarning ? STATUS.NEEDS_IMPROVEMENT : STATUS.PASSED;
    if (!expHasWarning) expPassed.push(`Work experience verified (${visibleExpList.length} role(s))`);
  }

  categoryResults.push({
    key: 'experience',
    label: 'Experience',
    score: expScore,
    max: expMax,
    status: expStatus,
    applicable: !isFresherNoExp,
    passedChecks: expPassed,
    failedChecks: expFailed,
    recommendations: expRecs,
  });

  if (isFresherNoExp && internList.length > 0) {
    let internValid = 0;
    const internFailed = [];
    for (let i = 0; i < internList.length; i += 1) {
      const it = internList[i];
      if (it.company?.trim() && it.role?.trim() && it.description?.trim()) internValid += 1;
      else internFailed.push(`Internship #${i + 1} is missing role, company, or description.`);
    }
    const allInternOk = internValid === internList.length;
    categoryResults.push({
      key: 'internships',
      label: 'Internships (Optional)',
      score: allInternOk ? 10 : Math.max(5, Math.round((internValid / internList.length) * 10)),
      max: 10,
      status: allInternOk ? STATUS.PASSED : STATUS.NEEDS_IMPROVEMENT,
      applicable: true,
      passedChecks: allInternOk ? [`${internList.length} internship(s) verified cleanly`] : [],
      failedChecks: internFailed,
      recommendations: [],
    });
  }

  // =========================================================
  // 5. PROJECTS (20 pts earned strictly, plus fresher project emphasis)
  // =========================================================
  const projList = Array.isArray(resume.projects) ? resume.projects : [];
  let projScore = 0;
  const projMax = 20;
  const projPassed = [];
  const projFailed = [];
  const projRecs = [];
  let projHasWarning = false;
  let projHasUnavailable = false;

  if (projList.length === 0) {
    if (internList.length > 0) {
      projScore = 10;
      projHasWarning = true;
      projFailed.push('No standalone projects listed (internships present).');
    } else {
      projScore = 0;
      projHasWarning = true;
      projFailed.push('No projects added.');
    }
    addIssue({
      id: 'projects-missing',
      category: 'projects',
      categoryLabel: 'Projects',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'No projects added',
      what: 'Your Projects section is empty.',
      why: isFresherNoExp
        ? 'With no work experience, projects are essential proof of practical engineering skills.'
        : 'Projects highlight hands-on architecture and initiative.',
      how: 'Add 1–3 projects with technologies, role, clear implementation bullets, and optional links.',
      targetSection: 'projects',
      canFixWithAi: false,
    });
  } else {
    let bestProjPts = 0;
    for (let i = 0; i < projList.length; i += 1) {
      const proj = projList[i];
      const label = proj.projectName?.trim() || `Project #${i + 1}`;
      let pts = 0;

      if (proj.projectName?.trim() && !isLikelyRandomString(proj.projectName)) pts += 3;
      else {
        projHasWarning = true;
        projFailed.push(`Missing or invalid project title (Entry #${i + 1}).`);
      }

      if (proj.projectRole?.trim() && !isLikelyRandomString(proj.projectRole)) pts += 2;
      else {
        projHasWarning = true;
        projFailed.push(`Missing role for "${label}".`);
        addIssue({
          id: `projects-role-${i}`,
          category: 'projects',
          categoryLabel: 'Projects',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Missing project role (${label})`,
          what: `Project role is blank for "${label}".`,
          why: 'Clarifying your role (e.g., Lead Developer, Backend Engineer) defines individual ownership.',
          how: 'Add your specific role in this project.',
          targetSection: 'projects',
          canFixWithAi: false,
        });
      }

      if (proj.technologiesUsed?.trim() && proj.technologiesUsed.trim().length >= 2) pts += 3;
      else {
        projHasWarning = true;
        projFailed.push(`Missing technologies in "${label}".`);
        addIssue({
          id: `projects-tech-${i}`,
          category: 'projects',
          categoryLabel: 'Projects',
          severity: 'warning',
          status: STATUS.NEEDS_IMPROVEMENT,
          title: `Technologies missing (${label})`,
          what: `No technologies listed for "${label}".`,
          why: 'Recruiters scan project tech stacks immediately.',
          how: 'List the frameworks, languages, and databases used.',
          targetSection: 'projects',
          canFixWithAi: false,
        });
      }

      const descAnalysis = analyzeProjectDescriptionQuality(proj);
      pts += descAnalysis.score;
      if (descAnalysis.isVague || descAnalysis.reasons.length > 0) {
        if (descAnalysis.isVague) {
          projHasWarning = true;
          projFailed.push(...descAnalysis.reasons);
          addIssue({
            id: `projects-vague-desc-${i}`,
            category: 'projects',
            categoryLabel: 'Projects',
            severity: 'warning',
            status: STATUS.NEEDS_IMPROVEMENT,
            title: !proj.projectDescription?.trim()
              ? `Empty project description (${label})`
              : `Weak or vague project description (${label})`,
            what: descAnalysis.reasons[0],
            why: 'Vague descriptions like "Made a website using HTML and CSS" fail to demonstrate engineering depth.',
            how: 'Describe what problem you solved, technical architecture/APIs used, and concrete outcomes.',
            targetSection: 'projects',
            canFixWithAi: Boolean(proj.projectName?.trim() || proj.projectDescription?.trim()),
            fixAction: { type: 'improve-project', index: i },
          });
        } else {
          projRecs.push(...descAnalysis.reasons);
        }
      }

      // GitHub repo link (2 pts)
      if (!proj.githubLink?.trim()) {
        pts += 2; // Optional when omitted
      } else {
        const repoCheck = await validateGitHubRepo(proj.githubLink, deps);
        if (repoCheck.status === STATUS.PASSED) {
          pts += 2;
          if (repoCheck.availabilityStatus === STATUS.VERIFICATION_UNAVAILABLE) {
            projHasUnavailable = true;
            projRecs.push(repoCheck.note);
          } else if (repoCheck.note) {
            projPassed.push(repoCheck.note);
          }
        } else {
          projHasWarning = true;
          projFailed.push(repoCheck.reason);
          addIssue({
            id: `projects-github-${i}`,
            category: 'projects',
            categoryLabel: 'Projects',
            severity: 'warning',
            status: STATUS.NEEDS_IMPROVEMENT,
            title: `Invalid or inaccessible GitHub repository (${label})`,
            what: repoCheck.reason,
            why: 'Broken repository links fail clickable PDF checks.',
            how: 'Provide a valid public https://github.com/owner/repo URL.',
            targetSection: 'projects',
            canFixWithAi: false,
          });
        }
      }

      // Live demo link (2 pts)
      if (!proj.liveDemoLink?.trim()) {
        pts += 2; // Optional when omitted
      } else {
        const demoCheck = await validatePublicHttpsUrl(proj.liveDemoLink, `Live Demo (${label})`, deps);
        if (demoCheck.status === STATUS.PASSED) {
          pts += 2;
          if (demoCheck.availabilityStatus === STATUS.VERIFICATION_UNAVAILABLE) {
            projHasUnavailable = true;
            projRecs.push(demoCheck.note);
          }
        } else {
          projHasWarning = true;
          projFailed.push(demoCheck.reason);
          addIssue({
            id: `projects-demo-${i}`,
            category: 'projects',
            categoryLabel: 'Projects',
            severity: 'warning',
            status: STATUS.NEEDS_IMPROVEMENT,
            title: `Invalid or unreachable Live Demo (${label})`,
            what: demoCheck.reason,
            why: 'Live demo URLs must use valid HTTPS syntax and point to a working page.',
            how: 'Fix the demo URL or remove it if the deployment is offline.',
            targetSection: 'projects',
            canFixWithAi: false,
          });
        }
      }

      bestProjPts = Math.max(bestProjPts, Math.min(20, pts));
    }

    // Fresher bonus/check: if fresher & >= 2 solid projects, reward full depth; if only 1 brief project, note
    if (isFresherNoExp && projList.length === 1 && bestProjPts < 16) {
      projRecs.push('As a fresher, adding a second detailed project further strengthens your portfolio.');
    }

    projScore = bestProjPts;
    if (!projHasWarning) {
      projPassed.push(`Projects verified (${projList.length} project(s) with technical depth)`);
    }
  }

  categoryResults.push({
    key: 'projects',
    label: 'Projects',
    score: Math.min(20, Math.round(projScore)),
    max: projMax,
    status: projHasWarning
      ? STATUS.NEEDS_IMPROVEMENT
      : projHasUnavailable
      ? STATUS.VERIFICATION_UNAVAILABLE
      : STATUS.PASSED,
    applicable: true,
    passedChecks: projPassed,
    failedChecks: projFailed,
    recommendations: projRecs,
  });

  // =========================================================
  // 6. CERTIFICATIONS & ACHIEVEMENTS (10 pts when provided, NOT APPLICABLE when omitted/hidden — zero penalty!)
  // =========================================================
  const certList = Array.isArray(resume.certifications) ? resume.certifications : [];
  const achList = Array.isArray(resume.achievements) ? resume.achievements : [];
  const bothCredsHidden = hiddenSections.has('certifications') && hiddenSections.has('achievements');

  let credScore = 0;
  let credMax = 10;
  let credStatus = STATUS.PASSED;
  let credApplicable = true;
  const credPassed = [];
  const credFailed = [];
  const credRecs = [];

  if (bothCredsHidden || (certList.length === 0 && achList.length === 0)) {
    credStatus = STATUS.NOT_APPLICABLE;
    credMax = 0;
    credApplicable = false;
    credPassed.push(
      bothCredsHidden
        ? 'Optional Certifications & Achievements hidden by user.'
        : 'Optional Certifications & Achievements not added (no score penalty).'
    );
  } else {
    let credHasWarning = false;
    let validCerts = 0;
    for (let i = 0; i < certList.length; i += 1) {
      const c = certList[i];
      const ok = Boolean(c.certificationName?.trim() && c.issuingOrganization?.trim());
      if (ok) validCerts += 1;
      else {
        credHasWarning = true;
        credFailed.push(`Incomplete certification #${i + 1}.`);
      }
      if (c.credentialLink?.trim()) {
        const u = await validatePublicHttpsUrl(c.credentialLink, 'Credential URL', deps);
        if (u.status !== STATUS.PASSED) {
          credHasWarning = true;
          credFailed.push(u.reason);
          addIssue({
            id: `cert-url-${i}`,
            category: 'credentials',
            categoryLabel: 'Certifications & Achievements',
            severity: 'warning',
            status: STATUS.NEEDS_IMPROVEMENT,
            title: `Invalid certification URL (${c.certificationName || `#${i + 1}`})`,
            what: u.reason,
            why: 'Broken credential URLs fail verification.',
            how: 'Provide a valid HTTPS verification link.',
            targetSection: 'certifications',
            canFixWithAi: false,
          });
        }
      }
    }
    let validAch = 0;
    for (let i = 0; i < achList.length; i += 1) {
      const a = achList[i];
      if (a.title?.trim() && a.description?.trim()) validAch += 1;
      else {
        credHasWarning = true;
        credFailed.push(`Missing achievement description for "${a.title || `#${i + 1}`}".`);
      }
    }
    let credEarned = 0;
    let credTotal = 0;
    if (certList.length > 0) {
      credTotal += 5;
      credEarned += validCerts === certList.length && !credHasWarning ? 5 : 2;
    }
    if (achList.length > 0) {
      credTotal += 5;
      credEarned += validAch === achList.length ? 5 : 2;
    }

    credScore = credTotal > 0 ? Math.min(10, Math.round((credEarned / credTotal) * 10)) : 10;
    credStatus = credHasWarning ? STATUS.NEEDS_IMPROVEMENT : STATUS.PASSED;
    if (!credHasWarning) credPassed.push('Certifications & Achievements verified');
  }

  categoryResults.push({
    key: 'credentials',
    label: 'Certifications & Achievements',
    score: credScore,
    max: credMax,
    status: credStatus,
    applicable: credApplicable,
    passedChecks: credPassed,
    failedChecks: credFailed,
    recommendations: credRecs,
  });

  // =========================================================
  // 7. ATS FORMATTING & READABILITY (20 pts earned strictly)
  // =========================================================
  let atsScore = 0;
  const atsPassed = [];
  const atsFailed = [];
  const atsRecs = [];
  let atsHasCritical = false;
  let atsHasWarning = false;

  const twoColTemplates = new Set(['two-column-modern', 'creative-professional']);
  if (!twoColTemplates.has(resume.templateSlug)) {
    atsScore += 4;
    atsPassed.push('Single-column ATS-parseable layout active');
  } else {
    atsScore += 2;
    atsHasWarning = true;
    atsFailed.push('Two-column layout may reorder text in older legacy ATS parsers.');
    addIssue({
      id: 'ats-two-column',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Two-column template selected',
      what: 'Current template uses a two-column split layout.',
      why: 'Some older ATS parsers read multi-column PDFs out of order.',
      how: 'Use ATS-Friendly Classic for strict ATS portals, or keep for direct recruiter review.',
      targetSection: 'design',
      canFixWithAi: true,
      fixAction: { type: 'switch-ats-classic' },
    });
  }

  const fontSize = Number(settings.fontSize || 10.5);
  const lineSpacing = Number(settings.lineSpacing || 1.45);
  if (fontSize >= 9.5 && fontSize <= 12 && lineSpacing >= 1.25) {
    atsScore += 4;
    atsPassed.push(`Readable typography (${fontSize}pt, ${lineSpacing} line spacing)`);
  } else {
    atsHasWarning = true;
    atsFailed.push(`Font size (${fontSize}pt) or line spacing (${lineSpacing}) outside readable range.`);
    addIssue({
      id: 'ats-typography',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Typography outside optimal readability range',
      what: `Font size is ${fontSize}pt with ${lineSpacing} line spacing.`,
      why: 'Tight or oversized typography hurts human readability and page breaks.',
      how: 'Reset typography to 10.5pt and 1.45 line spacing.',
      targetSection: 'design',
      canFixWithAi: true,
      fixAction: { type: 'reset-typography' },
    });
  }

  const pageMargin = Number(settings.pageMargin || 14);
  if (pageMargin >= 10 && pageMargin <= 22) {
    atsScore += 4;
    atsPassed.push(`A4 print margins valid (${pageMargin}mm)`);
  } else {
    atsHasWarning = true;
    atsFailed.push(`Margins (${pageMargin}mm) outside 10–22mm safe A4 range.`);
  }

  const hasOptionalContent = [
    ...(resume.internships || []),
    ...(resume.publications || []),
    ...(resume.coursework || []),
    ...(resume.leadership || []),
    ...(resume.awards || []),
    ...(resume.research || []),
    ...(resume.hobbies || []),
    ...(resume.memberships || []),
    ...(resume.references || []),
    ...(resume.volunteer || []),
    ...(resume.languages || []),
    ...((resume.customSections || []).flatMap((cs) => cs.entries || [])),
  ].length > 0;

  const hasBodyContent =
    Boolean(resume.summary?.professionalSummary?.trim() || resume.summary?.careerObjective?.trim()) ||
    eduList.length > 0 ||
    visibleExpList.length > 0 ||
    projList.length > 0 ||
    allSkillEntries.length > 0 ||
    hasOptionalContent;

  if (hasBodyContent) {
    atsScore += 4;
    atsPassed.push('Standard structured resume sections present');
  } else {
    atsHasCritical = true;
    atsFailed.push('Resume body has no content sections.');
    addIssue({
      id: 'ats-empty-body',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting',
      severity: 'critical',
      status: STATUS.CRITICAL_ERROR,
      title: 'Resume has no body content',
      what: 'No summary, education, skills, projects, or experience content found.',
      why: 'A resume without content sections cannot pass validation.',
      how: 'Add Education, Skills, and Projects or Work Experience.',
      targetSection: 'education',
      canFixWithAi: false,
    });
  }

  if (domAudit?.inspected) {
    const overlapOk = (domAudit.overlaps || []).length === 0;
    const clippedOk = (domAudit.clippedPages || []).length === 0;
    const orderOk = domAudit.readingOrderOk !== false && domAudit.hierarchyOk !== false;
    if (overlapOk && clippedOk && orderOk) {
      atsScore += 4;
      atsPassed.push('Zero overlapping blocks, zero clipped text, verified reading order');
    } else {
      if (!overlapOk || !clippedOk) {
        atsHasCritical = true;
        const msg = [...(domAudit.overlaps || []), ...(domAudit.clippedPages || []).map((pg) => `Clipped content on page ${pg}`)].join('; ');
        atsFailed.push(msg);
        addIssue({
          id: 'ats-layout-broken',
          category: 'atsFormatting',
          categoryLabel: 'ATS Formatting',
          severity: 'critical',
          status: STATUS.CRITICAL_ERROR,
          title: 'Overlapping or clipped layout detected',
          what: msg,
          why: 'Overlapping or clipped blocks render unreadable text in exported files.',
          how: 'Reset spacing/margins or trim oversized blocks.',
          targetSection: 'design',
          canFixWithAi: true,
          fixAction: { type: 'reset-typography' },
        });
      } else {
        atsScore += 2;
        atsHasWarning = true;
        atsFailed.push('Reading order or heading hierarchy warning.');
      }
    }
  } else {
    atsScore += 4;
  }

  // Grammar & Readability Deterministic Audit
  const grammarAudit = evaluateGrammarAndReadability(resume);
  if (grammarAudit.status === STATUS.PASSED) {
    atsPassed.push(...grammarAudit.passedChecks);
  } else if (grammarAudit.status === STATUS.NEEDS_IMPROVEMENT) {
    atsScore = Math.max(0, atsScore - 2);
    atsHasWarning = true;
    atsFailed.push(...grammarAudit.issuesFound);
    addIssue({
      id: 'ats-grammar-readability',
      category: 'atsFormatting',
      categoryLabel: 'ATS Formatting & Readability',
      severity: 'warning',
      status: STATUS.NEEDS_IMPROVEMENT,
      title: 'Grammar or readability improvements recommended',
      what: grammarAudit.issuesFound.join(' '),
      why: 'Typos, lowercase "i", and dense wall-of-text paragraphs hurt recruiter readability.',
      how: 'Fix spelling/capitalization errors or use the Bullets / Grammar buttons in the editor.',
      targetSection: 'projects',
      canFixWithAi: false,
    });
  }

  atsRecs.push(
    'Note: Passing formatting checks verifies structural readability — it does not guarantee acceptance by an individual employer’s ATS.'
  );

  categoryResults.push({
    key: 'atsFormatting',
    label: 'ATS Formatting and Readability',
    score: Math.min(20, atsScore),
    max: 20,
    status: atsHasCritical
      ? STATUS.CRITICAL_ERROR
      : atsHasWarning
      ? STATUS.NEEDS_IMPROVEMENT
      : STATUS.PASSED,
    applicable: true,
    passedChecks: atsPassed,
    failedChecks: atsFailed,
    recommendations: atsRecs,
  });

  // =========================================================
  // FINAL DETERMINISTIC SCORE & APPROVAL STATE
  // =========================================================
  const earnedTotal = categoryResults.reduce((acc, c) => acc + (c.applicable ? c.score : 0), 0);
  const maxTotal = categoryResults.reduce((acc, c) => acc + (c.applicable ? c.max : 0), 0);
  const overallScore = maxTotal > 0 ? Math.min(100, Math.round((earnedTotal / maxTotal) * 100)) : 0;

  const criticalErrors = issues.filter((i) => i.severity === 'critical');
  const warnings = issues.filter((i) => i.severity === 'warning');

  let approvalState = 'READY';
  if (criticalErrors.length > 0) approvalState = 'ACTION REQUIRED';
  else if (warnings.length > 0) approvalState = 'NEEDS IMPROVEMENT';

  return {
    overallScore,
    approvalState,
    analyzedAt: new Date().toISOString(),
    categories: categoryResults,
    issues,
    criticalErrors,
    warnings,
    passedChecks: categoryResults.flatMap((c) => c.passedChecks),
    locationConfirmations,
    skillConfirmations,
    isFresherProfile: isFresherNoExp,
    atsProfile,
    scoreNote:
      'Deterministic Resume Quality Score based on data validity, completeness, and formatting rules. This is separate from a Job Description Match Score and does not predict an employer ATS outcome.',
  };
}
