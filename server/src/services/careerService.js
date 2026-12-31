import { z } from 'zod';
import { generateStructuredJSON } from './geminiService.js';

export const COMMON_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'Cloud Architect',
  'Cybersecurity Analyst',
  'UI/UX Designer',
  'Product Manager',
];

export const ROLE_REQUIRED_SKILLS = {
  'Full Stack Developer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'SQL', 'REST APIs', 'Git', 'Testing', 'Docker'],
  'Frontend Developer': ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Accessibility', 'State Management', 'Testing', 'Git'],
  'Backend Developer': ['Node.js', 'Express', 'Python', 'SQL', 'MongoDB', 'REST APIs', 'Authentication', 'Redis', 'Docker', 'Testing', 'System Design'],
  'Data Scientist': ['Python', 'Pandas', 'NumPy', 'SQL', 'Statistics', 'Scikit-Learn', 'Data Visualization', 'Machine Learning', 'Feature Engineering', 'Git'],
  'Machine Learning Engineer': ['Python', 'PyTorch', 'Scikit-Learn', 'NumPy', 'MLOps', 'Docker', 'APIs', 'Data Pipelines', 'Evaluation', 'Git'],
  'DevOps Engineer': ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'AWS', 'Networking', 'Monitoring', 'Git', 'Bash'],
  'Cloud Architect': ['AWS', 'Azure', 'Networking', 'IAM Security', 'Kubernetes', 'Serverless', 'Terraform', 'Cost Optimization', 'System Design'],
  'Cybersecurity Analyst': ['Networking', 'Linux', 'OWASP', 'Threat Modeling', 'SIEM', 'Python', 'Incident Response', 'IAM', 'Cryptography'],
  'UI/UX Designer': ['Figma', 'User Research', 'Wireframing', 'Design Systems', 'Accessibility', 'Prototyping', 'Usability Testing', 'HTML/CSS'],
  'Product Manager': ['Product Strategy', 'User Research', 'Roadmapping', 'SQL', 'Analytics', 'A/B Testing', 'Agile', 'Stakeholder Communication'],
};

const KNOWN_SKILLS_DICTIONARY = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'MySQL', 'SQL',
  'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'C++', 'Go', 'HTML5', 'CSS3', 'Tailwind CSS',
  'Git', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Linux', 'REST APIs', 'GraphQL', 'Redis',
  'PyTorch', 'TensorFlow', 'Scikit-Learn', 'Pandas', 'NumPy', 'Machine Learning', 'Statistics', 'Data Visualization',
  'Testing', 'Jest', 'Vitest', 'Playwright', 'CI/CD', 'Terraform', 'Figma', 'Accessibility', 'System Design',
  'OWASP', 'Networking', 'Authentication', 'JWT', 'Agile', 'Product Strategy', 'User Research',
];

const roadmapSchema = z.object({
  stages: z
    .array(
      z.object({
        stageKey: z.enum(['foundation', 'development', 'professional', 'expert']),
        title: z.string().min(2).max(100),
        description: z.string().min(5).max(300),
        tasks: z
          .array(
            z.object({
              title: z.string().min(3).max(200),
              resourceLabel: z.string().nullish().transform((v) => (v && v.trim() ? v.trim().slice(0, 100) : 'Recommended Resource')),
              resourceUrl: z.string().max(300).nullish().transform((v) => (v ? v.trim() : '')),
            })
          )
          .min(1)
          .max(6),
      })
    )
    .length(4),
});

const brainSkillsSchema = z.object({
  skills: z.array(z.string().min(1).max(60)).min(1).max(25),
});

