export const LIKERT_OPTIONS = [
  { value: 0, label: 'Never' },
  { value: 1, label: 'Occasionally' },
  { value: 2, label: 'Sometimes' },
  { value: 3, label: 'Often' },
  { value: 4, label: 'Nearly every day' },
];

export const SUBSCALES = [
  {
    key: 'mood',
    label: 'Emotional Balance & Mood',
    description: 'Reflects low mood, emotional heaviness, and positive emotional engagement.',
  },
  {
    key: 'anxiety',
    label: 'Calmness & Worry Load',
    description: 'Reflects persistent worry, restlessness, and sense of emotional ease.',
  },
  {
    key: 'stress',
    label: 'Daily Stress Load',
    description: 'Reflects perceived pressure from academic, career, and everyday demands.',
  },
  {
    key: 'burnout',
    label: 'Energy & Burnout Recovery',
    description: 'Reflects emotional exhaustion, cynicism, and mental recovery capacity.',
  },
  {
    key: 'sleep',
    label: 'Sleep & Restfulness',
    description: 'Reflects sleep consistency, falling asleep, and waking up refreshed.',
  },
  {
    key: 'social',
    label: 'Social Connection & Support',
    description: 'Reflects feeling understood, supported, and connected with others.',
  },
  {
    key: 'motivation',
    label: 'Focus & Purpose',
    description: 'Reflects daily drive, concentration, and sense of direction.',
  },
  {
    key: 'workLifeBalance',
    label: 'Routine & Work-Life Balance',
    description: 'Reflects sustainable boundaries between study/work and personal recharge.',
  },
];

