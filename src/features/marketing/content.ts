/**
 * Landing-page content. Kept as data so copy can change without touching
 * layout, and so tests can assert that every navigation anchor exists.
 */

export const SECTION_IDS = {
  howItWorks: "how-it-works",
  classroom: "classroom",
  features: "features",
  exams: "exams",
  progress: "progress",
  pricing: "pricing",
  faq: "faq",
} as const;

export const NAV_LINKS = [
  { label: "How it works", href: `/#${SECTION_IDS.howItWorks}` },
  { label: "Classroom", href: `/#${SECTION_IDS.classroom}` },
  { label: "DELF & DALF", href: `/#${SECTION_IDS.exams}` },
  { label: "Pricing", href: `/#${SECTION_IDS.pricing}` },
  { label: "FAQ", href: `/#${SECTION_IDS.faq}` },
] as const;

/** Auth routes (implemented on Day 4 of the roadmap). */
export const AUTH_ROUTES = {
  signUp: "/sign-up",
  signIn: "/sign-in",
} as const;

export interface PricingPlan {
  id: "free" | "pro" | "exam";
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  cta: string;
}

/**
 * Pricing hypothesis for launch (see docs/PRODUCT_REQUIREMENTS.md §4.11).
 * Billing is not live yet; the page says so explicitly.
 */
export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Découverte",
    price: "€0",
    cadence: "forever",
    description: "Meet your teacher and build a speaking habit.",
    features: [
      "3 AI conversations per week (up to 15 min)",
      "Friendly teacher mode, levels A1–B1",
      "Live transcript and session summary",
      "Basic progress dashboard",
    ],
    cta: "Start for free",
  },
  {
    id: "pro",
    name: "Pro",
    price: "€19",
    cadence: "per month",
    description: "Daily speaking practice with a teacher who remembers you.",
    features: [
      "Up to 10 hours of conversation per month",
      "All levels A1–C2, friendly and strict modes",
      "Detailed learning reports with evidence",
      "Personal weakness tracker and review",
      "Full Learning Center",
    ],
    highlighted: true,
    cta: "Start learning",
  },
  {
    id: "exam",
    name: "Exam Pass",
    price: "€39",
    cadence: "per month",
    description: "Everything in Pro, focused on your DELF or DALF date.",
    features: [
      "Everything in Pro",
      "Unlimited speaking-exam simulations, A1–C2",
      "Official-criteria practice reports",
      "Timed preparation and exam-day routine",
    ],
    cta: "Prepare my exam",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is this an official DELF or DALF exam?",
    answer:
      "No. DELF AI Examiner is a preparation tool. Simulations follow the published structure of each speaking test and score against the same kinds of criteria, but results are AI-generated estimates. Only exam centres accredited by France Éducation international can award a diploma.",
  },
  {
    question: "Do I need a camera?",
    answer:
      "No. Your voice is all you need. The camera is optional: if you turn it on, it only powers your own preview and, if you opt in, simple neutral observations such as whether your face stayed in frame. Video is analysed on your device and never uploaded.",
  },
  {
    question: "Is my voice recorded?",
    answer:
      "Raw audio is not stored. Your speech is streamed to our AI provider to generate the conversation and a text transcript. You decide in your settings whether transcripts are kept for your reports and history, and you can delete your data at any time.",
  },
  {
    question: "Which levels are supported?",
    answer:
      "All six CEFR levels, from A1 to C2. The teacher adapts its speed, vocabulary and grammar to your level, and the exam centre covers DELF A1, A2, B1, B2 and DALF C1 and C2.",
  },
  {
    question: "Can the teacher explain things in English?",
    answer:
      "Yes. Conversations happen in French, but you can ask for an explanation at any time and your teacher will explain in English before switching back to French. In exam mode, explanations wait until your report.",
  },
  {
    question: "How accurate is the feedback?",
    answer:
      "Every comment in your report quotes what you actually said. When the speech recognition was unsure about a word, we flag it as uncertain instead of counting it as a mistake. If there isn't enough evidence to judge a criterion, the report says so rather than guessing.",
  },
  {
    question: "Which browsers work?",
    answer:
      "Recent versions of Chrome, Edge, Safari and Firefox on desktop, and Safari or Chrome on iOS and Android. You'll need to allow microphone access when you enter the classroom.",
  },
];