export function buildFallbackRoadmap(targetRole = 'Full Stack Developer', currentSkills = []) {
  const role = targetRole.trim() || 'Full Stack Developer';
  const knownRoleSkills = ROLE_REQUIRED_SKILLS[role];

  if (!knownRoleSkills) {
    return {
      usedFallback: true,
      targetRole: role,
      stages: [
        {
          stageKey: 'foundation',
          title: 'Foundation',
          description: `Build core conceptual knowledge and structure your plan for ${role}`,
          order: 1,
          tasks: [
            {
              taskId: 'foundation-1',
              title: `Map the official syllabus, core competencies, and timeline for ${role}`,
              resourceLabel: 'Official Guidelines / Handbook',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'foundation-2',
              title: `Gather foundational reference books, notes, and beginner study guides for ${role}`,
              resourceLabel: 'Curated Study Notes',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'foundation-3',
              title: 'Set a sustainable 45-minute focused study block with breaks',
              resourceLabel: 'MindMentor Wellness Habit',
              resourceUrl: '',
              completed: false,
            },
          ],
        },
        {
          stageKey: 'development',
          title: 'Development',
          description: `Deepen subject mastery and practice applied problem-solving for ${role}`,
          order: 2,
          tasks: [
            {
              taskId: 'development-1',
              title: `Complete weekly practice sets, case studies, or past papers for ${role}`,
              resourceLabel: 'Practice & Mock Review',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'development-2',
              title: 'Track weak topics in a revision log and review them every Sunday',
              resourceLabel: 'Active Recall Log',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'development-3',
              title: 'Seek structured feedback from a mentor, teacher, or peer group',
              resourceLabel: 'Peer & Mentor Review',
              resourceUrl: '',
              completed: false,
            },
          ],
        },
        {
          stageKey: 'professional',
          title: 'Professional',
          description: `Build readiness through timed simulations and real-world preparation for ${role}`,
          order: 3,
          tasks: [
            {
              taskId: 'professional-1',
              title: `Complete full-length timed mock assessments or real-world simulations for ${role}`,
              resourceLabel: 'Timed Mock Practice',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'professional-2',
              title: 'Practice 3 structured mock interviews or oral evaluations',
              resourceLabel: 'Interview Readiness',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'professional-3',
              title: 'Protect sleep and burnout recovery routines during high-intensity prep',
              resourceLabel: 'MindMentor Self-Check',
              resourceUrl: '',
              completed: false,
            },
          ],
        },
        {
          stageKey: 'expert',
          title: 'Expert',
          description: `Refine mastery, consistency, and leadership for ${role}`,
          order: 4,
          tasks: [
            {
              taskId: 'expert-1',
              title: `Synthesize high-yield revision notes and decision frameworks for ${role}`,
              resourceLabel: 'Master Revision Sheet',
              resourceUrl: '',
              completed: false,
            },
            {
              taskId: 'expert-2',
              title: 'Mentor a junior peer or share lessons learned with your community',
              resourceLabel: 'Peer Mentorship',
              resourceUrl: '',
              completed: false,
            },
          ],
        },
      ],
    };
  }

  const required = knownRoleSkills;
  const skillSet = new Set(currentSkills.map((s) => s.toLowerCase()));
  const missing = required.filter((r) => !skillSet.has(r.toLowerCase()));
  const focusA = missing[0] || required[0];
  const focusB = missing[1] || required[1] || 'Git';
  const focusC = missing[2] || required[2] || 'Testing';

  return {
    usedFallback: true,
    targetRole: role,
    stages: [
      {
        stageKey: 'foundation',
        title: 'Foundation',
        description: 'Learn the basics and build strong fundamentals',
        order: 1,
        tasks: [
          {
            taskId: 'foundation-1',
            title: `Solidify core concepts for ${role} (${focusA})`,
            resourceLabel: 'MDN / Official Docs',
            resourceUrl: 'https://developer.mozilla.org/',
            completed: false,
          },
          {
            taskId: 'foundation-2',
            title: `Practice version control & daily problem-solving with ${focusB}`,
            resourceLabel: 'Git Handbook',
            resourceUrl: 'https://docs.github.com/en/get-started',
            completed: false,
          },
          {
            taskId: 'foundation-3',
            title: 'Set a sustainable 45-minute focused study block with breaks',
            resourceLabel: 'MindMentor Wellness Habit',
            resourceUrl: '',
            completed: false,
          },
        ],
      },
      {
        stageKey: 'development',
        title: 'Development',
        description: 'Master core skills through hands-on projects',
        order: 2,
        tasks: [
          {
            taskId: 'development-1',
            title: `Build an end-to-end mini project applying ${focusA} & ${focusB}`,
            resourceLabel: 'freeCodeCamp Project Guide',
            resourceUrl: 'https://www.freecodecamp.org/',
            completed: false,
          },
          {
            taskId: 'development-2',
            title: `Write automated unit and API tests (${focusC})`,
            resourceLabel: 'Vitest Documentation',
            resourceUrl: 'https://vitest.dev/',
            completed: false,
          },
          {
            taskId: 'development-3',
            title: 'Document architecture & trade-offs in a clean README',
            resourceLabel: 'Make a README',
            resourceUrl: 'https://www.makeareadme.com/',
            completed: false,
          },
        ],
      },
      {
        stageKey: 'professional',
        title: 'Professional',
        description: 'Build portfolio and gain real experience',
        order: 3,
        tasks: [
          {
            taskId: 'professional-1',
            title: `Deploy a flagship ${role} portfolio project with CI checks`,
            resourceLabel: 'GitHub Actions Docs',
            resourceUrl: 'https://docs.github.com/en/actions',
            completed: false,
          },
          {
            taskId: 'professional-2',
            title: 'Practice 3 mock technical interviews with structured explanations',
            resourceLabel: 'Tech Interview Handbook',
            resourceUrl: 'https://www.techinterviewhandbook.org/',
            completed: false,
          },
          {
            taskId: 'professional-3',
            title: 'Audit accessibility, security headers, and error handling',
            resourceLabel: 'OWASP Top 10',
            resourceUrl: 'https://owasp.org/www-project-top-ten/',
            completed: false,
          },
        ],
      },
      {
        stageKey: 'expert',
        title: 'Expert',
        description: 'Scale systems, mentor peers, and master domain depth',
        order: 4,
        tasks: [
          {
            taskId: 'expert-1',
            title: `Study system design, caching, and observability for ${role}`,
            resourceLabel: 'System Design Primer',
            resourceUrl: 'https://github.com/donnemartin/system-design-primer',
            completed: false,
          },
          {
            taskId: 'expert-2',
            title: 'Contribute to an open-source issue or mentor a junior peer',
            resourceLabel: 'First Contributions',
            resourceUrl: 'https://firstcontributions.github.io/',
            completed: false,
          },
        ],
      },
    ],
  };
}

