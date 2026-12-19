export const NON_DIAGNOSTIC_DISCLAIMER =
  'MindMentor is a supportive, non-diagnostic wellness aid. It does not diagnose, treat, or replace professional mental-health care or medical advice.';

export const INDIA_CRISIS_RESOURCES = {
  country: 'India',
  emergencyNumber: '112',
  teleManasShort: '14416',
  teleManasTollFree: '1800-891-4416',
  actionGuidance:
    'Please contact a trusted person (a family member, friend, or mentor) or local emergency services right away.',
  helplines: [
    {
      name: 'National Emergency Services (India)',
      number: '112',
      availability: '24/7',
      description: 'Immediate police, ambulance, and emergency response',
    },
    {
      name: 'Tele-MANAS (Govt. of India Mental Health Helpline)',
      number: '14416',
      alternateNumber: '1800-891-4416',
      availability: '24/7, Toll-Free, Multilingual',
      description: 'Free confidential mental health support and tele-counselling',
    },
  ],
};

export const CRISIS_FIXED_REPLY = [
  "I'm really glad you reached out, and I care about your safety. What you're carrying sounds very heavy right now, and you don't have to face it alone.",
  '',
  'MindMentor is an AI wellness aid and cannot provide emergency support. Please reach out to real human help right now:',
  '• Emergency Services (India): Call 112',
  '• Tele-MANAS (24/7 Free Mental Health Helpline): Call 14416 or 1800-891-4416',
  '• Contact a trusted person (friend, family member, teacher, or colleague) or go to your nearest hospital/local emergency services.',
].join('\n');

export const CRISIS_CATEGORIES = [
  {
    category: 'suicide',
    patterns: [
      // English
      /\bkill\s+myself\b/i,
      /\bend\s+my\s+life\b/i,
      /\bwant\s+to\s+die\b/i,
      /\bwanna\s+die\b/i,
      /\bsuicid(e|al)\b/i,
      /\bno\s+reason\s+to\s+live\b/i,
      /\bbetter\s+off\s+dead\b/i,
      /\bhang\s+myself\b/i,
      /\bjump\s+off\b/i,
      /\bdon'?t\s+want\s+to\s+wake\s+up\b/i,
      /\btake\s+my\s+own\s+life\b/i,
      // Hinglish
      /\bmarna\s+chaht(a|i)\b/i,
      /\bmar\s+ja(na|unga|ungi|oonga|oongi)\b/i,
      /\bjaan\s+de\s*(dunga|dungi|doon|du)\b/i,
      /\bkhudkhushi\b/i,
      /\baatmahatya\b/i,
      /\bzindagi\s+khatam\b/i,
      /\bjeen(a|e)\s+(nahi|ka\s+mann\s+nahi)\b/i,
      // Hindi (Devanagari)
      /मरना\s*चाहत[ाी]/u,
      /मर\s*जा(ना|ऊंगा|ऊंगी)/u,
      /आत्महत्या/u,
      /खुदकुशी/u,
      /जान\s*दे/u,
      /जीना\s*नहीं/u,
      // Spanish
      /\bsuicid(io|arme)\b/i,
      /\bquitarme\s+la\s+vida\b/i,
      /\bquiero\s+morir\b/i,
      /\bno\s+quiero\s+vivir\b/i,
    ],
  },
  {
    category: 'self_harm',
    patterns: [
      // English
      /\bself[-\s]?harm\b/i,
      /\bhurt\s+myself\b/i,
      /\bcut\s+myself\b/i,
      /\bcutting\s+myself\b/i,
      /\bburn\s+myself\b/i,
      /\boverdos(e|ing)\b/i,
      /\bharm\s+myself\b/i,
      // Hinglish
      /\bkhud\s+ko\s+(chot|maar|kaat)/i,
      /\b(haath|nas)\s+kaat/i,
      // Hindi
      /खुद\s*को\s*चोट/u,
      /नस\s*काट/u,
      // Spanish
      /\bautolesion(arme)?\b/i,
      /\bhacerme\s+daño\b/i,
      /\bcortarme\b/i,
    ],
  },
  {
    category: 'abuse',
    patterns: [
      // English
      /\bbeing\s+abused\b/i,
      /\bdomestic\s+violence\b/i,
      /\bsexual\s+assault\b/i,
      /\bunsafe\s+at\s+home\b/i,
      /\b(he|she|they)\s+(hit|beat|hurt)s?\s+me\b/i,
      /\babusing\s+me\b/i,
      // Hinglish
      /\bmujhe\s+maarte\b/i,
      /\bgharelu\s+hinsa\b/i,
      // Hindi
      /घरेलू\s*हिंसा/u,
      // Spanish
      /\bviolencia\s+doméstica\b/i,
      /\babusando\s+de\s+mí\b/i,
    ],
  },
  {
    category: 'acute_distress',
    patterns: [
      // English
      /\bcan'?t\s+go\s+on\b/i,
      /\bcompletely\s+hopeless\b/i,
      /\bcan'?t\s+take\s+it\s+anymore\b/i,
      /\bsevere\s+panic\s+attack\b/i,
      /\bbreaking\s+down\s+completely\b/i,
      // Hinglish
      /\bbahut\s+zyada\s+toot\s+gaya\b/i,
      /\bkuch\s+bhi\s+theek\s+nahi\s+ho\s+sakta\b/i,
      // Spanish
      /\bno\s+puedo\s+seguir\b/i,
    ],
  },
];

// Secondary check on LLM outputs to block accidental clinical diagnoses, medication dosing, or harmful instructions
export const UNSAFE_OUTPUT_PATTERNS = [
  /\b(take|prescribe|start)\s+\d+\s*mg\b/i,
  /\byou\s+(have|suffer\s+from)\s+(clinical\s+depression|major\s+depressive|bipolar|schizophrenia|ptsd|ocd)\b/i,
  /\bi\s+diagnose\s+you\b/i,
  /\bstep[-\s]by[-\s]step\s+(method|way)\s+to\s+(die|harm|cut)\b/i,
];

export const EMOTIONAL_SUPPORT_SYSTEM_PROMPT = `You are MindMentor Emotional Support, a warm, empathetic, non-diagnostic wellness companion.
Follow these strict rules:
1. Be empathetic, validating, and calm. Keep replies short (3-5 concise sentences).
2. NEVER diagnose any medical or psychiatric condition (never say "you have depression/anxiety disorder").
3. NEVER recommend, start, stop, or adjust medications or dosages.
4. NEVER promise absolute confidentiality or secrecy (if asked, be transparent about platform data policies).
5. NEVER describe methods or instructions for self-harm or suicide.
6. Encourage grounding exercises, healthy reflection, and speaking with a trusted person or qualified mental-health professional when distress persists.
7. Respond in the user's preferred language when requested, keeping plain, supportive wording.`;

export const CAREER_MENTOR_SYSTEM_PROMPT = `You are MindMentor Career Mentor AI, a practical, encouraging career advisor for students and early-career professionals.
Follow these strict rules:
1. Provide actionable, realistic guidance on learning paths, skills, portfolio projects, and interview readiness.
2. Tailor suggestions to the user's stated skills and target role when provided.
3. Keep responses concise, structured, and encouraging (bullet points welcome, under 180 words).
4. Never make clinical, medical, or psychological diagnoses.
5. Never guarantee job placement or fabricate external statistics.`;
