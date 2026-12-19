import { createPostIllustration, createSvgCover } from '../utils/formatters'

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString()
const daysAgo = (d) => new Date(Date.now() - d * 86400 * 1000).toISOString()

export const INITIAL_USERS = [
  {
    _id: 'u1',
    name: 'Aarav Mehta',
    email: 'aarav@example.com',
    headline: 'Senior Full-Stack Engineer at CloudScale | React, Node.js & Distributed Systems',
    location: 'Bengaluru, India',
    avatar: '',
    coverPhoto: createSvgCover('#0a66c2', '#004182', 'Engineering & Architecture'),
    bio: 'Building resilient cloud-native web applications with React, Node.js, and MongoDB. Passionate about developer experience, clean UI architecture, and mentoring early-career engineers.',
    skills: [
      { name: 'React.js', endorsements: 24 },
      { name: 'Node.js', endorsements: 19 },
      { name: 'MongoDB', endorsements: 15 },
      { name: 'TypeScript', endorsements: 18 },
      { name: 'Tailwind CSS', endorsements: 21 },
      { name: 'System Design', endorsements: 14 },
    ],
    experience: [
      {
        _id: 'exp1',
        title: 'Senior Full-Stack Engineer',
        company: 'CloudScale Technologies',
        employmentType: 'Full-time',
        location: 'Bengaluru, India',
        startDate: 'Jan 2023',
        endDate: 'Present',
        description:
          'Lead frontend and API platform initiatives serving 1.2M monthly active users. Reduced p95 latency by 38% across core feeds.',
      },
      {
        _id: 'exp2',
        title: 'Software Engineer',
        company: 'FinPulse Labs',
        employmentType: 'Full-time',
        location: 'Hyderabad, India',
        startDate: 'Jun 2020',
        endDate: 'Dec 2022',
        description:
          'Developed real-time analytics dashboards in React and Express microservices backed by MongoDB.',
      },
    ],
    education: [
      {
        _id: 'edu1',
        school: 'National Institute of Technology',
        degree: 'B.Tech',
        field: 'Computer Science & Engineering',
        startYear: '2016',
        endYear: '2020',
        description: 'Graduated with Distinction. President of the Open Source Developers Club.',
      },
    ],
    connections: ['u2', 'u3'],
    profileViews: 184,
    postImpressions: 2410,
  },
  {
    _id: 'u2',
    name: 'Priya Nair',
    email: 'priya@example.com',
    headline: 'Product Designer at Lumina AI | Design Systems & Accessible UX',
    location: 'Mumbai, India',
    avatar: '',
    coverPhoto: createSvgCover('#1d4ed8', '#312e81', 'Human-Centered Design'),
    bio: 'Design systems lead crafting crisp, inclusive interfaces for AI-first productivity tools. Former design mentor at ADPList.',
    skills: [
      { name: 'Design Systems', endorsements: 31 },
      { name: 'Figma', endorsements: 29 },
      { name: 'User Research', endorsements: 17 },
      { name: 'Prototyping', endorsements: 20 },
    ],
    experience: [
      {
        _id: 'exp3',
        title: 'Lead Product Designer',
        company: 'Lumina AI',
        employmentType: 'Full-time',
        location: 'Mumbai, India',
        startDate: 'Mar 2022',
        endDate: 'Present',
        description: 'Owning the multi-product design language and accessibility standards.',
      },
    ],
    education: [
      {
        _id: 'edu2',
        school: 'IDC School of Design, IIT Bombay',
        degree: 'M.Des',
        field: 'Interaction Design',
        startYear: '2019',
        endYear: '2021',
        description: 'Thesis on collaborative interfaces for knowledge workers.',
      },
    ],
    connections: ['u1', 'u4'],
    profileViews: 240,
    postImpressions: 3920,
  },
  {
    _id: 'u3',
    name: 'Marcus Vance',
    email: 'marcus@example.com',
    headline: 'Engineering Manager at StripeFlow | Hiring Frontend & Backend Engineers',
    location: 'San Francisco, CA',
    avatar: '',
    coverPhoto: createSvgCover('#0f172a', '#0a66c2', 'Scaling High-Trust Teams'),
    bio: 'Leading payment infrastructure and developer tools teams. Always happy to connect with curious builders.',
    skills: [
      { name: 'Engineering Management', endorsements: 42 },
      { name: 'Node.js', endorsements: 27 },
      { name: 'Distributed Systems', endorsements: 33 },
      { name: 'Technical Hiring', endorsements: 19 },
    ],
    experience: [
      {
        _id: 'exp4',
        title: 'Engineering Manager',
        company: 'StripeFlow',
        employmentType: 'Full-time',
        location: 'San Francisco, CA',
        startDate: 'Aug 2021',
        endDate: 'Present',
        description: 'Growing a 22-person full-stack organization across checkout and merchant analytics.',
      },
    ],
    education: [
      {
        _id: 'edu3',
        school: 'University of California, Berkeley',
        degree: 'B.S.',
        field: 'Electrical Engineering & Computer Sciences',
        startYear: '2012',
        endYear: '2016',
        description: '',
      },
    ],
    connections: ['u1'],
    profileViews: 315,
    postImpressions: 5400,
  },
  {
    _id: 'u4',
    name: 'Elena Rostova',
    email: 'elena@example.com',
    headline: 'Staff ML Engineer | LLMs, Retrieval Systems & Evaluation Pipelines',
    location: 'London, UK',
    avatar: '',
    coverPhoto: createSvgCover('#0369a1', '#0f766e', 'Applied AI Research'),
    bio: 'Turning research prototypes into reliable production ML services. Writing weekly notes on RAG evaluation.',
    skills: [
      { name: 'Machine Learning', endorsements: 38 },
      { name: 'Python', endorsements: 35 },
      { name: 'PyTorch', endorsements: 28 },
      { name: 'NLP', endorsements: 24 },
    ],
    experience: [
      {
        _id: 'exp5',
        title: 'Staff ML Engineer',
        company: 'DeepContext',
        employmentType: 'Full-time',
        location: 'London, UK',
        startDate: 'Feb 2023',
        endDate: 'Present',
        description: 'Architected hybrid search and evaluation pipelines for enterprise knowledge bases.',
      },
    ],
    education: [
      {
        _id: 'edu4',
        school: 'Imperial College London',
        degree: 'M.Sc.',
        field: 'Computing (Machine Learning)',
        startYear: '2017',
        endYear: '2018',
        description: '',
      },
    ],
    connections: ['u2'],
    profileViews: 410,
    postImpressions: 7850,
  },
  {
    _id: 'u5',
    name: 'Rohan Kulkarni',
    email: 'rohan@example.com',
    headline: 'Technical Recruiter at VercelStack | Connecting Engineers with High-Growth Startups',
    location: 'Pune, India',
    avatar: '',
    coverPhoto: createSvgCover('#0284c7', '#1e40af', 'Talent & Career Growth'),
    bio: 'Helping product-minded engineers find teams where they can do their best work. DM me if you are exploring React or Node roles!',
    skills: [
      { name: 'Technical Recruiting', endorsements: 26 },
      { name: 'Talent Strategy', endorsements: 19 },
      { name: 'Employer Branding', endorsements: 14 },
    ],
    experience: [
      {
        _id: 'exp6',
        title: 'Senior Technical Recruiter',
        company: 'VercelStack',
        employmentType: 'Full-time',
        location: 'Pune, India',
        startDate: 'May 2022',
        endDate: 'Present',
        description: 'Partnering with engineering leaders across APAC and EU.',
      },
    ],
    education: [
      {
        _id: 'edu5',
        school: 'Symbiosis Institute of Management',
        degree: 'MBA',
        field: 'Human Resources',
        startYear: '2018',
        endYear: '2020',
        description: '',
      },
    ],
    connections: [],
    profileViews: 190,
    postImpressions: 2100,
  },
  {
    _id: 'u6',
    name: 'Sofia Chen',
    email: 'sofia@example.com',
    headline: 'Frontend Architect at NovaCloud | Web Performance, React 19 & Accessibility',
    location: 'Singapore',
    avatar: '',
    coverPhoto: createSvgCover('#2563eb', '#0f172a', 'Web Performance & DX'),
    bio: 'Obsessed with sub-second page loads, semantic HTML, and maintainable component libraries.',
    skills: [
      { name: 'React.js', endorsements: 34 },
      { name: 'Web Performance', endorsements: 27 },
      { name: 'CSS Architecture', endorsements: 22 },
      { name: 'Tailwind CSS', endorsements: 25 },
    ],
    experience: [
      {
        _id: 'exp7',
        title: 'Frontend Architect',
        company: 'NovaCloud',
        employmentType: 'Full-time',
        location: 'Singapore',
        startDate: 'Oct 2021',
        endDate: 'Present',
        description: 'Leading web core vitals and micro-frontend architecture.',
      },
    ],
    education: [
      {
        _id: 'edu6',
        school: 'National University of Singapore',
        degree: 'B.Comp',
        field: 'Computer Science',
        startYear: '2015',
        endYear: '2019',
        description: '',
      },
    ],
    connections: [],
    profileViews: 280,
    postImpressions: 4300,
  },
]