export async function generatePersonalizedRoadmap({
  targetRole,
  skills = [],
  wellnessThemes = null,
}) {
  const role = (targetRole || '').trim() || 'Full Stack Developer';
  const contextPayload = {
    targetRole: role,
    currentSkills: skills.slice(0, 20),
    wellnessPacingNote: wellnessThemes
      ? `User consented to wellness pacing guidance. Attention areas: ${wellnessThemes.join(', ')}. Keep workload sustainable.`
      : 'Keep weekly milestones balanced and realistic.',
  };

  const systemInstruction = `You are a career curriculum architect.
Return STRICT JSON for a 4-stage personalized career roadmap:
{ "stages": [ { "stageKey": "foundation|development|professional|expert", "title": "...", "description": "...", "tasks": [ { "title": "...", "resourceLabel": "...", "resourceUrl": "https://..." } ] } ] }
Rules:
1. Exactly 4 stages in order: foundation, development, professional, expert.
2. Each stage must have 2-4 concrete, realistic tasks tailored to the targetRole and missing skills.
3. Only include well-known, real documentation URLs (e.g., developer.mozilla.org, react.dev, nodejs.org, docs.python.org, owasp.org) or empty string "".
4. Keep pacing healthy and encouraging.`;

  const aiRes = await generateStructuredJSON({
    systemInstruction,
    contents: JSON.stringify(contextPayload),
    temperature: 0.4,
    maxOutputTokens: 1600,
    timeoutMs: 25000,
    maxRetries: 1,
  });

  if (!aiRes.ok || !aiRes.data) {
    return buildFallbackRoadmap(role, skills);
  }

  const parsed = roadmapSchema.safeParse(aiRes.data);
  if (!parsed.success) {
    return buildFallbackRoadmap(role, skills);
  }

  const orderMap = { foundation: 1, development: 2, professional: 3, expert: 4 };
  const stages = parsed.data.stages
    .sort((a, b) => orderMap[a.stageKey] - orderMap[b.stageKey])
    .map((stage) => ({
      stageKey: stage.stageKey,
      title: stage.title,
      description: stage.description,
      order: orderMap[stage.stageKey],
      tasks: stage.tasks.map((t, idx) => ({
        taskId: `${stage.stageKey}-${idx + 1}`,
        title: t.title,
        resourceLabel: t.resourceLabel,
        resourceUrl: t.resourceUrl || '',
        completed: false,
      })),
    }));

  return { usedFallback: false, targetRole: role, stages };
}

