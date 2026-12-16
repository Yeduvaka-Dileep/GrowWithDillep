/** MOCK "server" data: courses as `/catalog/courses` would return them. */
import type { Course, CourseModule, Lesson, LessonFile, LessonKind } from '@/features/catalog/types'

type LessonRow = [title: string, kind: LessonKind, size: number, isPreview?: boolean]

const FILE_TYPE: Record<
  Exclude<LessonKind, 'article'>,
  [ext: string, mime: string, perUnit: number]
> = {
  video: ['mp4', 'video/mp4', 9_000_000],
  audio: ['mp3', 'audio/mpeg', 1_000_000],
  pdf: ['pdf', 'application/pdf', 180_000],
  document: [
    'docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    60_000,
  ],
  image: ['png', 'image/png', 900_000],
  file: ['zip', 'application/zip', 2_000_000],
}

const fileFor = (lessonId: string, title: string, kind: LessonKind, size: number) => {
  if (kind === 'article') return null
  const [ext, mimeType, perUnit] = FILE_TYPE[kind]
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const file: LessonFile = {
    mediaId: `med_${lessonId}`,
    name: `${base}.${ext}`,
    mimeType,
    sizeBytes: Math.max(1, size) * perUnit,
  }
  return file
}

const articleText = (title: string) =>
  [
    `${title}: the key ideas in one place, written for quick revision before the exam.`,
    'Read it once slowly, then come back to the summary points the week before your exam. Each point links to the lesson where it is explained in detail.',
    'Tip: make your own one-line note for every paragraph. Writing it in your words is what makes it stick.',
  ].join('\n\n')

/** Compact builder: `size` is minutes for video/audio/article, pages for PDF/documents. */
const mod = (id: string, title: string, rows: LessonRow[]): CourseModule => ({
  id,
  title,
  lessons: rows.map(([lessonTitle, kind, size, isPreview = false], index): Lesson => {
    const lessonId = `${id}_l${index + 1}`
    const isPaged = kind === 'pdf' || kind === 'document'
    return {
      id: lessonId,
      title: lessonTitle,
      kind,
      isPreview,
      ...(isPaged
        ? { pages: size }
        : kind === 'image' || kind === 'file'
          ? {}
          : { durationMin: size }),
      file: fileFor(lessonId, lessonTitle, kind, size),
      ...(kind === 'article' ? { text: articleText(lessonTitle) } : {}),
    }
  }),
})

const base = {
  sectionId: 'sec_courses',
  status: 'published' as const,
  language: 'English & Hindi',
  imageUrl: null,
}

const path = (id: string) => `/sec_courses/${id}/`