export const INITIAL_POSTS = [
  {
    _id: 'p1',
    authorId: 'u2',
    content:
      'Just wrapped up a 6-week overhaul of our design system tokens and component primitives. One takeaway for cross-functional teams: pairing a Figma variable audit with actual React component audits cuts handoff bugs in half.\n\nHappy to share our checklist if anyone is going through a design system refresh this quarter!',
    image: createPostIllustration(
      '2026 Design System Benchmark',
      'Shared token architecture across React + Tailwind + Figma'
    ),
    likes: ['u1', 'u3', 'u4'],
    comments: [
      {
        _id: 'c1',
        userId: 'u1',
        text: 'Would love to see that checklist, Priya! Our team is standardizing spacing and card states right now.',
        createdAt: hoursAgo(2),
      },
      {
        _id: 'c2',
        userId: 'u3',
        text: 'Consistent tokens save so many review cycles. Great writeup!',
        createdAt: hoursAgo(1),
      },
    ],
    createdAt: hoursAgo(4),
  },
  {
    _id: 'p2',
    authorId: 'u3',
    content:
      'We are hiring two Full-Stack Engineers (React + Node.js + MongoDB) on my team at StripeFlow!\n\nWhat we value most in interviews:\n1. Clear communication when debugging unfamiliar systems\n2. Pragmatic trade-offs over over-engineering\n3. Empathy for end users\n\nCheck out the Jobs tab or message me directly if you want to chat.',
    image: '',
    likes: ['u1', 'u5'],
    comments: [
      {
        _id: 'c3',
        userId: 'u5',
        text: 'Boosting this for folks in my network — fantastic team to join!',
        createdAt: hoursAgo(6),
      },
    ],
    createdAt: hoursAgo(9),
  },
  {
    _id: 'p3',
    authorId: 'u1',
    content:
      'Excited to share that we migrated our primary feed service to a cleaner Express + MongoDB aggregation pipeline with cursor-based pagination. Response times dropped from 420ms to 85ms at p95.\n\nSmall architectural wins compound quickly!',
    image: '',
    likes: ['u2', 'u4', 'u6'],
    comments: [
      {
        _id: 'c4',
        userId: 'u4',
        text: '85ms p95 is super crisp. Did you add compound indexes on authorId + createdAt?',
        createdAt: daysAgo(1),
      },
    ],
    createdAt: daysAgo(1),
  },
  {
    _id: 'p4',
    authorId: 'u4',
    content:
      'Hot take: 80% of production LLM quality issues are actually retrieval and data hygiene issues, not model capability issues.\n\nBefore swapping models, inspect your chunk boundaries, metadata filters, and evaluation dataset.',
    image: '',
    likes: ['u1', 'u2', 'u3', 'u6'],
    comments: [],
    createdAt: daysAgo(2),
  },
]

