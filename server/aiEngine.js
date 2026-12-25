import { GoogleGenAI } from '@google/genai';

const ROLE_SKILL_LIBRARY = {
  engineer: {
    core: ['TypeScript & JavaScript', 'React & Next.js', 'Node.js & REST APIs', 'System Design', 'SQL & NoSQL Databases'],
    tools: ['Git & GitHub Actions', 'Docker', 'Tailwind CSS', 'Vite', 'AWS / Vercel'],
    soft: ['Technical Leadership', 'Agile Delivery', 'Code Mentorship', 'Problem Decomposition']
  },
  designer: {
    core: ['Product Design (UX/UI)', 'Design Systems', 'User Research', 'Interaction Prototyping', 'Information Architecture'],
    tools: ['Figma', 'Framer', 'Adobe Creative Cloud', 'Linear', 'Maze'],
    soft: ['Design Storytelling', 'Stakeholder Alignment', 'Visual Craft', 'Workshop Facilitation']
  },
  data: {
    core: ['Python & SQL', 'Machine Learning', 'Statistical Modeling', 'Data Pipelines (ETL)', 'Experimentation & A/B Testing'],
    tools: ['PyTorch / scikit-learn', 'dbt', 'BigQuery / Snowflake', 'Jupyter', 'Tableau / Looker'],
    soft: ['Analytical Communication', 'Business Framing', 'Data Governance', 'Cross-Team Collaboration']
  },
  marketing: {
    core: ['Growth Strategy', 'SEO & Content Systems', 'Lifecycle Marketing', 'Paid Acquisition', 'Conversion Optimization'],
    tools: ['GA4', 'HubSpot', 'Webflow', 'Ahrefs', 'Notion'],
    soft: ['Brand Voice', 'Executive Reporting', 'Audience Empathy', 'Creative Direction']
  },
  product: {
    core: ['Product Strategy', 'Roadmap Prioritization', 'Customer Discovery', 'Metrics & Analytics', 'Go-To-Market Execution'],
    tools: ['Linear / Jira', 'Figma', 'Amplitude', 'SQL', 'Notion'],
    soft: ['Stakeholder Management', 'Clear Writing', 'Trade-Off Framing', 'Team Alignment']
  },
  creator: {
    core: ['Brand Identity', 'Editorial Direction', 'Digital Campaigns', 'Visual Storytelling', 'Motion & Web Design'],
    tools: ['Figma', 'After Effects', 'Premiere Pro', 'Lightroom', 'Webflow'],
    soft: ['Creative Leadership', 'Client Communication', 'Art Direction', 'Iterative Craft']
  }
};

function detectRoleDomain(role = '', notes = '') {
  const text = `${role} ${notes}`.toLowerCase();
  if (/(design|ux|ui|product designer|brand|graphic|illustrator)/.test(text)) return 'designer';
  if (/(data|ml|machine learning|analytics|scientist|ai researcher)/.test(text)) return 'data';
  if (/(market|growth|seo|content|copy|social media)/.test(text)) return 'marketing';
  if (/(product manager|pm\b|founder|consultant|operations|strategy)/.test(text)) return 'product';
  if (/(video|photo|creative director|film|writer|artist|creator)/.test(text)) return 'creator';
  return 'engineer';
}

function extractMetrics(text = '') {
  const matches = text.match(/(\b\d+(?:\.\d+)?[%+kKmMbB]?\b|\$\d+(?:\.\d+)?[kKmMbB]?)/g) || [];
  return [...new Set(matches)].slice(0, 3);
}