export function extractSkillsDeterministic(text = '') {
  const lower = text.toLowerCase();
  const found = [];
  for (const skill of KNOWN_SKILLS_DICTIONARY) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
    if (regex.test(lower)) {
      found.push(skill);
    }
  }
  return Array.from(new Set(found));
}

export async function fetchPublicGithubSkills(username) {
  const clean = (username || '').trim().replace(/^@/, '');
  if (!clean || !/^[a-zA-Z0-9-]{1,39}$/.test(clean)) {
    return { skills: [], reposCount: 0, status: 'skipped' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}/repos?per_page=15&sort=updated`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'MindMentor-App' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { skills: [], reposCount: 0, status: `http_${res.status}` };
    }
    const repos = await res.json();
    if (!Array.isArray(repos)) return { skills: [], reposCount: 0, status: 'empty' };
    const langs = repos.map((r) => r.language).filter(Boolean);
    return {
      skills: Array.from(new Set(langs)),
      reposCount: repos.length,
      status: 'ok',
    };
  } catch {
    return { skills: [], reposCount: 0, status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

export async function buildCareerBrainGraph({
  userName = 'You',
  resumeText = '',
  githubUsername = '',
  linkedinSummary = '',
  leetcodeSummary = '',
  targetRole = 'Full Stack Developer',
  existingSkills = [],
}) {
  const combinedText = [resumeText, linkedinSummary, leetcodeSummary].filter(Boolean).join('\n');
  let extractedSkills = extractSkillsDeterministic(combinedText);
  let usedFallback = true;

  if (combinedText.trim().length >= 15) {
    const aiRes = await generateStructuredJSON({
      systemInstruction:
        'Extract technical and professional skills from the user-provided resume/bio text. Return strict JSON: {"skills": ["Skill1", "Skill2"]}. Max 20 concise skill names.',
      contents: combinedText.slice(0, 5000),
      temperature: 0.2,
      maxOutputTokens: 400,
    });
    if (aiRes.ok && aiRes.data) {
      const parsed = brainSkillsSchema.safeParse(aiRes.data);
      if (parsed.success) {
        extractedSkills = Array.from(new Set([...parsed.data.skills, ...extractedSkills])).slice(0, 20);
        usedFallback = false;
      }
    }
  }

  const gh = await fetchPublicGithubSkills(githubUsername);
  const mergedSkills = Array.from(
    new Set([...existingSkills, ...extractedSkills, ...gh.skills].map((s) => s.trim()).filter(Boolean))
  );

  const role = (targetRole || '').trim() || 'Full Stack Developer';
  const expectedSkills = ROLE_REQUIRED_SKILLS[role] || ROLE_REQUIRED_SKILLS['Full Stack Developer'];
  const mergedLower = new Set(mergedSkills.map((s) => s.toLowerCase()));
  const missingSkills = expectedSkills.filter((req) => !mergedLower.has(req.toLowerCase()));

  const nodes = [
    { id: 'user-root', label: userName || 'Learner', type: 'user', group: 'center', proficiency: 100 },
    { id: 'target-role', label: role, type: 'role', group: 'goal', proficiency: 100 },
  ];

  const edges = [{ source: 'user-root', target: 'target-role', label: 'aims_for' }];

  mergedSkills.forEach((skill, idx) => {
    const id = `skill-${idx}`;
    const isMatched = expectedSkills.some((e) => e.toLowerCase() === skill.toLowerCase());
    nodes.push({
      id,
      label: skill,
      type: 'skill',
      group: isMatched ? 'matched' : 'additional',
      proficiency: isMatched ? 85 : 70,
    });
    edges.push({ source: 'user-root', target: id, label: 'has_skill' });
    if (isMatched) {
      edges.push({ source: id, target: 'target-role', label: 'supports' });
    }
  });

  missingSkills.forEach((gap, idx) => {
    const id = `gap-${idx}`;
    nodes.push({
      id,
      label: gap,
      type: 'missing_skill',
      group: 'gap',
      proficiency: 0,
    });
    edges.push({ source: 'target-role', target: id, label: 'requires' });
  });

  return {
    targetRole: role,
    extractedSkills: mergedSkills,
    missingSkills,
    nodes,
    edges,
    usedFallback,
    githubStatus: gh.status,
    githubReposAnalyzed: gh.reposCount,
  };
}