export const MOCK_COURSES: Course[] = [
  {
    ...base,
    id: 'crs_ssc_cgl',
    slug: 'ssc-cgl-complete-2027',
    path: path('crs_ssc_cgl'),
    title: 'SSC CGL 2027 — Complete Course',
    subtitle: 'Tier 1 and Tier 2 preparation with 400+ video lessons, notes and full mock tests.',
    description: [
      'A complete, structured path to the SSC Combined Graduate Level exam. Every topic of the official syllabus is covered from the basics, with shortcut methods for speed.',
      'Each module ends with practice sets and downloadable-free notes you can read in the secure viewer. Weekly live doubt sessions are recorded and added to the course.',
    ],
    categoryId: 'cat_govt',
    visibility: 'paid',
    level: 'intermediate',
    instructor: {
      name: 'Vikram Singh',
      title: 'SSC mentor, 9 years',
      bio: 'Has guided 12,000+ aspirants; former SSC CGL selectee (AIR 214).',
    },
    outcomes: [
      'Cover the full Tier 1 and Tier 2 syllabus',
      'Solve quant questions in under 40 seconds with shortcuts',
      'Build vocabulary and grammar for the English section',
      'Practise with 20 full-length mock tests',
    ],
    modules: [
      mod('ssc_m1', 'Getting started', [
        ['How the SSC CGL exam works', 'video', 12, true],
        ['Study plan for 6 months', 'pdf', 8, true],
      ]),
      mod('ssc_m2', 'Quantitative aptitude', [
        ['Percentages — concepts & shortcuts', 'video', 48],
        ['Profit, loss and discount', 'video', 52],
        ['Time & work', 'video', 45],
        ['Quant formula sheet', 'pdf', 24],
      ]),
      mod('ssc_m3', 'English language', [
        ['Reading comprehension strategy', 'video', 38],
        ['Error spotting', 'video', 41],
        ['500 must-know words', 'pdf', 36],
      ]),
      mod('ssc_m4', 'General awareness', [
        ['Static GK in one shot', 'video', 95],
        ['Indian polity summary', 'article', 20],
      ]),
    ],
    rating: 4.8,
    ratingCount: 2140,
    learnersCount: 18450,
    isFeatured: true,
    publishedAt: '2026-04-10T04:30:00.000Z',
    updatedAt: '2026-11-25T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_banking_po',
    slug: 'banking-po-prelims-mains',
    path: path('crs_banking_po'),
    title: 'Banking PO — Prelims + Mains',
    subtitle: 'IBPS and SBI PO preparation with sectional tests and interview guidance.',
    description: [
      'Prepare for IBPS PO and SBI PO with one course. Prelims speed-building first, then mains-level data interpretation, descriptive writing and banking awareness.',
    ],
    categoryId: 'cat_banking',
    visibility: 'paid',
    level: 'intermediate',
    instructor: {
      name: 'Meera Iyer',
      title: 'Former bank PO',
      bio: 'Cleared SBI PO 2018; teaches DI and banking awareness.',
    },
    outcomes: [
      'Master data interpretation sets',
      'Write descriptive essays and letters',
      'Learn banking and financial awareness',
      'Prepare for the interview round',
    ],
    modules: [
      mod('bank_m1', 'Orientation', [['IBPS vs SBI PO — what changes', 'video', 15, true]]),
      mod('bank_m2', 'Reasoning & puzzles', [
        ['Seating arrangement puzzles', 'video', 55],
        ['Syllogisms made simple', 'video', 40],
      ]),
      mod('bank_m3', 'Data interpretation', [
        ['Tables and bar graphs', 'video', 50],
        ['Caselets', 'video', 47],
        ['DI practice book', 'pdf', 60],
      ]),
      mod('bank_m4', 'Banking awareness', [
        ['RBI and monetary policy', 'article', 25],
        ['Banking terms glossary', 'pdf', 18],
      ]),
    ],
    rating: 4.6,
    ratingCount: 980,
    learnersCount: 7320,
    isFeatured: true,
    publishedAt: '2026-05-02T04:30:00.000Z',
    updatedAt: '2026-11-18T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_reasoning',
    slug: 'logical-reasoning-masterclass',
    path: path('crs_reasoning'),
    title: 'Logical Reasoning Masterclass',
    subtitle: 'Every reasoning topic asked in SSC, banking and railway exams.',
    description: [
      'Topic-wise reasoning from coding-decoding to advanced puzzles, with a method for every question type.',
    ],
    categoryId: 'cat_govt',
    visibility: 'paid',
    level: 'beginner',
    instructor: {
      name: 'Vikram Singh',
      title: 'SSC mentor, 9 years',
      bio: 'Has guided 12,000+ aspirants.',
    },
    outcomes: [
      'Solve coding-decoding quickly',
      'Crack blood relations and directions',
      'Handle puzzles calmly',
    ],
    modules: [
      mod('rsn_m1', 'Verbal reasoning', [
        ['Coding-decoding', 'video', 35, true],
        ['Blood relations', 'video', 30],
        ['Direction sense', 'video', 28],
      ]),
      mod('rsn_m2', 'Non-verbal reasoning', [
        ['Mirror and water images', 'video', 22],
        ['Practice set', 'pdf', 30],
      ]),
    ],
    rating: 4.7,
    ratingCount: 640,
    learnersCount: 5210,
    isFeatured: false,
    publishedAt: '2026-06-20T04:30:00.000Z',
    updatedAt: '2026-10-30T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_spoken_english',
    slug: 'spoken-english-confidence',
    path: path('crs_spoken_english'),
    title: 'Spoken English with Confidence',
    subtitle: 'Speak fluently in daily life, interviews and the workplace.',
    description: [
      'Short daily lessons, real conversations and pronunciation drills designed for Indian learners.',
    ],
    categoryId: 'cat_skills',
    visibility: 'paid',
    level: 'beginner',
    language: 'English',
    instructor: {
      name: 'Sarah Thomas',
      title: 'Communication coach',
      bio: 'CELTA-certified trainer with 11 years of corporate training.',
    },
    outcomes: [
      'Speak without translating in your head',
      'Introduce yourself in interviews',
      'Fix common pronunciation errors',
    ],
    modules: [
      mod('eng_m1', 'Foundations', [
        ['Why you hesitate — and how to stop', 'video', 14, true],
        ['Daily speaking routine', 'article', 10],
      ]),
      mod('eng_m2', 'Real conversations', [
        ['Small talk at work', 'video', 25],
        ['Phone and video calls', 'video', 22],
        ['Interview answers that work', 'video', 35],
      ]),
    ],
    rating: 4.5,
    ratingCount: 1210,
    learnersCount: 9860,
    isFeatured: true,
    publishedAt: '2026-03-15T04:30:00.000Z',
    updatedAt: '2026-09-12T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_python',
    slug: 'python-for-absolute-beginners',
    path: path('crs_python'),
    title: 'Python for Absolute Beginners',
    subtitle: 'Learn programming from zero and build five small projects.',
    description: [
      'No prior coding needed. Install Python, learn the fundamentals and finish with projects you can show.',
    ],
    categoryId: 'cat_tech',
    visibility: 'paid',
    level: 'beginner',
    language: 'English',
    instructor: {
      name: 'Arjun Mehta',
      title: 'Software engineer',
      bio: 'Backend engineer and part-time teacher.',
    },
    outcomes: [
      'Write Python programs confidently',
      'Understand data types, loops and functions',
      'Build five projects',
    ],
    modules: [
      mod('py_m1', 'Setup', [['Installing Python and VS Code', 'video', 18, true]]),
      mod('py_m2', 'Fundamentals', [
        ['Variables and data types', 'video', 32],
        ['Loops and conditions', 'video', 40],
        ['Functions', 'video', 36],
        ['Cheat sheet', 'pdf', 6],
      ]),
      mod('py_m3', 'Projects', [
        ['Expense tracker', 'video', 55],
        ['Quiz game', 'video', 48],
      ]),
    ],
    rating: 4.9,
    ratingCount: 430,
    learnersCount: 3120,
    isFeatured: true,
    publishedAt: '2026-10-28T04:30:00.000Z',
    updatedAt: '2026-11-29T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_current_affairs',
    slug: 'current-affairs-monthly',
    path: path('crs_current_affairs'),
    title: 'Current Affairs — Monthly Digest',
    subtitle: 'Free monthly summary of national and international news for exams.',
    description: [
      'A free course updated every month. Download the PDFs, print them and revise anywhere.',
    ],
    categoryId: 'cat_govt',
    visibility: 'public',
    level: 'beginner',
    instructor: { name: 'Editorial team', title: 'Content team', bio: 'Our in-house editors.' },
    outcomes: ['Stay updated in 30 minutes a month', 'Revise with one-page summaries'],
    modules: [
      mod('ca_m1', 'November 2026', [
        ['National news roundup', 'article', 15],
        ['One-page summary', 'pdf', 2],
        ['Monthly quiz (50 questions)', 'pdf', 8],
      ]),
      mod('ca_m2', 'October 2026', [
        ['October digest', 'pdf', 14],
        ['Maps and places in the news', 'image', 1],
        ['Audio recap for your commute', 'audio', 22],
      ]),
    ],
    rating: 4.4,
    ratingCount: 3100,
    learnersCount: 41200,
    isFeatured: false,
    publishedAt: '2026-01-05T04:30:00.000Z',
    updatedAt: '2026-12-01T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_interview_basics',
    slug: 'interview-basics',
    path: path('crs_interview_basics'),
    title: 'Interview Basics',
    subtitle: 'Free: prepare your introduction, resume and common answers.',
    description: [
      'A short, free course on getting interview-ready. Download the resume template and the answer sheet and keep them.',
    ],
    categoryId: 'cat_skills',
    visibility: 'public',
    level: 'beginner',
    instructor: {
      name: 'Sarah Thomas',
      title: 'Communication coach',
      bio: 'CELTA-certified trainer.',
    },
    outcomes: ['Answer "Tell me about yourself"', 'Prepare a one-page resume'],
    modules: [
      mod('int_m1', 'Interview basics', [
        ['Your introduction', 'video', 12],
        ['Resume template', 'document', 2],
        ['Top 25 answers sheet', 'pdf', 6],
        ['Mock interview audio', 'audio', 18],
      ]),
    ],
    rating: 4.3,
    ratingCount: 290,
    learnersCount: 6400,
    isFeatured: false,
    publishedAt: '2026-02-11T04:30:00.000Z',
    updatedAt: '2026-08-02T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_pyq_papers',
    slug: 'previous-year-papers',
    path: path('crs_pyq_papers'),
    title: 'Previous Year Papers — SSC & Banking',
    subtitle: 'Free solved papers from the last five years, ready to download and print.',
    description: [
      'Every paper comes with an answer key and short solutions. Download them, print them and practise under exam timing.',
    ],
    categoryId: 'cat_govt',
    visibility: 'public',
    level: 'intermediate',
    instructor: { name: 'Editorial team', title: 'Content team', bio: 'Our in-house editors.' },
    outcomes: ['Know the real exam pattern', 'Practise with official questions'],
    modules: [
      mod('pyq_m1', 'SSC CGL', [
        ['SSC CGL 2025 Tier 1 — solved', 'pdf', 32],
        ['SSC CGL 2024 Tier 1 — solved', 'pdf', 30],
      ]),
      mod('pyq_m2', 'Banking', [
        ['IBPS PO 2025 Prelims — solved', 'pdf', 28],
        ['Answer-key spreadsheet', 'document', 4],
        ['All papers (zip)', 'file', 40],
      ]),
    ],
    rating: 4.7,
    ratingCount: 1280,
    learnersCount: 22800,
    isFeatured: false,
    publishedAt: '2026-09-14T04:30:00.000Z',
    updatedAt: '2026-11-30T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_computer_basics',
    slug: 'computer-basics-free',
    path: path('crs_computer_basics'),
    title: 'Computer Basics for Exams',
    subtitle: 'Free notes and short videos on the computer awareness section.',
    description: [
      'Hardware, software, MS Office, internet and security — the topics asked in banking and state exams.',
    ],
    categoryId: 'cat_tech',
    visibility: 'public',
    level: 'beginner',
    instructor: {
      name: 'Arjun Nair',
      title: 'Software engineer',
      bio: 'Teaches programming to first-time learners.',
    },
    outcomes: ['Score full marks in computer awareness', 'Use shortcuts in MS Office'],
    modules: [
      mod('cb_m1', 'Essentials', [
        ['Parts of a computer', 'video', 14],
        ['Computer awareness notes', 'pdf', 22],
        ['Keyboard shortcuts poster', 'image', 1],
        ['MS Office practice files', 'file', 6],
      ]),
    ],
    rating: 4.5,
    ratingCount: 640,
    learnersCount: 9100,
    isFeatured: false,
    publishedAt: '2026-08-21T04:30:00.000Z',
    updatedAt: '2026-11-10T04:30:00.000Z',
  },
  {
    ...base,
    id: 'crs_upsc_prelims',
    slug: 'upsc-prelims-2027',
    path: path('crs_upsc_prelims'),
    title: 'UPSC Prelims 2027 (in preparation)',
    subtitle: 'Draft course — visible to admins only until it is published.',
    description: ['Being recorded. Hidden from learners.'],
    categoryId: 'cat_govt',
    visibility: 'paid',
    status: 'draft',
    level: 'advanced',
    instructor: { name: 'Editorial team', title: 'Content team', bio: 'Our in-house editors.' },
    outcomes: ['Coming soon'],
    modules: [mod('upsc_m1', 'Introduction', [['Course overview', 'video', 10]])],
    rating: 0,
    ratingCount: 0,
    learnersCount: 0,
    isFeatured: false,
    publishedAt: '2026-12-01T04:30:00.000Z',
    updatedAt: '2026-12-01T04:30:00.000Z',
  },
]
