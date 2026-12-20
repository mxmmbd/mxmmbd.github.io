// Single source for the home page: the hero list, the globe and the map section.
// Every title, tag, date and label is copied word for word from the live pages.
window.PORTFOLIO = {
  // Hero title, split across the centre seam.
  name: { full: 'Maxime M', left: 'Maxime', right: 'M.' },

  // Featured Work (hero list after the dissolve), in priority order. key = place on the globe.
  selected: [
    { title: 'Humanoid Teleoperation Exoskeleton', tag: 'Dexmate · Robotics Engineering', place: 'Santa Clara', year: '2026', key: 'sc', href: 'experience.html?open=dexmate#dexmate' },
    { title: 'VLA Fine-Tuning — Two-Finger Robotic Hand', tag: 'Columbia · ROAM Lab', place: 'New York', year: '2026', key: 'ny', href: 'research.html?open=vla-hand#vla-hand' },
    { title: 'SBB Packbot — Rail Maintenance Robot', tag: 'HSLU / SBB · Research', place: 'Rotkreuz', year: '2024 - 2025', key: 'rk', href: 'experience.html?open=sbb#sbb' },
    { title: 'F1TENTH, ForzaETH: Autonomous Racing', tag: 'ETH Zurich · ForzaETH', place: 'Zurich', year: '2024', key: 'zh', href: 'research.html?open=f1tenth#f1tenth' },
    { title: 'MiniBEE — Manipulator Kinematic Optimization', tag: 'Columbia · ROAM Lab', place: 'New York', year: '2026', key: 'ny', href: 'research.html?open=minibee#minibee' }
  ],

  // Map section: every card with its place group (ch = Switzerland, ny = New York, sc = Santa Clara).
  entries: [
    { group: 'sc', title: 'Dexmate — Robotics Engineering Intern', org: 'Dexmate', page: 'Work Experience', date: 'May – Aug 2026', href: 'experience.html?open=dexmate#dexmate' },
    { group: 'ny', title: 'VLA Fine-Tuning — Two-Finger Robotic Hand', org: 'Columbia University · ROAM Lab', page: 'Research', date: '2026', href: 'research.html?open=vla-hand#vla-hand' },
    { group: 'ny', title: 'MiniBEE — Manipulator Kinematic Optimization', org: 'Columbia University · ROAM Lab', page: 'Research', date: '2026', href: 'research.html?open=minibee#minibee' },
    { group: 'ny', title: 'Space Rover Platform', org: 'Columbia University · Stark Lab', page: 'Projects', date: 'Spring 2026', href: 'projects.html?open=rover#rover' },
    { group: 'ny', title: 'Recycling Conveyor Sorting System', org: 'Columbia University', page: 'Projects', date: 'Spring 2026', href: 'projects.html?open=conveyor#conveyor' },
    { group: 'ny', title: 'CleanHands — Subway Hand Hygiene Service', org: 'Columbia University', page: 'Projects', date: 'Fall 2026', href: 'projects.html?open=cleanhands#cleanhands' },
    { group: 'ny', title: 'Crawler Robot', org: 'Columbia University', page: 'Projects', date: 'Fall 2025', href: 'projects.html?open=crawler#crawler' },
    { group: 'ny', title: 'Safe Path Generation — Franka Panda Arm', org: 'Columbia University', page: 'Projects', date: 'Fall 2025', href: 'projects.html?open=franka#franka' },
    { group: 'ny', title: 'RL for Restaurant Inventory Management', org: 'Columbia University', page: 'Projects', date: 'Fall 2025', href: 'projects.html?open=rl#rl' },
    { group: 'ny', title: 'Columbia Engineering Autonomous Racing Team — Co-Founder', org: 'Columbia University', page: 'Leadership &amp; Extracurricular', date: '2025 – 2026', href: 'experience.html?open=racing#racing' },
    { group: 'ch', title: 'HSLU / SBB — AI &amp; Robotics Researcher', org: 'HSLU · Swiss Federal Railways (SBB)', page: 'Work Experience', date: 'Sep 2024 – Jan 2025', href: 'experience.html?open=sbb#sbb' },
    { group: 'ch', title: 'F1TENTH, ForzaETH: Autonomous Racing', org: 'ETH Zurich · PBL Lab: ForzaETH', page: 'Research', date: '2024', href: 'research.html?open=f1tenth#f1tenth' },
    { group: 'ch', title: 'Review of Vehicle Lane Changing Models', org: 'ETH Zurich · IDSC', page: 'Research', date: '2023–24', href: 'research.html?open=lane-changing#lane-changing' },
    { group: 'ch', title: 'IS Engineering AG — Assistant Mechanical Engineer', org: 'IS Engineering AG', page: 'Work Experience', date: 'Jun 2022 – Sep 2023', href: 'experience.html?open=ise#ise' },
    { group: 'ch', title: 'Theodor Zürrer AG — Polymechanic Intern', org: 'Theodor Zürrer AG', page: 'Work Experience', date: 'Jan – Feb 2021', href: 'experience.html?open=zurrer#zurrer' }
  ]
};
