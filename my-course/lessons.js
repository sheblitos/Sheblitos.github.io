/* =====================================================================
   7-DAY BREATH-HOLD COURSE · curriculum
   Edit this file to change titles, lengths, videos, downloads and tools.

   video:  'bunny:VIDEO_ID'  → Bunny Stream video, signed per student (recommended)
           'https://…'       → any embed URL (Vimeo, YouTube unlisted). Not protected.
           ''                → "video coming soon" placeholder
   files:  path inside the private Supabase bucket "course-files"
   tool:   pacer | stopwatch | co2 | o2   (shown under the video)
   ===================================================================== */
window.COURSE = {
  id: 'breath-hold-7',
  title: '7-Day Breath-Hold Course',
  welcome: {
    video: '',
    text: 'Welcome! One day at a time, about 20 minutes a day: learn, practise, reflect. Do the practice lying down or sitting back, never in water.'
  },
  days: [
    { n: 1, title: 'Understand your breath-hold', goal: 'Know what happens in a hold, the safety rules, recovery breathing, and your baseline time.',
      lessons: [
        { id: '1.1', title: 'What really happens when you hold your breath', min: 5, who: 'Shebl', kind: 'learn', video: '',
          points: ['Urge to breathe = CO₂, not lack of oxygen', 'Contractions are normal', 'Calm makes oxygen last longer'] },
        { id: '1.2', title: 'Safety rules + recovery breathing', min: 4, who: 'Shebl', kind: 'learn', video: '',
          points: ['Never in or near water without a trained buddy', 'Always sit or lie down', 'Never hyperventilate', 'Recovery: out a little · in fast · hold 1–2 s · ×3'],
          files: [{ name: 'Safety card', path: 'safety-card.pdf' }] },
        { id: '1.3', title: 'Your baseline hold', min: 6, who: 'Shebl + Rimi', kind: 'practise', video: '', tool: 'stopwatch',
          points: ['2 minutes of calm, normal breathing', 'Full, comfortable last breath', 'Hold until it really feels time to breathe', 'Save the time: it sets your level'],
          files: [{ name: 'Journal (7 days)', path: 'journal.pdf' }, { name: 'Level chart', path: 'level-chart.pdf' }] }
      ] },
    { n: 2, title: 'Breathe to relax', goal: 'Use belly breathing and a long exhale to calm down before every hold.',
      lessons: [
        { id: '2.1', title: 'Why the exhale calms you down', min: 4, who: 'Rimi', kind: 'learn', video: '',
          points: ['In 4 · out 8', 'Belly, not chest', 'Never fast, deep breathing'] },
        { id: '2.2', title: 'Guided breathe-up', min: 6, who: 'Rimi', kind: 'practise', video: '', tool: 'pacer',
          points: ['2 min belly breathing', '2 min of 4 in / 8 out', 'Final breath: belly, ribs, chest', '2 easy holds'],
          files: [{ name: 'Breathe-up audio (MP3)', path: 'breathe-up.mp3' }] },
        { id: '2.3', title: 'Compare with yesterday', min: 3, who: 'Shebl', kind: 'reflect', video: '',
          points: ['Calm comes first, time follows', 'Journal: when did the urge start?'] }
      ] },
    { n: 3, title: 'Tolerate the urge', goal: 'Get used to the urge to breathe with your first CO₂ table.',
      lessons: [
        { id: '3.1', title: 'What a CO₂ table is', min: 4, who: 'Shebl', kind: 'learn', video: '',
          points: ['Same hold, less rest every round', 'Uncomfortable at the end, never dizzy', 'Dizzy? Go back one level'] },
        { id: '3.2', title: 'CO₂ table: follow along', min: 14, who: 'Rimi', kind: 'practise', video: '', tool: 'co2',
          points: ['Lying down', 'Breathe-up only before round 1', 'Too hard? Stop the hold, it is only data'],
          files: [{ name: 'CO₂ table sheet', path: 'co2-table.pdf' }] },
        { id: '3.3', title: 'Staying soft through contractions', min: 3, who: 'Shebl', kind: 'reflect', video: '',
          points: ['Let the belly move', 'Soft face and shoulders', 'Journal: which round did contractions start?'] }
      ] },
    { n: 4, title: 'Open your body', goal: 'A flexible ribcage and a relaxed body. A lighter day.',
      lessons: [
        { id: '4.1', title: 'Why flexibility matters', min: 3, who: 'Shebl', kind: 'learn', video: '',
          points: ['Fuller, easier breath', 'Tension burns oxygen'] },
        { id: '4.2', title: 'The 3 stretches', min: 8, who: 'Rimi', kind: 'practise', video: '',
          points: ['Side stretch', 'Ribcage twist', 'Diaphragm stretch: empty stomach only, skip if pregnant, high blood pressure or hernia'],
          files: [{ name: 'Stretch card', path: 'stretch-card.pdf' }] },
        { id: '4.3', title: 'Full-body relaxation scan', min: 6, who: 'Rimi', kind: 'reflect', video: '', tool: 'pacer',
          points: ['Toes to head, let each part go heavy', 'Soft face check: jaw, eyes, shoulders'],
          files: [{ name: 'Body-scan audio (MP3)', path: 'body-scan.mp3' }] }
      ] },
    { n: 5, title: 'The mental game', goal: 'Tools for the voice that says "stop now".',
      lessons: [
        { id: '5.1', title: 'The voice in your head', min: 5, who: 'Shebl', kind: 'learn', video: '',
          points: ['Thought → feeling → action', 'Two halves: easy phase, contraction phase'] },
        { id: '5.2', title: 'Focus anchors', min: 8, who: 'Rimi', kind: 'practise', video: '', tool: 'stopwatch',
          points: ['Hold 1: counting', 'Hold 2: body scan', 'Hold 3: visualisation', '2 minutes rest between holds'] },
        { id: '5.3', title: 'Write your answers', min: 3, who: 'Shebl', kind: 'reflect', video: '',
          points: ['Write your 3 quit thoughts', 'Write a true answer to each', 'Read them before every hold'],
          files: [{ name: 'Mental toolkit worksheet', path: 'mental-toolkit.pdf' }] }
      ] },
    { n: 6, title: 'Train your oxygen', goal: 'Longer holds with full rest, and the signals to stop.',
      lessons: [
        { id: '6.1', title: 'What an O₂ table is', min: 4, who: 'Shebl', kind: 'learn', video: '',
          points: ['Rest stays 2:00, the hold grows', 'Stop signals: dizzy, tingling, tunnel vision', 'Never above 80% of your best'] },
        { id: '6.2', title: 'O₂ table: follow along', min: 18, who: 'Rimi', kind: 'practise', video: '', tool: 'o2',
          points: ['6 rounds', 'Use your anchor from Day 5 in the long holds'],
          files: [{ name: 'O₂ table sheet', path: 'o2-table.pdf' }] },
        { id: '6.3', title: 'Reading your body', min: 3, who: 'Shebl', kind: 'reflect', video: '',
          points: ['Contractions later than Day 1?', 'Sleep well: tomorrow is test day'] }
      ] },
    { n: 7, title: 'Test day and your plan', goal: 'A new personal best, measured progress, and a plan to keep going.',
      lessons: [
        { id: '7.1', title: 'How to prepare for your best hold', min: 4, who: 'Shebl', kind: 'learn', video: '',
          points: ['Someone in the room', 'Warm-up holds at 50% and 70%', 'Use your anchor and your answers'] },
        { id: '7.2', title: 'Guided test', min: 12, who: 'Rimi', kind: 'practise', video: '', tool: 'stopwatch',
          points: ['Warm-up, 3-minute breathe-up, best hold', 'Recovery breathing', 'Compare with Day 1'] },
        { id: '7.3', title: 'Your 4-week plan + next step', min: 6, who: 'Shebl', kind: 'reflect', video: '',
          points: ['3 sessions a week, 20 minutes', 'Never two tables on consecutive days', 'Your €50 Barcelona code'],
          files: [{ name: '4-week plan', path: '4-week-plan.pdf' }] }
      ] }
  ],
  bonus: { title: 'Ready for the water', note: 'Unlocks after Day 7. Included from Day 1 with the Beginner course.',
    lessons: [
      { id: 'B1', title: 'Dry equalisation practice', min: 7, who: 'Shebl', kind: 'bonus', video: '',
        points: ['Gentle, never force', 'Stop if it hurts', 'Not with a cold or blocked nose'] },
      { id: 'B2', title: 'What to expect on your first freediving course', min: 6, who: 'Shebl', kind: 'bonus', video: '',
        points: ['Pool first, then the Mediterranean', 'All equipment provided', 'You will be one step ahead on day one'],
        files: [{ name: '"Your first course" checklist', path: 'first-course-checklist.pdf' }] }
    ] },

  /* Training tables from the course structure (seconds). */
  tables: {
    co2: {
      1: { hold: 30, rests: [90, 80, 70, 60, 50, 40, 30, 20] },
      2: { hold: 60, rests: [120, 105, 90, 75, 60, 45, 30, 15] },
      3: { hold: 90, rests: [120, 105, 90, 75, 60, 45, 30, 15] }
    },
    o2: {
      rest: 120,
      1: [25, 30, 35, 40, 45, 50],
      2: [45, 55, 65, 75, 85, 95],
      3: [75, 85, 95, 105, 115, 125]
    }
  }
};