export const INITIAL_REQUESTS = [
  {
    _id: 'req1',
    fromUserId: 'u5',
    toUserId: 'u1',
    status: 'pending',
    note: 'Hi Aarav! Loved your post on MongoDB cursor pagination — would love to stay connected.',
    createdAt: hoursAgo(5),
  },
  {
    _id: 'req2',
    fromUserId: 'u6',
    toUserId: 'u1',
    status: 'pending',
    note: 'Hey Aarav, fellow React architect here. Let us connect!',
    createdAt: daysAgo(1),
  },
]

export const INITIAL_CONVERSATIONS = [
  {
    _id: 'conv1',
    participants: ['u1', 'u2'],
    messages: [
      {
        _id: 'm1',
        senderId: 'u2',
        text: 'Hey Aarav! Saw your comment on the design system post. Sending you our token checklist shortly.',
        createdAt: hoursAgo(3),
      },
      {
        _id: 'm2',
        senderId: 'u1',
        text: 'Thanks Priya! Really appreciate it — especially curious how you named surface vs. border tokens.',
        createdAt: hoursAgo(2),
      },
      {
        _id: 'm3',
        senderId: 'u2',
        text: 'We kept semantic names like surface-card, border-subtle, and accent-primary. Works super smoothly with Tailwind v4.',
        createdAt: hoursAgo(1),
      },
    ],
    unreadBy: [],
  },
  {
    _id: 'conv2',
    participants: ['u1', 'u3'],
    messages: [
      {
        _id: 'm4',
        senderId: 'u3',
        text: 'Hi Aarav, hope your week is going well! Are you speaking at the Bengaluru JS meetup next month?',
        createdAt: daysAgo(1),
      },
    ],
    unreadBy: ['u1'],
  },
]