// 70 original, non-diagnostic wellness reflection items.
// reverse: true means positive-framed items where higher frequency = lower strain (scored as 4 - raw).
export const QUESTIONS = [
  // Mood (Q1-Q9)
  { id: 1, subscale: 'mood', reverse: false, text: 'How often have you felt down or emotionally low in the last two weeks?' },
  { id: 2, subscale: 'mood', reverse: false, text: 'How often have you lost interest in hobbies or activities you usually enjoy?' },
  { id: 3, subscale: 'mood', reverse: false, text: 'How often have small setbacks felt heavier to bounce back from than usual?' },
  { id: 4, subscale: 'mood', reverse: true, text: 'How often have you experienced genuine moments of joy or contentment?' },
  { id: 5, subscale: 'mood', reverse: false, text: 'How often have you felt emotionally numb or disconnected from your feelings?' },
  { id: 6, subscale: 'mood', reverse: false, text: 'How often have you been overly self-critical about your progress?' },
  { id: 7, subscale: 'mood', reverse: false, text: 'How often have you felt discouraged about how your week is going?' },
  { id: 8, subscale: 'mood', reverse: true, text: 'How often have you felt hopeful when thinking about the near future?' },
  { id: 9, subscale: 'mood', reverse: false, text: 'How often have sudden mood shifts disrupted your day?' },

  // Anxiety / Worry Load (Q10-Q18)
  { id: 10, subscale: 'anxiety', reverse: false, text: 'How often have you felt nervous, on edge, or unable to settle down?' },
  { id: 11, subscale: 'anxiety', reverse: false, text: 'How often have racing worries kept looping in your mind?' },
  { id: 12, subscale: 'anxiety', reverse: false, text: 'How often have you felt a sense of dread without a clear immediate cause?' },
  { id: 13, subscale: 'anxiety', reverse: true, text: 'How often have you been able to calm your thoughts when a worry appears?' },
  { id: 14, subscale: 'anxiety', reverse: false, text: 'How often has physical tension (tight shoulders, fast heartbeat) accompanied worry?' },
  { id: 15, subscale: 'anxiety', reverse: false, text: 'How often have you overthought minor conversations or decisions afterwards?' },
  { id: 16, subscale: 'anxiety', reverse: false, text: 'How often have you avoided tasks because you feared making a mistake?' },
  { id: 17, subscale: 'anxiety', reverse: true, text: 'How often have you felt grounded and steady during uncertain situations?' },
  { id: 18, subscale: 'anxiety', reverse: false, text: 'How often have unexpected changes triggered strong uneasiness?' },

  // Stress (Q19-Q27)
  { id: 19, subscale: 'stress', reverse: false, text: 'How often have your daily responsibilities felt overwhelming?' },
  { id: 20, subscale: 'stress', reverse: false, text: 'How often have deadlines or exams left you feeling stretched too thin?' },
  { id: 21, subscale: 'stress', reverse: false, text: 'How often have you felt irritable or impatient under pressure?' },
  { id: 22, subscale: 'stress', reverse: true, text: 'How often have you felt confident handling the demands placed on you?' },
  { id: 23, subscale: 'stress', reverse: false, text: 'How often have you felt like you are constantly rushing from one task to the next?' },
  { id: 24, subscale: 'stress', reverse: false, text: 'How often has stress made it difficult to relax even during free time?' },
  { id: 25, subscale: 'stress', reverse: false, text: 'How often have competing priorities left you feeling stuck?' },
  { id: 26, subscale: 'stress', reverse: true, text: 'How often have you felt in control of how your daily schedule unfolds?' },
  { id: 27, subscale: 'stress', reverse: false, text: 'How often have headaches, fatigue, or stomach discomfort appeared during busy weeks?' },

  // Burnout (Q28-Q36)
  { id: 28, subscale: 'burnout', reverse: false, text: 'How often have you felt mentally drained before the day even begins?' },
  { id: 29, subscale: 'burnout', reverse: false, text: 'How often have you felt detached or cynical toward your studies or work?' },
  { id: 30, subscale: 'burnout', reverse: false, text: 'How often has even a small routine task felt like it requires huge effort?' },
  { id: 31, subscale: 'burnout', reverse: true, text: 'How often have you felt energized and engaged while working on your goals?' },
  { id: 32, subscale: 'burnout', reverse: false, text: 'How often have you felt that resting does not fully recharge your energy?' },
  { id: 33, subscale: 'burnout', reverse: false, text: 'How often have you questioned whether your current effort is making a difference?' },
  { id: 34, subscale: 'burnout', reverse: false, text: 'How often have you felt emotionally depleted after interacting with peers or teammates?' },
  { id: 35, subscale: 'burnout', reverse: true, text: 'How often have you felt proud of something you accomplished recently?' },
  { id: 36, subscale: 'burnout', reverse: false, text: 'How often have you felt close to running out of mental stamina?' },

  // Sleep (Q37-Q44)
  { id: 37, subscale: 'sleep', reverse: false, text: 'How often have you had trouble falling asleep within 30 minutes?' },
  { id: 38, subscale: 'sleep', reverse: false, text: 'How often have you woken up during the night and struggled to return to sleep?' },
  { id: 39, subscale: 'sleep', reverse: true, text: 'How often have you woken up feeling rested and ready for the day?' },
  { id: 40, subscale: 'sleep', reverse: false, text: 'How often has scrolling or screen use delayed your bedtime past when you planned?' },
  { id: 41, subscale: 'sleep', reverse: false, text: 'How often has daytime drowsiness made it hard to stay alert?' },
  { id: 42, subscale: 'sleep', reverse: true, text: 'How often have you maintained a consistent sleep and wake schedule?' },
  { id: 43, subscale: 'sleep', reverse: false, text: 'How often have unfinished tasks or worries kept your mind awake at night?' },
  { id: 44, subscale: 'sleep', reverse: false, text: 'How often have you felt your sleep was too short or fragmented?' },

  // Social Connection (Q45-Q52)
  { id: 45, subscale: 'social', reverse: false, text: 'How often have you felt lonely even when people were around you?' },
  { id: 46, subscale: 'social', reverse: true, text: 'How often have you felt genuinely heard by a friend, family member, or peer?' },
  { id: 47, subscale: 'social', reverse: false, text: 'How often have you pulled back from friends or group activities?' },
  { id: 48, subscale: 'social', reverse: false, text: 'How often have you felt hesitant to ask someone for help when you needed it?' },
  { id: 49, subscale: 'social', reverse: false, text: 'How often have misunderstandings or tension in relationships weighed on you?' },
  { id: 50, subscale: 'social', reverse: true, text: 'How often have you spent meaningful, supportive time with people you trust?' },
  { id: 51, subscale: 'social', reverse: false, text: 'How often have you compared yourself unfavorably to peers on social media or campus?' },
  { id: 52, subscale: 'social', reverse: false, text: 'How often have you felt isolated while dealing with personal challenges?' },

  // Motivation & Focus (Q53-Q61)
  { id: 53, subscale: 'motivation', reverse: false, text: 'How often have you struggled to start tasks that matter to your goals?' },
  { id: 54, subscale: 'motivation', reverse: true, text: 'How often have you felt clear about your next small step forward?' },
  { id: 55, subscale: 'motivation', reverse: false, text: 'How often has distraction interrupted your study or deep-work sessions?' },
  { id: 56, subscale: 'motivation', reverse: false, text: 'How often have you procrastinated until stress forced you to act?' },
  { id: 57, subscale: 'motivation', reverse: false, text: 'How often have you doubted your ability to learn new skills?' },
  { id: 58, subscale: 'motivation', reverse: false, text: 'How often have you felt aimless or unsure what you are working toward?' },
  { id: 59, subscale: 'motivation', reverse: true, text: 'How often have you stayed absorbed in a productive task without forcing yourself?' },
  { id: 60, subscale: 'motivation', reverse: false, text: 'How often has mental fog slowed down your problem-solving?' },
  { id: 61, subscale: 'motivation', reverse: false, text: 'How often have you abandoned a plan mid-week due to low drive?' },

  // Work-Life Balance & Routine (Q62-Q70)
  { id: 62, subscale: 'workLifeBalance', reverse: false, text: 'How often have study or work pressures spilled into your meals or rest time?' },
  { id: 63, subscale: 'workLifeBalance', reverse: true, text: 'How often have you made time for physical movement, fresh air, or stretching?' },
  { id: 64, subscale: 'workLifeBalance', reverse: false, text: 'How often have you skipped breaks because you felt guilty resting?' },
  { id: 65, subscale: 'workLifeBalance', reverse: false, text: 'How often have you neglected hydration or balanced meals during busy days?' },
  { id: 66, subscale: 'workLifeBalance', reverse: false, text: 'How often have you felt unable to disconnect from notifications or academic messages?' },
  { id: 67, subscale: 'workLifeBalance', reverse: false, text: 'How often has your daily routine felt chaotic or unstructured?' },
  { id: 68, subscale: 'workLifeBalance', reverse: true, text: 'How often have you set healthy boundaries around your personal downtime?' },
  { id: 69, subscale: 'workLifeBalance', reverse: false, text: 'How often have you spent weekends catching up rather than resting?' },
  { id: 70, subscale: 'workLifeBalance', reverse: false, text: 'How often have you felt there is never enough time in the day for yourself?' },
];

export function getAppendixSubscaleSummary() {
  return SUBSCALES.map((s) => {
    const items = QUESTIONS.filter((q) => q.subscale === s.key);
    const ids = items.map((i) => i.id);
    const reverseIds = items.filter((i) => i.reverse).map((i) => i.id);
    return {
      subscale: s.key,
      label: s.label,
      questionRange: `Q${ids[0]}-Q${ids[ids.length - 1]} (${ids.length} items)`,
      reverseScoredIds: reverseIds,
      answerScale: '0 (Never) to 4 (Nearly every day)',
      scoringRule: 'Sum item scores (4 - raw for reverse items), normalize to 0-100: round((sum / (n * 4)) * 100)',
    };
  });
}
