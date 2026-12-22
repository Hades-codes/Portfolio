export type CompositionType =
  | 'signal-wave'
  | 'node-architecture'
  | 'pipeline-matrix'
  | 'spectral-optics'
  | 'morphometric-caliper';

export interface ProjectScreenshot {
  src: string;
  alt: string;
  caption: string;
}

export interface ProjectContent {
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  category: string;
  domainCode: string;
  year: string;
  developmentStatus: string;
  audience: string;
  technicalHighlight: string;
  compositionType: CompositionType;
  plateCaption: string;
  layoutVariant: 'wide-cinema' | 'split-architectural' | 'elevated-blueprint' | 'optical-frame' | 'precision-instrument';
}

export interface ProjectMedia {
  videoUrl: string | null;
  posterUrl: string | null;
  screenshots: ProjectScreenshot[];
  mediaStatus: 'conceptual-plate' | 'verified-media';
  mediaNote: string;
  accentHex: string;
  secondaryHex: string;
}

export interface ProjectLinks {
  repoUrl: string | null;
  repoStatus: 'verified' | 'pending-verification' | 'private';
  repoNote: string;
  liveUrl: string | null;
  liveNote: string;
}

export interface ProjectTech {
  stack: string[];
  primaryDiscipline: string;
  architectureFocus: string;
  implementationDetails: {
    component: string;
    role: string;
    verificationNote: string;
  }[];
}

export interface ProjectArchitectureNode {
  id: string;
  phase: string;
  label: string;
  layer: string;
  detail: string;
  verifiedStatus: 'conceptual' | 'documented';
}

export interface ProjectArchitectureEdge {
  from: string;
  to: string;
  label?: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
  note?: string;
  pendingAudit?: boolean;
}

export interface MlPipelineStage {
  stage: 'Training Data' | 'Preprocessing' | 'Feature Engineering' | 'Model' | 'Evaluation Method' | 'Verified Results';
  status: 'pending' | 'pending-audit' | 'conceptual';
  summary: string;
}

export interface ProjectChallenge {
  title: string;
  context: string;
  decision: string;
}

export interface ProjectCaseStudy {
  overview: string;
  intendedUsers: string;
  problemStatement: string;
  solutionStatement: string;
  engineeringApproach: string;
  architectureDisclaimer: string;
  architectureNodes: ProjectArchitectureNode[];
  architectureEdges: ProjectArchitectureEdge[];
  contributionNote: string;
  contributionItems: {
    area: string;
    status: string;
  }[];
  challenges: ProjectChallenge[];
  keyMetrics: ProjectMetric[];
  resultsDisclaimer: string;
  mlPipeline?: MlPipelineStage[];
  limitations: string[];
  futureImprovements: string[];
  nextStepNote: string;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  sequence: string;
  content: ProjectContent;
  media: ProjectMedia;
  links: ProjectLinks;
  tech: ProjectTech;
  caseStudy: ProjectCaseStudy;
}

export const DEVELOPER_PROFILE = {
  brand: 'VINEET // NEXUS',
  name: 'Vineet Vivekanand Wathurkar',
  role: 'Full-Stack & AI Systems Engineer',
  location: 'Pune, India',
  phone: '+917410158301',
  githubUrl: 'https://github.com/Hades-codes',
  linkedinUrl: 'https://www.linkedin.com/in/vineet-wathurkar-8b0534281/',
  leetcodeUrl: 'https://leetcode.com/u/k_o_w/',
  resumeUrl: '/assets/aistudio/Vineet_Wathurkar_Resume__1___2__fd260115.pdf',
  heroHeadline: 'Engineering ideas into digital experiences.',
  worksKicker: 'Exhibition · Verified Projects',
  worksHeading: 'SELECTED WORKS.',
  worksIntro:
    'Real-time voice AI agents, RAG document QA, full-stack MERN workflow software, and applied agricultural ML systems—linked directly to live demos and source repositories.',
  siteNote:
    'Verified against GitHub (Hades-codes) and resume documentation. Plates shown below are procedural architectural visualizations representing each system.',
} as const;

