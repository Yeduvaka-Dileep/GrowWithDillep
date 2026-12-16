/** MOCK "server" data: what `/site/config` and `/site/pages/:slug` would return. */
import type { LegalPage, SiteConfig } from '@/features/cms/types'
import { MOCK_HOMEPAGE } from './mockHomepage'

export const MOCK_SITE_CONFIG: SiteConfig = {
  brand: { name: 'LearnSphere', tagline: 'Learn. Prepare. Succeed.', logo: null, favicon: null },
  theme: { preset: 'royal_indigo' },
  announcement: {
    id: 'ann_2026_12',
    enabled: true,
    message: 'December offer: up to 60% off every course plan.',
    link: { label: 'See courses', to: '/courses' },
  },
  menu: [
    { label: 'Home', to: '/' },
    { label: 'Courses', to: '/courses' },
    { label: 'Free resources', to: '/free-resources' },
    { label: 'Exam calendar', to: '/exams' },
    { label: 'Prompt studio', to: '/prompts' },
    { label: 'My Library', to: '/library', audience: 'members' },
  ],
  chat: {
    enabled: true,
    number: '',
    title: 'Chat with us',
    greeting: 'Hi! How can we help you?',
    message: 'Hi, I have a question.',
    replies: [
      { id: 'q1', question: 'How do I buy a course?', answer: 'Open it and choose a plan.' },
    ],
  },
  footer: {
    about:
      'Exam preparation and career skills, taught by experienced mentors. Watch online on any device.',
    contactEmail: 'support@example.com',
    phone: '+91 80 4000 1234',
    whatsapp: '+91 98450 00000',
    address: 'Bengaluru, Karnataka',
    social: [
      { platform: 'youtube', url: 'https://www.youtube.com/@learnsphere' },
      { platform: 'telegram', url: 'https://t.me/learnsphere' },
      { platform: 'instagram', url: 'https://www.instagram.com/learnsphere' },
    ],
    columns: [
      {
        title: 'Learn',
        links: [
          { label: 'Paid courses', to: '/courses' },
          { label: 'Free resources', to: '/free-resources' },
          { label: 'Exam calendar', to: '/exams' },
          { label: 'Prompt studio', to: '/prompts' },
          { label: 'Government exams', to: '/courses?category=cat_govt' },
          { label: 'Banking', to: '/courses?category=cat_banking' },
        ],
      },
      {
        title: 'Account',
        links: [
          { label: 'My Library', to: '/library', audience: 'members' },
          { label: 'Log in', to: '/login', audience: 'guests' },
          { label: 'Sign up', to: '/register', audience: 'guests' },
        ],
      },
      {
        title: 'Legal',
        links: [
          { label: 'Terms of use', to: '/legal/terms' },
          { label: 'Privacy policy', to: '/legal/privacy' },
          { label: 'Refund policy', to: '/legal/refunds' },
        ],
      },
    ],
  },
  seo: {
    title: 'LearnSphere — SSC, Banking & career courses',
    description:
      'Structured video courses for SSC, banking and state exams, plus career skills. Learn on any device, pay only for the time you need.',
    shareImage: null,
  },
  popup: {
    id: 'popup_welcome_2026',
    enabled: true,
    heading: 'Welcome! 20% off your first course',
    body: 'Create a free account and use this code on any plan.',
    couponCode: 'WELCOME20',
    cta: { label: 'Create free account', to: '/register' },
    image: null,
    delaySec: 8,
    audience: { who: 'guests', interests: [] },
  },
  homepage: MOCK_HOMEPAGE,
}

export const MOCK_LEGAL_PAGES: LegalPage[] = [
  {
    slug: 'terms',
    title: 'Terms of use',
    updatedAt: '2026-11-01T04:30:00.000Z',
    sections: [
      {
        heading: 'Your account',
        body: 'You are responsible for keeping your login details private. Accounts are personal and may not be shared.',
      },
      {
        heading: 'Access to content',
        body: 'A purchase gives you personal, online-only access to the content for the period shown at checkout. Content may not be downloaded, recorded or redistributed.',
      },
      {
        heading: 'Changes',
        body: 'We may update these terms. The date at the top shows when they last changed.',
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy policy',
    updatedAt: '2026-11-01T04:30:00.000Z',
    sections: [
      {
        heading: 'What we collect',
        body: 'Your name, email, purchase history and learning progress, so we can provide the service.',
      },
      {
        heading: 'Payments',
        body: 'Payments are processed by our payment partner. We never see or store your card details.',
      },
      {
        heading: 'Your rights',
        body: 'You can ask us to export or delete your data by contacting support.',
      },
    ],
  },
  {
    slug: 'refunds',
    title: 'Refund policy',
    updatedAt: '2026-11-01T04:30:00.000Z',
    sections: [
      {
        heading: 'Eligibility',
        body: 'You can request a refund within 7 days of purchase if you have watched less than 20% of the course.',
      },
      {
        heading: 'What happens after a refund',
        body: 'Access to the refunded content ends as soon as the refund is processed.',
      },
    ],
  },
]