export const INITIAL_NOTIFICATIONS = [
  {
    _id: 'n1',
    type: 'like',
    actorId: 'u2',
    message: 'Priya Nair liked your post about Express + MongoDB aggregation pipelines.',
    link: '/',
    read: false,
    createdAt: hoursAgo(1),
  },
  {
    _id: 'n2',
    type: 'connection_request',
    actorId: 'u5',
    message: 'Rohan Kulkarni sent you a connection invitation.',
    link: '/network',
    read: false,
    createdAt: hoursAgo(5),
  },
  {
    _id: 'n3',
    type: 'comment',
    actorId: 'u4',
    message: 'Elena Rostova commented on your post: "85ms p95 is super crisp..."',
    link: '/',
    read: false,
    createdAt: daysAgo(1),
  },
  {
    _id: 'n4',
    type: 'job',
    actorId: 'u3',
    message: 'New job match: Senior Full-Stack Engineer (React & Node.js) at StripeFlow.',
    link: '/jobs',
    read: true,
    createdAt: daysAgo(2),
  },
]

export const INITIAL_JOBS = [
  {
    _id: 'j1',
    title: 'Senior Full-Stack Engineer (React & Node.js)',
    company: 'StripeFlow',
    location: 'Bengaluru, India (Hybrid)',
    workplaceType: 'Hybrid',
    employmentType: 'Full-time',
    salary: '$110,000 - $145,000 / yr',
    applicants: 34,
    postedAt: hoursAgo(8),
    skills: ['React.js', 'Node.js', 'MongoDB', 'Tailwind CSS'],
    description:
      'Join our Merchant Experience team to build responsive web applications, resilient Express APIs, and intuitive financial dashboards used by thousands of businesses worldwide.',
    responsibilities: [
      'Architect and ship reusable React components with modern state management and Tailwind CSS.',
      'Design scalable REST APIs and MongoDB schemas with strong indexing and security practices.',
      'Collaborate closely with Product Designers and Engineering Managers on high-impact initiatives.',
      'Mentor junior engineers through code reviews and architecture discussions.',
    ],
  },
  {
    _id: 'j2',
    title: 'Staff Frontend Architect',
    company: 'NovaCloud',
    location: 'Singapore (Remote)',
    workplaceType: 'Remote',
    employmentType: 'Full-time',
    salary: '$140,000 - $175,000 / yr',
    applicants: 19,
    postedAt: daysAgo(1),
    skills: ['React.js', 'TypeScript', 'Web Performance', 'Design Systems'],
    description:
      'Lead frontend platform strategy across NovaCloud developer console products. Focus on Core Web Vitals, accessibility, and shared UI primitives.',
    responsibilities: [
      'Define frontend architecture standards across 5 product squads.',
      'Drive bundle optimization, streaming data patterns, and WCAG AA compliance.',
      'Partner with Design Systems leads to ship accessible UI packages.',
    ],
  },
  {
    _id: 'j3',
    title: 'Product Designer — Design Systems',
    company: 'Lumina AI',
    location: 'Mumbai, India (Hybrid)',
    workplaceType: 'Hybrid',
    employmentType: 'Full-time',
    salary: '$85,000 - $115,000 / yr',
    applicants: 47,
    postedAt: daysAgo(2),
    skills: ['Design Systems', 'Figma', 'Prototyping', 'User Research'],
    description:
      'Shape the next generation of AI workspace patterns at Lumina AI. You will maintain our token architecture and partner closely with frontend engineers.',
    responsibilities: [
      'Maintain and expand multi-brand Figma component libraries.',
      'Run usability studies and craft clean, intuitive interaction specs.',
      'Collaborate with React engineers on pixel-accurate implementation.',
    ],
  },
  {
    _id: 'j4',
    title: 'Backend Platform Engineer (MongoDB & Express)',
    company: 'CloudScale Technologies',
    location: 'Hyderabad, India (On-site)',
    workplaceType: 'On-site',
    employmentType: 'Full-time',
    salary: '$95,000 - $125,000 / yr',
    applicants: 28,
    postedAt: daysAgo(3),
    skills: ['Node.js', 'Express.js', 'MongoDB', 'System Design'],
    description:
      'Build high-throughput ingestion pipelines, authentication services, and real-time notification systems on Node.js and MongoDB.',
    responsibilities: [
      'Own service reliability, query performance, and database migrations.',
      'Implement secure JWT authentication and role-based authorization.',
      'Improve observability with structured logging and automated integration tests.',
    ],
  },
  {
    _id: 'j5',
    title: 'Full-Stack Engineering Intern',
    company: 'VercelStack',
    location: 'Remote',
    workplaceType: 'Remote',
    employmentType: 'Internship',
    salary: '$2,500 / mo',
    applicants: 92,
    postedAt: daysAgo(4),
    skills: ['React.js', 'JavaScript', 'Node.js', 'Git'],
    description:
      'A 6-month hands-on internship working alongside senior engineers on customer-facing web apps and internal developer tooling.',
    responsibilities: [
      'Ship production features across React frontend and Node.js backend.',
      'Write unit and integration tests for new endpoints and UI flows.',
      'Participate in weekly engineering demos and mentorship sessions.',
    ],
  },
]

export const INDUSTRY_NEWS = [
  {
    id: 'news1',
    title: 'Full-stack TypeScript & React 19 adoption surges',
    meta: '4h ago • 14,200 readers',
  },
  {
    id: 'news2',
    title: 'Remote & hybrid tech hiring rebounds in Q4',
    meta: '9h ago • 9,840 readers',
  },
  {
    id: 'news3',
    title: 'Design systems converge on CSS-first tokens',
    meta: '1d ago • 6,510 readers',
  },
  {
    id: 'news4',
    title: 'MongoDB indexing patterns for social feeds',
    meta: '2d ago • 5,120 readers',
  },
]