export const PROJECTS: ProjectRecord[] = [
  {
    id: 'interrupt-ai',
    slug: 'interrupt-ai',
    sequence: '01',
    content: {
      title: 'InterruptAI',
      shortTitle: 'InterruptAI',
      tagline: 'Real-time voice AI agent with barge-in interruption and task cancellation.',
      summary:
        'A real-time voice AI agent that understands mid-sentence interruptions, cancels stale backend coroutines with asyncio, guards against outdated tool results via generation IDs, preserves multi-turn context, and responds through Rime neural TTS.',
      category: 'AI Systems',
      domainCode: 'SIGNAL / DIALOGUE',
      year: '2026',
      developmentStatus: 'Live Demo & Public Repository (MIT)',
      audience: 'Interactive voice interfaces, real-time AI assistants, and low-latency agent tooling',
      technicalHighlight: 'Generation-ID stale-result protection paired with mid-flight asyncio.CancelledError tool cancellation.',
      compositionType: 'signal-wave',
      plateCaption: 'Conceptual system plate — signal turn-taking lanes & interruption gate',
      layoutVariant: 'wide-cinema',
    },
    media: {
      videoUrl: null,
      posterUrl: null,
      screenshots: [],
      mediaStatus: 'conceptual-plate',
      mediaNote: 'Procedural architectural visualization active. Optional recorded voice demo clip can be linked later.',
      accentHex: '#E11D48',
      secondaryHex: '#60A5FA',
    },
    links: {
      repoUrl: 'https://github.com/Hades-codes/Interruption-Recovery-from-scratch',
      repoStatus: 'verified',
      repoNote: 'Public GitHub repository (MIT License · Python / FastAPI / React + Vite).',
      liveUrl: 'https://frontend-green-nine-28y0g3p1v6.vercel.app',
      liveNote: 'Live Vercel deployment verified (HTTP 200).',
    },
    tech: {
      stack: ['Python', 'FastAPI', 'React + Vite', 'Rime TTS', 'LiveKit', 'Web Speech API'],
      primaryDiscipline: 'Real-Time AI Engineering',
      architectureFocus: 'Generation-ID task cancellation & barge-in recovery',
      implementationDetails: [
        {
          component: 'Instant Audio Silence & STT',
          role: 'Captures user speech via Web Speech API and halts active speaker playback immediately when barge-in is detected.',
          verificationNote: 'Documented in public GitHub README (Interruption-Recovery-from-scratch).',
        },
        {
          component: 'TaskManager (Generation IDs)',
          role: 'Advances self.generation on every new prompt or interruption and intercepts asyncio.CancelledError to abort running tool calls mid-flight.',
          verificationNote: 'Discards late results carrying outdated generation IDs silently so stale answers never overwrite new turns.',
        },
        {
          component: 'Rime Neural TTS Pipeline',
          role: 'Synthesizes expressive low-latency speech via POST /api/tts returning audio/mpeg blobs played through HTMLAudioElement.',
          verificationNote: 'Documented with LiveKit WebRTC agent support and multi-turn conversation memory.',
        },
      ],
    },
    caseStudy: {
      overview:
        'InterruptAI is an open-source (MIT) real-time voice AI agent engineered from scratch to solve turn-based rigidity. When a user interrupts mid-response, conventional bots either ignore speech or merely mute audio while letting stale backend tasks finish—InterruptAI cancels outdated work end-to-end.',
      intendedUsers:
        'Developers and users exploring natural, interruptible voice agents that trigger external tools (calculator, live weather via wttr.in, and web search).',
      problemStatement:
        'Traditional voice assistants are strictly turn-based. If a user redirects a 10–20 second response ("Wait, cancel that! Find Pune instead"), muting local audio leaves slow API calls running in the background and leaks stale answers into the next turn.',
      solutionStatement:
        'Pair instant client-side audio silence with backend asynchronous coroutine cancellation and monotonic generation IDs so every interruption aborts obsolete tool execution and preserves clean multi-turn memory.',
      engineeringApproach:
        'Model voice interaction as a continuous loop connecting Web Speech STT, LLM reasoning, cancellable async tool execution (Calculator, Weather, Web Search), generation-guarded state reconciliation, and Rime neural TTS output.',
      architectureDisclaimer:
        'Architecture stages reflect the system diagram documented directly in github.com/Hades-codes/Interruption-Recovery-from-scratch.',
      architectureNodes: [
        {
          id: 'input',
          phase: '01',
          label: 'Web Speech API (STT)',
          layer: 'Client Input',
          detail: 'Streams user microphone transcription and detects barge-in activity to halt playback instantly.',
          verifiedStatus: 'documented',
        },
        {
          id: 'gate',
          phase: '02',
          label: 'AIAgent & Tool Dispatch',
          layer: 'FastAPI Backend',
          detail: 'Coordinates LLM reasoning with async tool calls (Calculator, live wttr.in Weather, Web Search).',
          verifiedStatus: 'documented',
        },
        {
          id: 'context',
          phase: '03',
          label: 'TaskManager (Gen IDs)',
          layer: 'Cancellation',
          detail: 'Increments generation ID, catches asyncio.CancelledError, and discards stale tool completions.',
          verifiedStatus: 'documented',
        },
        {
          id: 'response',
          phase: '04',
          label: 'Rime TTS Playback',
          layer: 'Audio Output',
          detail: 'Synthesizes mistv2/astra neural speech over POST /api/tts → audio/mpeg blob into HTMLAudioElement.',
          verifiedStatus: 'documented',
        },
      ],
      architectureEdges: [
        { from: 'input', to: 'gate', label: 'transcript / barge-in' },
        { from: 'gate', to: 'context', label: 'gen-tagged task' },
        { from: 'context', to: 'response', label: 'fresh reply audio' },
      ],
      contributionNote:
        'Published under personal GitHub profile github.com/Hades-codes/Interruption-Recovery-from-scratch (MIT license).',
      contributionItems: [
        { area: 'Backend Cancellation & Generation IDs', status: 'Documented in public repo (Python / FastAPI)' },
        { area: 'Frontend Voice Client & TTS', status: 'Deployed live on Vercel (React + Vite)' },
      ],
      challenges: [
        {
          title: 'Preventing stale tool results after barge-in',
          context: 'Slow external tool lookups started on an older prompt can resolve after the user has already asked a new question.',
          decision: 'Tag every in-flight task with self.generation and silently discard any task finishing with an outdated ID.',
        },
        {
          title: 'Cancelling backend coroutines cleanly',
          context: 'Simply muting speaker audio wastes backend work and corrupts conversational memory.',
          decision: 'Intercept asyncio.CancelledError inside TaskManager so obsolete tool calls abort cleanly while confirmed turn context stays intact.',
        },
      ],
      keyMetrics: [
        {
          label: 'Audio Cut Latency',
          value: '< 1 ms*',
          note: 'Local playback silence target documented in repository README',
        },
        {
          label: 'Live Deployment',
          value: 'Online',
          note: 'Verified HTTP 200 on Vercel frontend URL',
        },
        {
          label: 'License',
          value: 'MIT',
          note: 'Public source available on GitHub',
        },
      ],
      resultsDisclaimer:
        'Metrics reflect the repository README and live deployment check; full end-to-end voice benchmark traces are not embedded here.',
      limitations: [
        'Web Speech API browser support varies across browsers (works best in Chromium-based browsers).',
        'Rime TTS requires an active API endpoint key on the hosted backend.',
      ],
      futureImprovements: [
        'Embed a short recorded walkthrough clip demonstrating live mid-sentence interruption recovery.',
        'Publish automated timing benchmarks measuring end-to-end barge-in-to-first-token latency.',
      ],
      nextStepNote: 'Try the live deployment or inspect the FastAPI cancellation engine on GitHub.',
    },
  },
  {
    id: 'insureq',
    slug: 'insureq',
    sequence: '02',
    content: {
      title: 'InsureQ',
      shortTitle: 'InsureQ',
      tagline: 'RAG-powered insurance document QA grounded with BGE, ChromaDB, and Llama 3.',
      summary:
        'A Retrieval-Augmented Generation (RAG) system engineered for insurance policy question answering—combining BGE (bge-base-en-v1.5) embeddings, ChromaDB semantic search and metadata storage, and Llama 3 to return grounded, context-aware answers that minimize hallucinations.',
      category: 'AI / RAG Systems',
      domainCode: 'RAG / RETRIEVAL',
      year: '2025–2026',
      developmentStatus: 'Verified on Resume · Private / No Public Repo',
      audience: 'Policyholders and reviewers querying dense insurance policy documents',
      technicalHighlight: 'Local semantic retrieval pipeline pairing bge-base-en-v1.5 embeddings and ChromaDB with Llama 3 grounded generation.',
      compositionType: 'node-architecture',
      plateCaption: 'Conceptual system plate — RAG ingestion, ChromaDB retrieval & Llama 3 QA topology',
      layoutVariant: 'split-architectural',
    },
    media: {
      videoUrl: null,
      posterUrl: null,
      screenshots: [],
      mediaStatus: 'conceptual-plate',
      mediaNote: 'Private codebase — procedural RAG topology shown in place of private UI captures.',
      accentHex: '#D4E4F7',
      secondaryHex: '#E11D48',
    },
    links: {
      repoUrl: null,
      repoStatus: 'private',
      repoNote: 'Not currently published as a public repository on GitHub (Hades-codes).',
      liveUrl: null,
      liveNote: 'No public deployment URL published yet.',
    },
    tech: {
      stack: ['Python', 'RAG', 'BGE (bge-base-en-v1.5)', 'ChromaDB', 'Llama 3', 'LLM'],
      primaryDiscipline: 'Applied AI & Retrieval Engineering',
      architectureFocus: 'Semantic search, metadata filtering & grounded synthesis',
      implementationDetails: [
        {
          component: 'BGE Embedding Pipeline',
          role: 'Encodes insurance policy document chunks and user questions into dense vectors using BGE (bge-base-en-v1.5).',
          verificationNote: 'Verified directly from resume project summary.',
        },
        {
          component: 'ChromaDB Vector & Metadata Store',
          role: 'Performs semantic similarity search with metadata storage to retrieve the most relevant policy passages per query.',
          verificationNote: 'Verified directly from resume project summary.',
        },
        {
          component: 'Llama 3 Grounded Generation',
          role: 'Synthesizes context-aware answers anchored strictly in retrieved policy chunks to reduce hallucinated coverage details.',
          verificationNote: 'Verified directly from resume project summary.',
        },
      ],
    },
    caseStudy: {
      overview:
        'InsureQ (Insurance Document QA System) is a Python Retrieval-Augmented Generation pipeline built to answer questions over complex insurance policy documents with higher factual grounding than standalone LLMs.',
      intendedUsers:
        'Policyholders, intake analysts, and students needing fast, accurate explanations grounded directly in insurance contract text.',
      problemStatement:
        'Insurance policies are dense and jargon-heavy. Asking a general-purpose LLM directly risks hallucinating exclusions, deductibles, or coverage terms that do not appear in the actual policy.',
      solutionStatement:
        'Index policy text semantically with BGE (bge-base-en-v1.5) embeddings inside ChromaDB and supply only retrieved, relevant document context to Llama 3 during answer generation.',
      engineeringApproach:
        'Separate offline document indexing and embedding storage from online semantic retrieval and grounded LLM synthesis so every answer traces back to retrieved policy context.',
      architectureDisclaimer:
        'Pipeline components reflect verified technologies listed on the resume (Python, BGE bge-base-en-v1.5, ChromaDB, Llama 3). Codebase remains private.',
      architectureNodes: [
        {
          id: 'intake',
          phase: '01',
          label: 'Policy Document Ingestion',
          layer: 'Chunking',
          detail: 'Splits insurance policy documents into searchable passages with document metadata.',
          verifiedStatus: 'documented',
        },
        {
          id: 'validate',
          phase: '02',
          label: 'BGE Embeddings',
          layer: 'bge-base-en-v1.5',
          detail: 'Generates dense semantic vectors for policy chunks and incoming user questions.',
          verifiedStatus: 'documented',
        },
        {
          id: 'queue',
          phase: '03',
          label: 'ChromaDB Retrieval',
          layer: 'Vector Store',
          detail: 'Executes semantic search with metadata storage to pull relevant policy clauses.',
          verifiedStatus: 'documented',
        },
        {
          id: 'audit',
          phase: '04',
          label: 'Llama 3 QA Output',
          layer: 'Grounded LLM',
          detail: 'Produces context-aware answers anchored in retrieved excerpts to minimize hallucinations.',
          verifiedStatus: 'documented',
        },
      ],
      architectureEdges: [
        { from: 'intake', to: 'validate', label: 'policy chunks' },
        { from: 'validate', to: 'queue', label: 'dense vectors' },
        { from: 'queue', to: 'audit', label: 'retrieved context' },
      ],
      contributionNote:
        'Developer role verified on resume PDF (Vineet Wathurkar).',
      contributionItems: [
        { area: 'RAG Pipeline & Embeddings', status: 'Built with Python, BGE (bge-base-en-v1.5), ChromaDB' },
        { area: 'LLM Integration', status: 'Context-aware generation with Llama 3' },
      ],
      challenges: [
        {
          title: 'Minimizing policy hallucinations',
          context: 'Fabricated insurance terms or missed clauses severely hurt trust in document QA systems.',
          decision: 'Ground every Llama 3 prompt strictly in top semantic passages retrieved from ChromaDB.',
        },
        {
          title: 'Documenting a private repository accurately',
          context: 'InsureQ is not publicly hosted on GitHub yet.',
          decision: 'Document the exact verified resume stack (BGE, ChromaDB, Llama 3) without inventing unverified benchmarks or fake repo links.',
        },
      ],
      keyMetrics: [
        {
          label: 'Embedding Model',
          value: 'bge-base-en-v1.5',
          note: 'Verified from resume PDF',
        },
        {
          label: 'Vector Database',
          value: 'ChromaDB',
          note: 'Semantic search + metadata storage',
        },
        {
          label: 'Generator Model',
          value: 'Llama 3',
          note: 'Context-grounded QA synthesis',
        },
      ],
      resultsDisclaimer:
        'Quantitative retrieval metrics (e.g., Recall@K, faithfulness score) are not reported until formal evaluation logs are published.',
      limitations: [
        'Repository is not currently public; live deployment URL is unavailable.',
        'UI screenshots and formal RAG evaluation benchmarks are not yet published.',
      ],
      futureImprovements: [
        'Add sanitized UI screenshots and sample policy Q&A excerpts.',
        'Publish automated retrieval faithfulness and Recall@K evaluations.',
        'Link public repository if/when open-sourced.',
      ],
      nextStepNote: 'Reach out by email if you would like to discuss the InsureQ RAG architecture.',
    },
  },
  {
    id: 'jobtrack',
    slug: 'jobtrack',
    sequence: '03',
    content: {
      title: 'JobTrack',
      shortTitle: 'JobTrack',
      tagline: 'Full-stack MERN job application tracker with Kanban board and smart insights.',
      summary:
        'A MERN stack application that centralizes job applications, tracks statuses across hiring stages with a Kanban board, surfaces follow-up reminders and activity timelines, and computes conversion-rate analytics.',
      category: 'Full-Stack',
      domainCode: 'PIPELINE / MERN',
      year: '2026',
      developmentStatus: 'Live Demo & Public Repository',
      audience: 'Job seekers managing concurrent applications, interviews, and follow-ups',
      technicalHighlight: 'MERN architecture powering Kanban pipeline tracking, search/filter/pagination, and conversion insights.',
      compositionType: 'pipeline-matrix',
      plateCaption: 'Conceptual system plate — multi-stage application pipeline matrix',
      layoutVariant: 'elevated-blueprint',
    },
    media: {
      videoUrl: null,
      posterUrl: null,
      screenshots: [],
      mediaStatus: 'conceptual-plate',
      mediaNote: 'Live app screenshots are available in the GitHub README; procedural matrix plate displayed on stage.',
      accentHex: '#93C5FD',
      secondaryHex: '#E11D48',
    },
    links: {
      repoUrl: 'https://github.com/Hades-codes/Job-Application-Tracker.',
      repoStatus: 'verified',
      repoNote: 'Exact GitHub repository URL verified (trailing period is part of the real repo name).',
      liveUrl: 'https://job-application-tracker-rosy-alpha.vercel.app',
      liveNote: 'Live Vercel deployment verified (HTTP 200).',
    },
    tech: {
      stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'Axios'],
      primaryDiscipline: 'Full-Stack Web Engineering',
      architectureFocus: 'MERN REST APIs, Kanban pipeline & analytics dashboard',
      implementationDetails: [
        {
          component: 'React Dashboard & Kanban Board',
          role: 'Provides application CRUD, search, filter, sort, pagination, Kanban stage tracking, and follow-up reminders.',
          verificationNote: 'Verified from public GitHub README (Job-Application-Tracker.).',
        },
        {
          component: 'Node.js / Express REST API',
          role: 'Handles application lifecycle logic, activity timeline records, and Axios-connected frontend requests.',
          verificationNote: 'Tested with Postman / Thunder Client as documented in README.',
        },
        {
          component: 'MongoDB & Mongoose Insights',
          role: 'Persists job records and powers conversion-rate, response-time, weekly trend, job-source, and monthly analytics.',
          verificationNote: 'Verified schema layer documented in public repo.',
        },
      ],
    },
    caseStudy: {
      overview:
        'JobTrack is a live MERN stack application built to help job seekers stop losing track of application statuses, interview dates, company details, and follow-ups across spreadsheets.',
      intendedUsers:
        'Students and engineers running multi-company job searches who want both fast status management and actionable conversion analytics.',
      problemStatement:
        'Managing dozens of concurrent applications in static spreadsheets leads to missed follow-ups and makes it hard to evaluate which job sources or stages are converting.',
      solutionStatement:
        'Combine a searchable CRUD tracker and Kanban board with Smart Application Insights showing application-to-interview and interview-to-offer conversion rates, response times, and monthly performance comparisons.',
      engineeringApproach:
        'Follow classic MERN separation: React UI communicates over Axios/REST with an Express.js backend backed by MongoDB and Mongoose schemas.',
      architectureDisclaimer:
        'Architecture mirrors the MERN layout documented in github.com/Hades-codes/Job-Application-Tracker.',
      architectureNodes: [
        {
          id: 'entry',
          phase: '01',
          label: 'React Client UI',
          layer: 'Frontend',
          detail: 'Dashboard, CRUD forms, Kanban board, search/filter/sort/paginate controls, and insights charts.',
          verifiedStatus: 'documented',
        },
        {
          id: 'pipeline',
          phase: '02',
          label: 'Axios REST Layer',
          layer: 'Transport',
          detail: 'Connects client workflows to Express API endpoints for status updates and reminders.',
          verifiedStatus: 'documented',
        },
        {
          id: 'storage',
          phase: '03',
          label: 'Node.js & Express.js',
          layer: 'Backend API',
          detail: 'Processes application state transitions, activity timeline logs, and analytics aggregation.',
          verifiedStatus: 'documented',
        },
        {
          id: 'review',
          phase: '04',
          label: 'MongoDB & Mongoose',
          layer: 'Persistence',
          detail: 'Stores job records, statuses (Applied, Interview, Selected, Rejected, Offer), and timestamps.',
          verifiedStatus: 'documented',
        },
      ],
      architectureEdges: [
        { from: 'entry', to: 'pipeline', label: 'user actions' },
        { from: 'pipeline', to: 'storage', label: 'REST requests' },
        { from: 'storage', to: 'review', label: 'Mongoose ODM' },
      ],
      contributionNote:
        'Published under personal GitHub profile github.com/Hades-codes/Job-Application-Tracker. with live Vercel deployment.',
      contributionItems: [
        { area: 'Full-Stack MERN Implementation', status: 'Verified public repo & live demo' },
        { area: 'API Testing', status: 'Verified with Postman / Thunder Client' },
      ],
      challenges: [
        {
          title: 'Keeping pipeline updates fast and readable',
          context: 'Large application lists become unwieldy without fast visual grouping and filtering.',
          decision: 'Pair a 5-status Kanban board (Applied, Interview, Selected, Rejected, Offer Received) with search, sort, filter, and pagination controls.',
        },
        {
          title: 'Turning raw logs into job-search insights',
          context: 'Simple CRUD lists do not reveal which outreach channels actually earn interviews.',
          decision: 'Compute conversion rates, average response times, weekly trends, and job-source comparisons directly from tracked records.',
        },
      ],
      keyMetrics: [
        {
          label: 'Tracked Statuses',
          value: '5 Stages',
          note: 'Applied, Interview, Selected, Rejected, Offer Received',
        },
        {
          label: 'Live Deployment',
          value: 'Online',
          note: 'Verified HTTP 200 on Vercel',
        },
        {
          label: 'Repository',
          value: 'Public',
          note: 'Trailing period verified in GitHub URL',
        },
      ],
      resultsDisclaimer:
        'No external user counts or placement percentages are claimed.',
      limitations: [
        'Requires MongoDB Atlas or local MongoDB URI for self-hosted backend deployments.',
      ],
      futureImprovements: [
        'Add email/calendar reminder automation for upcoming interview dates.',
        'Include unit/integration tests for analytics calculations.',
      ],
      nextStepNote: 'Explore the live JobTrack app or browse the MERN source code on GitHub.',
    },
  },
  {
    id: 'leaf-disease-detection',
    slug: 'leaf-disease-detection',
    sequence: '04',
    content: {
      title: 'Leaf Disease Detection',
      shortTitle: 'Leaf Detection',
      tagline: 'Flask & MobileNetV2 web app detecting 38 plant disease categories from leaf photos.',
      summary:
        'An AI-powered Flask web application using a pretrained MobileNetV2 model via Hugging Face Transformers (trained on PlantVillage) to classify 38 plant disease and healthy-leaf categories with drag-and-drop upload and confidence score readout.',
      category: 'Computer Vision',
      domainCode: 'OPTICS / CLASSIFIER',
      year: '2025',
      developmentStatus: 'Public GitHub Repository',
      audience: 'Farmers, agricultural screening workflows, and plant enthusiasts',
      technicalHighlight: 'MobileNetV2 (PlantVillage · 38 classes) served through Flask, Pillow validation, and Hugging Face Transformers.',
      compositionType: 'spectral-optics',
      plateCaption: 'Conceptual system plate — foliar venation & spectral feature grid',
      layoutVariant: 'optical-frame',
    },
    media: {
      videoUrl: null,
      posterUrl: null,
      screenshots: [],
      mediaStatus: 'conceptual-plate',
      mediaNote: 'Procedural optics diagram active. Demo video reference exists in the GitHub README.',
      accentHex: '#6EE7B7',
      secondaryHex: '#D4E4F7',
    },
    links: {
      repoUrl: 'https://github.com/Hades-codes/Leaf-Disease-detection-precise-prediction',
      repoStatus: 'verified',
      repoNote: 'Public GitHub repository verified (Flask · MobileNetV2 · Hugging Face).',
      liveUrl: null,
      liveNote: 'Runs locally via Flask (`python app.py`) — downloads Hugging Face weights on first run.',
    },
    tech: {
      stack: ['Python', 'Flask', 'MobileNetV2', 'Hugging Face', 'Pillow', 'Tailwind CSS'],
      primaryDiscipline: 'Applied Computer Vision',
      architectureFocus: 'Pretrained image classification & drag-and-drop inference UI',
      implementationDetails: [
        {
          component: 'Image Upload & Validation',
          role: 'Supports drag-and-drop PNG/JPG/JPEG uploads up to 16MB with Pillow preprocessing prior to inference.',
          verificationNote: 'Verified from public repo README and resume PDF.',
        },
        {
          component: 'MobileNetV2 Inference Pipeline',
          role: 'Uses linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification via Hugging Face Transformers trained on PlantVillage.',
          verificationNote: 'Covers 38 plant disease and healthy-leaf classes across tomato, potato, corn, and more.',
        },
        {
          component: 'Confidence Score Readout',
          role: 'Returns predicted disease category, confidence score, and preview of the uploaded leaf inside a responsive Tailwind CSS UI.',
          verificationNote: 'Verified from public GitHub README.',
        },
      ],
    },
    caseStudy: {
      overview:
        'Leaf Disease Detection is a Flask-based computer-vision web app combining a lightweight pretrained MobileNetV2 model from Hugging Face with a clean drag-and-drop interface so growers and students can screen leaf images quickly.',
      intendedUsers:
        'Farmers, agricultural researchers, and plant enthusiasts needing fast, accessible leaf-disease screening.',
      problemStatement:
        'Manual inspection of crop foliage for early spotting and disease patterns is slow, inconsistent, and often inaccessible in the field.',
      solutionStatement:
        'Wrap a MobileNetV2 model trained on the PlantVillage dataset behind a Flask upload API with Pillow validation and instant predicted-class + confidence feedback.',
      engineeringApproach:
        'Prioritize fast local inference and simple deployment by integrating the Hugging Face Transformers pipeline with MobileNetV2 (1.0 224) rather than heavy multi-stage detectors.',
      architectureDisclaimer:
        'Pipeline reflects verified implementation documented in github.com/Hades-codes/Leaf-Disease-detection-precise-prediction.',
      architectureNodes: [
        {
          id: 'capture',
          phase: '01',
          label: 'Drag & Drop Upload',
          layer: 'Tailwind UI',
          detail: 'Accepts PNG, JPG, and JPEG leaf images up to 16MB with live upload preview.',
          verifiedStatus: 'documented',
        },
        {
          id: 'prep',
          phase: '02',
          label: 'Pillow Preprocessing',
          layer: 'Flask Backend',
          detail: 'Validates uploaded file format and prepares image tensors for 224×224 MobileNetV2 input.',
          verifiedStatus: 'documented',
        },
        {
          id: 'features',
          phase: '03',
          label: 'MobileNetV2 (HF)',
          layer: 'Classifier',
          detail: 'Runs linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification across 38 classes.',
          verifiedStatus: 'documented',
        },
        {
          id: 'readout',
          phase: '04',
          label: 'Disease & Confidence',
          layer: 'Output',
          detail: 'Displays predicted disease/healthy label, confidence score, and uploaded image preview.',
          verifiedStatus: 'documented',
        },
      ],
      architectureEdges: [
        { from: 'capture', to: 'prep', label: 'image ≤ 16MB' },
        { from: 'prep', to: 'features', label: '224px input' },
        { from: 'features', to: 'readout', label: 'class + confidence' },
      ],
      mlPipeline: [
        {
          stage: 'Training Data',
          status: 'conceptual',
          summary: 'Pretrained model was trained on the PlantVillage dataset covering 38 disease and healthy leaf categories.',
        },
        {
          stage: 'Preprocessing',
          status: 'conceptual',
          summary: 'Pillow image validation and resizing for MobileNetV2 224×224 inference (PNG/JPG/JPEG up to 16MB).',
        },
        {
          stage: 'Feature Engineering',
          status: 'conceptual',
          summary: 'Learned depthwise-separable convolutional features via MobileNetV2 backbone.',
        },
        {
          stage: 'Model',
          status: 'conceptual',
          summary: 'Hugging Face model: linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification.',
        },
        {
          stage: 'Evaluation Method',
          status: 'pending',
          summary: 'Independent field-photo evaluation split not yet published in this repository.',
        },
        {
          stage: 'Verified Results',
          status: 'pending',
          summary: 'UI surfaces per-prediction confidence scores; aggregate test accuracy table not claimed here.',
        },
      ],
      contributionNote:
        'Published under personal GitHub profile github.com/Hades-codes/Leaf-Disease-detection-precise-prediction.',
      contributionItems: [
        { area: 'Flask Backend & HF Integration', status: 'Verified in public repo' },
        { area: 'Tailwind Drag-and-Drop UI', status: 'Verified in public repo' },
      ],
      challenges: [
        {
          title: 'Balancing inference speed and accuracy',
          context: 'Large image classifiers slow down local Flask servers without GPU acceleration.',
          decision: 'Selected pretrained MobileNetV2 (1.0 224) trained on PlantVillage for fast real-time classification.',
        },
        {
          title: 'Safe file handling on upload',
          context: 'Unvalidated uploads can break preprocessing or exhaust memory.',
          decision: 'Restrict formats (PNG/JPG/JPEG) and enforce a 16MB maximum size with Pillow validation.',
        },
      ],
      keyMetrics: [
        {
          label: 'Supported Classes',
          value: '38 Categories',
          note: 'Disease & healthy leaf classes (PlantVillage)',
        },
        {
          label: 'Max Upload Size',
          value: '16 MB',
          note: 'PNG, JPG, JPEG supported',
        },
        {
          label: 'Model Backbone',
          value: 'MobileNetV2',
          note: 'Via Hugging Face Transformers',
        },
      ],
      resultsDisclaimer:
        'Aggregate F1/accuracy scores are omitted because no independent field-dataset evaluation log is bundled.',
      limitations: [
        'First startup requires internet access to download pretrained Hugging Face weights.',
        'Model performance on cluttered field backgrounds may differ from clean PlantVillage lab imagery.',
      ],
      futureImprovements: [
        'Host a live inference demo (e.g., ONNX Runtime Web or cloud container).',
        'Benchmark predictions on real-world outdoor lighting photos.',
      ],
      nextStepNote: 'Inspect the Flask app and MobileNetV2 pipeline on GitHub.',
    },
  },
  {
    id: 'seed-size-predictor',
    slug: 'seed-size-predictor',
    sequence: '05',
    content: {
      title: 'Seed Size Predictor',
      shortTitle: 'Seed Predictor',
      tagline: 'ML web app predicting optimal seed size, sowing depth & spacing for Maharashtra crops.',
      summary:
        'A Flask and Scikit-learn machine learning application powered by Random Forest that predicts optimal seed parameters (size, sowing depth, and spacing) using regional soil data, geolocation, and live OpenWeatherMap weather across 5 Maharashtra regions.',
      category: 'Machine Learning',
      domainCode: 'AGRI / ML',
      year: '2025',
      developmentStatus: 'Public GitHub Repository · 97.5%* Audit Note',
      audience: 'Farmers and agricultural planners across Maharashtra, India',
      technicalHighlight: 'Random Forest recommendations combined with live OpenWeatherMap weather and 5-region soil profiling.',
      compositionType: 'morphometric-caliper',
      plateCaption: 'Conceptual system plate — morphometric contour & caliper distribution',
      layoutVariant: 'precision-instrument',
    },
    media: {
      videoUrl: null,
      posterUrl: null,
      screenshots: [],
      mediaStatus: 'conceptual-plate',
      mediaNote: 'Procedural instrument plate active. Source code available on GitHub.',
      accentHex: '#FBBF24',
      secondaryHex: '#E11D48',
    },
    links: {
      repoUrl: 'https://github.com/Hades-codes/seed-size-prediction-seedSize-sowingDepth-sowingSpacing',
      repoStatus: 'verified',
      repoNote: 'Public GitHub repository verified (Python · Flask · Scikit-learn · Random Forest).',
      liveUrl: null,
      liveNote: 'Runs locally via Flask (`python app.py`) with OpenWeatherMap API key.',
    },
    tech: {
      stack: ['Python', 'Random Forest', 'Scikit-learn', 'Flask', 'Pandas', 'OpenWeatherMap API'],
      primaryDiscipline: 'Applied Machine Learning',
      architectureFocus: 'Geolocation + weather-aware agricultural prediction',
      implementationDetails: [
        {
          component: 'Random Forest Predictor',
          role: 'Generates data-driven recommendations for seed size, optimal sowing depth, and seed spacing from environmental inputs.',
          verificationNote: '97.5%* classification accuracy reported on resume PDF; dataset split details not bundled in README.',
        },
        {
          component: 'Geolocation & Weather Integration',
          role: 'Uses browser geolocation + OpenWeatherMap API to auto-populate temperature, precipitation-based moisture, and crop context.',
          verificationNote: 'Documented in public GitHub README.',
        },
        {
          component: 'Regional Soil Knowledge Base',
          role: 'Covers 5 Maharashtra regions (Vidarbha, Marathwada, Western Maharashtra, Konkan, North Maharashtra) and 5 soil types.',
          verificationNote: 'Black (Regur), Red, Laterite, Medium Black, and Alluvial soil visualizations documented.',
        },
      ],
    },
    caseStudy: {
      overview:
        'Agricultural Seed Predictor is a Flask + Scikit-learn web app tailored to five agricultural regions of Maharashtra, India, combining Random Forest predictions with geolocation, live weather data, and soil type visuals.',
      intendedUsers:
        'Growers and agricultural planners seeking regional seed size, sowing depth, and spacing recommendations.',
      problemStatement:
        'Suboptimal sowing depth and spacing reduce crop efficiency across varied soil and weather conditions found across Maharashtra’s distinct agricultural zones.',
      solutionStatement:
        'Combine Random Forest prediction with auto-detected location, live OpenWeatherMap weather, and manual soil moisture/pH sliders to recommend tailored sowing parameters.',
      engineeringApproach:
        'Pair a Scikit-learn Random Forest model and Pandas preprocessing pipeline with an approachable Flask web UI covering both auto-detection and manual override sliders.',
      architectureDisclaimer:
        'System flow reflects github.com/Hades-codes/seed-size-prediction-seedSize-sowingDepth-sowingSpacing and resume specifications.',
      architectureNodes: [
        {
          id: 'frame',
          phase: '01',
          label: 'Location & Manual Inputs',
          layer: 'Client UI',
          detail: 'Auto-detects coordinates or lets users select crop, region, season, soil type, moisture, and pH.',
          verifiedStatus: 'documented',
        },
        {
          id: 'contour',
          phase: '02',
          label: 'OpenWeatherMap API',
          layer: 'Live Context',
          detail: 'Fetches current temperature and recent precipitation to estimate soil moisture and suggest crops.',
          verifiedStatus: 'documented',
        },
        {
          id: 'axis',
          phase: '03',
          label: 'Random Forest Model',
          layer: 'Scikit-learn',
          detail: 'Processes regional and environmental features via Pandas + Random Forest for optimal parameters.',
          verifiedStatus: 'documented',
        },
        {
          id: 'predict',
          phase: '04',
          label: 'Sowing Recommendations',
          layer: 'Output',
          detail: 'Displays predicted seed size, sowing depth, spacing, and soil type guidance across 5 regions.',
          verifiedStatus: 'documented',
        },
      ],
      architectureEdges: [
        { from: 'frame', to: 'contour', label: 'coordinates / params' },
        { from: 'contour', to: 'axis', label: 'weather + soil' },
        { from: 'axis', to: 'predict', label: 'size / depth / spacing' },
      ],
      mlPipeline: [
        {
          stage: 'Training Data',
          status: 'pending-audit',
          summary: 'Agricultural data tailored to Maharashtra crops; exact sample count and CSV source not detailed in README.',
        },
        {
          stage: 'Preprocessing',
          status: 'conceptual',
          summary: 'Data preprocessing and feature preparation implemented in Python with Pandas.',
        },
        {
          stage: 'Feature Engineering',
          status: 'conceptual',
          summary: 'Crop, region, season, soil type, temperature, moisture, and pH features.',
        },
        {
          stage: 'Model',
          status: 'conceptual',
          summary: 'Random Forest classifier/model built with Scikit-learn (verified on resume & README).',
        },
        {
          stage: 'Evaluation Method',
          status: 'pending-audit',
          summary: 'Resume reports 97.5% classification accuracy; exact train/test split and cross-validation logs not yet published.',
        },
        {
          stage: 'Verified Results',
          status: 'pending-audit',
          summary: '97.5%* classification accuracy (resume figure; pending public notebook audit).',
        },
      ],
      contributionNote:
        'Published under personal GitHub profile github.com/Hades-codes/seed-size-prediction-seedSize-sowingDepth-sowingSpacing.',
      contributionItems: [
        { area: 'Random Forest Model & Preprocessing', status: 'Python, Scikit-learn, Pandas (resume & repo)' },
        { area: 'Regional UI & Weather Integration', status: 'Flask + OpenWeatherMap API (public repo)' },
      ],
      challenges: [
        {
          title: 'Regional diversity across Maharashtra',
          context: 'Soil types and ideal crops vary sharply between Konkan, Vidarbha, Marathwada, Western, and North Maharashtra.',
          decision: 'Include dedicated profiles and visuals for Black (Regur), Red, Laterite, Medium Black, and Alluvial soils.',
        },
        {
          title: 'Keeping metric reporting transparent',
          context: 'The resume reports 97.5% classification accuracy, while the public README does not publish the split log or confusion matrix.',
          decision: 'Display 97.5%* classification accuracy clearly with a concise note that split logs are pending publication.',
        },
      ],
      keyMetrics: [
        {
          label: 'Reported Accuracy',
          value: '97.5%*',
          note: '*Classification accuracy reported on resume PDF (split notebook pending audit)',
          pendingAudit: true,
        },
        {
          label: 'Regions Covered',
          value: '5 Regions',
          note: 'Maharashtra agricultural zones + 5 soil types',
        },
        {
          label: 'Parameters Predicted',
          value: 'Seed / Depth / Space',
          note: 'With live OpenWeatherMap context',
        },
      ],
      resultsDisclaimer:
        'The 97.5%* classification accuracy is verified from the author’s resume PDF; independent cross-validation logs are not yet bundled in the repo.',
      limitations: [
        'Requires an OpenWeatherMap API key for live weather auto-fill.',
        'Validation split and confusion matrix notebook are not yet published alongside the Flask app.',
      ],
      futureImprovements: [
        'Publish training notebook, dataset citation, and cross-validation metrics to verify 97.5%*.',
        'Deploy a hosted live preview with cached weather fallback.',
      ],
      nextStepNote: 'Explore the Random Forest Flask app and regional soil features on GitHub.',
    },
  },
];

export const EXCLUDED_CANDIDATES = [] as const;

export function getProjectBySlug(slug: string): ProjectRecord | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
