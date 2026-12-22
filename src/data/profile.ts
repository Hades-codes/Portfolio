export interface PhilosophyPillar {
  index: string;
  title: string;
  description: string;
}

export interface ExperienceEntry {
  id: string;
  organization: string;
  role: string;
  dates: string;
  type: 'verified-internship' | 'verified-independent';
  summary: string;
  responsibilities: string[];
  technologies: string[];
  outcomes: string;
}

export interface CapabilityItem {
  name: string;
  evidence: string;
}

export interface CapabilityGroup {
  id: string;
  category: string;
  code: string;
  note: string;
  items: CapabilityItem[];
  pendingNote?: string;
}

export interface CertificationEntry {
  id: string;
  title: string;
  issuer: string;
  credentialStatus: string;
  sourceNote: string;
}

export interface EducationInfo {
  institution: string;
  location: string;
  degree: string;
  dates: string;
  scoreLabel: string;
  scoreValue: string;
}

export interface ExtracurricularEntry {
  id: string;
  role: string;
  detail: string;
}

export const ABOUT_CONTENT = {
  kicker: 'Profile · Pune, India',
  heading: 'ABOUT.',
  lead:
    'I am Vineet Vivekanand Wathurkar, a B.Tech Information Technology student at VIT Pune building full-stack platforms, real-time AI systems, and applied machine learning applications.',
  paragraphs: [
    'My work bridges production full-stack engineering and applied AI—from a cross-platform internship build at MAA Meditation & Wellness (React Native, Express.js, Supabase PostgreSQL, and Razorpay) to real-time voice interruption recovery in InterruptAI, RAG document QA in InsureQ, and agricultural ML tools deployed for real-world screening.',
    'Rather than treating system architecture and presentation as separate phases, I focus on explicit state boundaries, clean APIs, and restrained visual craft. On the frontend, that shows up through procedural Three.js scenes, custom GLSL transitions, and smooth motion tuned to respect user preferences.',
    'Everything listed across this portfolio is grounded directly in my verified resume, public GitHub repositories, and live deployments—keeping private codebases and dataset caveats transparently labeled.',
  ],
  narrativeMeta: [
    { label: 'What I Build', value: 'Full-stack web/mobile software, real-time AI agents, RAG pipelines, and applied ML apps.' },
    { label: 'How I Approach Problems', value: 'Break systems into explicit stages, isolate state cleanly, and keep claims verifiable.' },
    { label: 'Location & Availability', value: 'Pune, India · Open to Software & AI Engineering internships/roles.' },
    { label: 'Academic Focus', value: 'B.Tech IT at Vishwakarma Institute of Technology, Pune (2023–2027 · CGPA 8.41).' },
  ],
  portraitCaption: 'Vineet Vivekanand Wathurkar — Editorial Monochrome Portrait',
} as const;

export const PHILOSOPHY_PILLARS: PhilosophyPillar[] = [
  {
    index: '01',
    title: 'Clear boundaries before complexity',
    description:
      'Whether handling barge-in generation IDs, Row Level Security in PostgreSQL, or insurance RAG retrieval, explicit boundaries prevent brittle edge cases.',
  },
  {
    index: '02',
    title: 'Craft that supports legibility',
    description:
      '3D environments, custom shaders, and motion should frame the work and guide attention—never hide engineering clarity behind heavy spectacle.',
  },
  {
    index: '03',
    title: 'Honest technical reporting',
    description:
      'Separate deployed, verified outcomes from private codebases and methodology caveats. Credibility depends on stating what is actually built and measured.',
  },
];

export const EXPERIENCE_ENTRIES: ExperienceEntry[] = [
  {
    id: 'maa-meditation-internship',
    organization: 'MAA Meditation & Wellness',
    role: 'Software Development Intern',
    dates: 'Oct 2025 – Dec 2025',
    type: 'verified-internship',
    summary:
      'Collaborated with a 4–5 member development team to build a cross-platform meditation and wellness application following a three-tier architecture.',
    responsibilities: [
      'Developed REST APIs for 4 core modules: user authentication, habit tracking, lesson progress tracking, and subscription-based premium content.',
      'Contributed to 1–5 application screens and modules, integrating frontend components cleanly with backend services.',
      'Designed PostgreSQL database schemas using Supabase, implementing Row Level Security (RLS), user streak tracking, and habit analytics.',
      'Integrated OTP, Google OAuth, and email/password authentication, and implemented and tested Razorpay payment gateway integration for subscription-based premium content.',
    ],
    technologies: ['React Native', 'React (Vite)', 'Node.js', 'Express.js', 'PostgreSQL', 'Supabase', 'Razorpay'],
    outcomes:
      'Delivered end-to-end authentication, database security policies, habit/lesson tracking APIs, and tested subscription checkout flows inside a multi-developer release.',
  },
  {
    id: 'vineet-nexus-platform',
    organization: 'VINEET // NEXUS (Independent Portfolio Engineering)',
    role: 'Developer & Designer',
    dates: 'Active · 2026',
    type: 'verified-independent',
    summary:
      'Designed and built an interactive engineering portfolio combining procedural 3D WebGL presentation with structured editorial case studies and accessibility guards.',
    responsibilities: [
      'Authored a procedural Three.js exhibition stage with custom GLSL shader-wipe transitions, RoomEnvironment reflections, adaptive quality tiers, and software-WebGL pacing.',
      'Built a centralized typed project model separating content, media, links, technologies, and case-study sections across 5 verified projects.',
      'Integrated reduced-motion safety, keyboard/touch navigation, code-split async chunks, and resilient WebGL/video fallbacks.',
    ],
    technologies: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'Three.js', 'GLSL', 'Framer Motion', 'Vite'],
    outcomes:
      'Verified clean production build, TypeScript checks, and HTTP 200 route checks with code-split initial JS reduced by 48.9% gzip.',
  },
];