function sentenceCase(str = '') {
  const trimmed = str.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function stripEndPunctuation(str = '') {
  return str.trim().replace(/[.!?]+$/, '');
}

const TONE_TEMPLATES = {
  executive: {
    headline: (role, domain) => {
      const map = {
        engineer: `Building reliable software that scales teams and revenue.`,
        designer: `Turning complex products into calm, intuitive experiences.`,
        data: `Transforming raw data into decisive business momentum.`,
        marketing: `Scaling brands through sharp positioning and measurable growth.`,
        product: `Shipping high-impact products from strategy through adoption.`,
        creator: `Crafting memorable visual systems that elevate ambitious brands.`
      };
      return map[domain] || `Delivering measurable craft as a ${role || 'modern specialist'}.`;
    },
    subheadline: (role, exp, location, snippet) =>
      `${role || 'Multidisciplinary Specialist'} with ${exp}+ years${location ? ` based in ${location}` : ''} — ${snippet}.`,
    closing: `I prioritize clarity, ownership, and measurable outcomes over buzzwords — partnering with teams who care deeply about how their work performs in the real world.`
  },
  creative: {
    headline: (_role, domain) => {
      const map = {
        engineer: `Code with taste. Interfaces built to feel alive.`,
        designer: `Editorial clarity meets bold, expressive interaction.`,
        data: `Making complex patterns unmistakable, useful, and human.`,
        marketing: `Stories people remember. Systems that quietly convert.`,
        product: `Zero-to-one builder obsessed with detail and momentum.`,
        creator: `Distinctive visual worlds for brands that refuse to blend in.`
      };
      return map[domain] || `Thoughtful work shaped at the intersection of craft and technology.`;
    },
    subheadline: (role, exp, _location, snippet) =>
      `${exp}+ years crafting sharp digital work as a ${role || 'creative builder'}. ${sentenceCase(snippet)}.`,
    closing: `My favorite projects live right where strong aesthetic instincts meet practical execution — simple on the surface, unforgettable in use.`
  },
  technical: {
    headline: (role, domain) => {
      const map = {
        engineer: `Engineering fast, maintainable systems from database to UI.`,
        designer: `Systematic UX architecture backed by real-world prototyping.`,
        data: `Production ML pipelines, crisp metrics, and reproducible insight.`,
        marketing: `Full-funnel experimentation grounded in attribution and data.`,
        product: `Technical product leadership bridging architecture and outcomes.`,
        creator: `Precision digital production built for modern web standards.`
      };
      return map[domain] || `Focused ${role || 'specialist'} shipping resilient, well-tested solutions.`;
    },
    subheadline: (role, exp, location, snippet) =>
      `${role || 'Software Specialist'} · ${exp}+ yrs experience${location ? ` · ${location}` : ''}. ${sentenceCase(snippet)}.`,
    closing: `I favor simple architectures, tight feedback loops, and measurable performance improvements that compound over time.`
  },
  minimal: {
    headline: (role) => `${role || 'Independent Specialist'}. Clear work, lasting impact.`,
    subheadline: (_role, exp, location, snippet) =>
      `${exp}+ years${location ? ` in ${location}` : ''}. ${sentenceCase(snippet)}.`,
    closing: `Focused on doing fewer things exceptionally well.`
  }
};

function recommendTemplate(domain, tone) {
  if (domain === 'designer' || domain === 'creator') {
    return tone === 'creative' ? 'studio' : 'editorial';
  }
  if (domain === 'engineer' || domain === 'data') {
    return tone === 'technical' ? 'terminal' : 'bento';
  }
  return tone === 'minimal' ? 'bento' : 'editorial';
}

function localGenerateFullCopy(payload) {
  const {
    name = '',
    role = 'Product Builder',
    location = '',
    yearsExp = '3',
    rawNotes = '',
    tone = 'executive',
    projectsCount = 0
  } = payload;

  const domain = detectRoleDomain(role, rawNotes);
  const safeTone = TONE_TEMPLATES[tone] ? tone : 'executive';
  const cfg = TONE_TEMPLATES[safeTone];
  const exp = String(yearsExp || '3').replace(/[^\d]/g, '') || '3';
  const cleanNotes = rawNotes.replace(/\s+/g, ' ').trim();
  const firstSentence = cleanNotes
    ? stripEndPunctuation(cleanNotes.split(/(?<=[.!?])\s+/)[0]).slice(0, 125)
    : `focused on turning ambitious ideas into polished, real-world results`;

  const displayName = name.trim() || 'I';
  const heroHeadline = cfg.headline(role, domain);
  const heroSubheadline = cfg.subheadline(role, exp, location, firstSentence);

  const para1 = cleanNotes
    ? `${displayName === 'I' ? 'I am' : `${displayName} is`} a ${role} with ${exp}+ years of experience. ${sentenceCase(stripEndPunctuation(cleanNotes))}.`
    : `As a ${role} with over ${exp} years of hands-on experience, I help teams bridge strategy and execution to ship products people genuinely enjoy using.`;

  const para2 = cfg.closing;
  const bio = `${para1}\n\n${para2}`;

  const nums = extractMetrics(cleanNotes);
  const highlights = [
    { value: `${exp}+ yrs`, label: 'Experience' },
    { value: nums[0] ? nums[0] : `${Math.max(projectsCount, 8)}+`, label: nums[0] ? 'Key Impact' : 'Projects Delivered' },
    { value: nums[1] ? nums[1] : '99%', label: nums[1] ? 'Measured Gain' : 'Delivery Quality' }
  ];

  const skillSet = ROLE_SKILL_LIBRARY[domain];
  const recruiterPitch = `${role} (${exp}+ yrs)${location ? ` in ${location}` : ''} — ${firstSentence.toLowerCase()}.`;

  return {
    heroHeadline,
    heroSubheadline,
    bio,
    recruiterPitch,
    highlights,
    suggestedSkills: skillSet,
    recommendedTemplate: recommendTemplate(domain, safeTone),
    providerUsed: 'local',
    note: 'Generated instantly with FolioForge Free Local AI.'
  };
}

function localPolishBullets(bulletsText = '', role = '') {
  const verbs = ['Spearheaded', 'Architected', 'Delivered', 'Streamlined', 'Scaled', 'Engineered', 'Launched'];
  const lines = String(bulletsText)
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      bullets: [
        `Led high-impact ${role || 'product'} initiatives from discovery through production launch.`,
        'Improved team velocity and quality benchmarks through streamlined workflows and clear documentation.'
      ],
      providerUsed: 'local'
    };
  }

  const polished = lines.map((line, i) => {
    const cleaned = stripEndPunctuation(line);
    const startsWithVerb = /^(led|built|designed|architected|launched|reduced|increased|scaled|created|developed|managed|shipped|drove|improved|implemented|spearheaded|streamlined|engineered|delivered|optimized)/i.test(
      cleaned
    );
    const sentence = startsWithVerb ? sentenceCase(cleaned) : `${verbs[i % verbs.length]} ${cleaned.charAt(0).toLowerCase() + cleaned.slice(1)}`;
    const hasMetric = /\d/.test(sentence);
    return hasMetric ? `${sentence}.` : `${sentence}, elevating reliability and measurable user outcomes.`;
  });

  return { bullets: polished, providerUsed: 'local' };
}

function localEnhanceProject({ title = 'Project', description = '', tech = [], metric = '' }) {
  const cleanDesc = stripEndPunctuation(description.trim());
  const stack = Array.isArray(tech) && tech.length ? tech.slice(0, 3).join(', ') : 'modern web technologies';
  const tagline = cleanDesc
    ? `${sentenceCase(cleanDesc.split(/[,.]/)[0]).slice(0, 72)}.`
    : `High-craft ${title} built with ${stack}.`;
  const enhancedDescription = cleanDesc
    ? `${sentenceCase(cleanDesc)}. Engineered with ${stack} for speed, clarity, and maintainability${metric ? `, achieving ${metric.toLowerCase()}` : ''}.`
    : `Designed and delivered ${title} end-to-end using ${stack}, prioritizing intuitive UX, clean architecture, and reliable performance.`;
  return {
    tagline,
    description: enhancedDescription,
    metric: metric || 'Shipped end-to-end',
    providerUsed: 'local'
  };
}

function localSuggestSkills({ role = '', rawNotes = '' }) {
  const domain = detectRoleDomain(role, rawNotes);
  return {
    skills: ROLE_SKILL_LIBRARY[domain],
    providerUsed: 'local'
  };
}

function resolveGeminiConfig(user) {
  const apiKey = user?.aiSettings?.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const wantsGemini = user?.aiSettings?.provider === 'gemini';
  if (wantsGemini && apiKey) {
    return { apiKey, enabled: true };
  }
  return { apiKey: '', enabled: false };
}

async function callGeminiJson({ apiKey, prompt, schema }) {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema
    }
  });
  const text = response.output_text;
  if (!text) throw new Error('Empty response from Gemini API.');
  return JSON.parse(text);
}