export const CAPABILITY_GROUPS: CapabilityGroup[] = [
  {
    id: 'languages',
    category: 'Programming Languages',
    code: '01 · LANGUAGES',
    note: 'Core languages verified directly across resume coursework, internships, and GitHub repositories.',
    items: [
      { name: 'Python', evidence: 'InterruptAI (FastAPI), InsureQ (RAG), Leaf Disease Detection (Flask), Seed Size Predictor, Udemy cert' },
      { name: 'JavaScript & TypeScript', evidence: 'JobTrack MERN app, MAA React/React Native internship, VINEET // NEXUS portfolio' },
      { name: 'SQL', evidence: 'PostgreSQL schemas & RLS policies (Supabase) in MAA internship; MySQL coursework' },
      { name: 'C, Java, R & PHP', evidence: 'Verified programming languages listed on resume' },
      { name: 'GLSL', evidence: 'Custom vertex/fragment shader wipe & optical post-processing in Three.js' },
    ],
  },
  {
    id: 'ai-ml',
    category: 'AI, RAG & Machine Learning',
    code: '02 · AI / ML',
    note: 'Applied AI pipelines verified across resume entries and public GitHub repositories.',
    items: [
      { name: 'RAG, ChromaDB & BGE Embeddings', evidence: 'InsureQ — bge-base-en-v1.5 semantic search, metadata storage, and Llama 3 grounded QA' },
      { name: 'Real-Time Voice Agents & Cancellation', evidence: 'InterruptAI — FastAPI, LiveKit, Web Speech STT, Rime TTS, generation-ID stale protection' },
      { name: 'MobileNetV2 & Hugging Face Transformers', evidence: 'Leaf Disease Detection — 38 plant disease/healthy categories trained on PlantVillage' },
      { name: 'Random Forest & Scikit-learn', evidence: 'Seed Size Predictor — 97.5% reported classification accuracy with Pandas preprocessing' },
    ],
  },
  {
    id: 'frontend',
    category: 'Frontend & Cross-Platform',
    code: '03 · FRONTEND',
    note: 'Web, mobile, and creative frontend technologies used in production internships and public repos.',
    items: [
      { name: 'React & React Native', evidence: 'MAA Meditation & Wellness cross-platform app, JobTrack, InterruptAI, VINEET // NEXUS' },
      { name: 'Vite & Tailwind CSS v4', evidence: 'Modern dark UI systems, responsive grids, and Leaf Disease Detection frontend' },
      { name: 'Three.js / WebGL & Framer Motion', evidence: 'Procedural 3D stages, RoomEnvironment IBL, shader transitions, and accessible motion' },
      { name: 'Web Audio & HTML5 Canvas', evidence: 'Zero-network procedural sound synthesis and adaptive WebP system plates' },
    ],
  },
  {
    id: 'backend-data',
    category: 'Backend, Databases & Integrations',
    code: '04 · BACKEND & DATA',
    note: 'APIs, data modeling, authentication, and payment integrations backed by real project code.',
    items: [
      { name: 'Node.js & Express.js', evidence: 'REST APIs across MAA internship (4 core modules) and JobTrack MERN backend' },
      { name: 'FastAPI & Flask', evidence: 'InterruptAI async backend (asyncio cancellation) and ML web apps (Leaf & Seed predictors)' },
      { name: 'PostgreSQL, Supabase (RLS), MongoDB & MySQL', evidence: 'Supabase RLS schemas & analytics (MAA); MongoDB + Mongoose (JobTrack); MySQL' },
      { name: 'Auth, Payments & External APIs', evidence: 'OTP/Google OAuth + Razorpay (MAA); OpenWeatherMap API (Seed Predictor); Axios REST' },
    ],
  },
  {
    id: 'tools-soft',
    category: 'Tools, Platforms & Collaboration',
    code: '05 · TOOLING',
    note: 'Daily developer environment, testing tools, and team workflow skills from resume.',
    items: [
      { name: 'GitHub, VS Code & Postman / Thunder Client', evidence: 'Source control across public repos and REST API testing in JobTrack' },
      { name: 'Jupyter Notebook, RStudio & MS Excel', evidence: 'Data preprocessing, exploratory analysis, and modeling workflows' },
      { name: 'DevOps & Software Engineering', evidence: 'Supported by IBM DevOps & Software Engineering certification' },
      { name: 'Leadership & Team Collaboration', evidence: '4–5 member internship engineering team & Investment Forum Coordinator' },
    ],
  },
];

export const CERTIFICATIONS: CertificationEntry[] = [
  {
    id: 'udemy-python',
    title: 'Python Programming',
    issuer: 'Udemy',
    credentialStatus: 'Verified on resume',
    sourceNote: 'Credential ID / link optional.',
  },
  {
    id: 'ibm-devops',
    title: 'DevOps and Software Engineering',
    issuer: 'IBM',
    credentialStatus: 'Verified on resume',
    sourceNote: 'Credential ID / link optional.',
  },
];

export const EDUCATION_INFO: EducationInfo = {
  institution: 'Vishwakarma Institute of Technology',
  location: 'Pune, India',
  degree: 'Bachelor of Technology — Information Technology',
  dates: '2023 – 2027',
  scoreLabel: 'CGPA',
  scoreValue: '8.41',
};

export const EXTRACURRICULARS: ExtracurricularEntry[] = [
  {
    id: 'investment-forum',
    role: 'Investment Forum Coordinator',
    detail:
      'Organized workshops, seminars, and guest speaker sessions covering stock market analysis, personal finance, and cryptocurrency.',
  },
];