export async function generateFullCopy(user, payload) {
  const gemini = resolveGeminiConfig(user);
  if (!gemini.enabled) {
    return localGenerateFullCopy(payload);
  }
  try {
    const data = await callGeminiJson({
      apiKey: gemini.apiKey,
      prompt: `You are an elite portfolio copywriter. Write sharp, credible, cliché-free portfolio website copy for:
Name: ${payload.name || 'Candidate'}
Role: ${payload.role || 'Specialist'}
Location: ${payload.location || 'Remote'}
Years Experience: ${payload.yearsExp || '3'}
Desired Tone: ${payload.tone || 'executive'}
Raw Notes: ${payload.rawNotes || 'Passionate builder focused on impactful work.'}

Return valid JSON matching the schema. Keep heroHeadline under 12 words, heroSubheadline under 26 words, bio as two concise paragraphs separated by \\n\\n, highlights as 3 compact metrics.`,
      schema: {
        type: 'object',
        properties: {
          heroHeadline: { type: 'string' },
          heroSubheadline: { type: 'string' },
          bio: { type: 'string' },
          recruiterPitch: { type: 'string' },
          recommendedTemplate: {
            type: 'string',
            enum: ['editorial', 'bento', 'terminal', 'studio']
          },
          highlights: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                value: { type: 'string' },
                label: { type: 'string' }
              },
              required: ['value', 'label']
            }
          }
        },
        required: ['heroHeadline', 'heroSubheadline', 'bio', 'recruiterPitch', 'highlights', 'recommendedTemplate']
      }
    });
    const fallback = localGenerateFullCopy(payload);
    return {
      ...fallback,
      ...data,
      highlights: Array.isArray(data.highlights) && data.highlights.length >= 2 ? data.highlights.slice(0, 3) : fallback.highlights,
      providerUsed: 'gemini',
      note: 'Generated with Gemini (gemini-helium) using your connected free API key.'
    };
  } catch (err) {
    const fallback = localGenerateFullCopy(payload);
    return {
      ...fallback,
      note: `Gemini unavailable (${err.message}). Seamlessly fell back to FolioForge Free Local AI.`
    };
  }
}

export async function polishBullets(user, payload) {
  const gemini = resolveGeminiConfig(user);
  if (!gemini.enabled) {
    return localPolishBullets(payload.text, payload.role);
  }
  try {
    const data = await callGeminiJson({
      apiKey: gemini.apiKey,
      prompt: `Rewrite these resume/portfolio experience notes into 2 to 4 crisp, high-impact achievement bullets for a ${payload.role || 'professional'}. Avoid buzzwords. Notes:\n${payload.text}`,
      schema: {
        type: 'object',
        properties: {
          bullets: {
            type: 'array',
            items: { type: 'string' }
          }
        },
        required: ['bullets']
      }
    });
    return { bullets: data.bullets || [], providerUsed: 'gemini' };
  } catch {
    return localPolishBullets(payload.text, payload.role);
  }
}

export async function enhanceProject(user, payload) {
  const gemini = resolveGeminiConfig(user);
  if (!gemini.enabled) {
    return localEnhanceProject(payload);
  }
  try {
    const data = await callGeminiJson({
      apiKey: gemini.apiKey,
      prompt: `Write a crisp portfolio project summary for:
Title: ${payload.title}
Tech: ${(payload.tech || []).join(', ')}
Metric: ${payload.metric || ''}
Draft description: ${payload.description || ''}
Return tagline (max 12 words), description (2 clear sentences), and concise metric label.`,
      schema: {
        type: 'object',
        properties: {
          tagline: { type: 'string' },
          description: { type: 'string' },
          metric: { type: 'string' }
        },
        required: ['tagline', 'description', 'metric']
      }
    });
    return { ...data, providerUsed: 'gemini' };
  } catch {
    return localEnhanceProject(payload);
  }
}

export async function suggestSkills(user, payload) {
  const gemini = resolveGeminiConfig(user);
  if (!gemini.enabled) {
    return localSuggestSkills(payload);
  }
  try {
    const data = await callGeminiJson({
      apiKey: gemini.apiKey,
      prompt: `Suggest concise, credible portfolio skills grouped into core (5 items), tools (5 items), and soft (4 items) for role "${payload.role}" with context "${payload.rawNotes || ''}".`,
      schema: {
        type: 'object',
        properties: {
          core: { type: 'array', items: { type: 'string' } },
          tools: { type: 'array', items: { type: 'string' } },
          soft: { type: 'array', items: { type: 'string' } }
        },
        required: ['core', 'tools', 'soft']
      }
    });
    return { skills: data, providerUsed: 'gemini' };
  } catch {
    return localSuggestSkills(payload);
  }
}

export async function testGeminiKey(apiKey) {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.interactions.create({
    model: 'gemini-helium',
    input: 'Reply with exactly: OK',
    store: false
  });
  return Boolean(response.output_text);
}
