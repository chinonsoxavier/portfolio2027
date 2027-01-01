export interface SocialLink {
  label: string;
  href: string;
}

export interface Skill {
  name: string;
  /** Ball material family: core | frontend | backend | systems */
  family: "core" | "frontend" | "backend" | "systems";
  category: string;
}

export interface Project {
  slug: string;
  title: string;
  category: string;
  role: string;
  duration: string;
  description: string;
  stack: string[];
  liveUrl: string;
  cover: string | null;
  coverWidth: number;
  coverHeight: number;
}

export interface TimelineEntry {
  period: string;
  title: string;
  description: string;
}

export interface HeroContent {
  eyebrow: string;
  name: string;
  title: string;
  intro: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  socials: SocialLink[];
}

export interface SiteContent {
  brand: string;
  studio: string;
  siteUrl: string;
  title: string;
  description: string;
  email: string;
  availability: string;
  nav: Array<{ label: string; href: string }>;
  hero: HeroContent;
  skills: Skill[];
  projects: Project[];
  about: {
    heading: string;
    paragraphs: string[];
    timeline: TimelineEntry[];
  };
  contact: {
    heading: string;
    intro: string;
  };
  footer: {
    note: string;
    backToTopLabel: string;
  };
}

export const SITE: SiteContent = {
  brand: "Chinonso Xavier",
  studio: "Bytenux Studio",
  siteUrl: "https://chinonsoxavier.vercel.app",
  title: "Chinonso Xavier — Fullstack Developer",
  description:
    "Chinonso Xavier is a fullstack developer at Bytenux Studio, building premium digital experiences and scalable web applications — from high-converting marketing sites to SaaS platforms that carry real operational weight.",
  email: "chinonsoxavier26@gmail.com",
  availability: "Accepting select projects for 2027",
  nav: [
    { label: "Home", href: "#hero" },
    { label: "Skills", href: "#skills" },
    { label: "Projects", href: "#projects" },
    { label: "About", href: "#about" },
    { label: "Contact", href: "#contact" },
  ],
  hero: {
    eyebrow: "Bytenux Studio · Fullstack Developer",
    name: "Chinonso Xavier",
    title: "Fullstack Developer",
    intro:
      "I build premium digital experiences and scalable web applications — from high-converting marketing sites to SaaS platforms that carry real operational weight.",
    primaryCta: { label: "View projects", href: "#projects" },
    secondaryCta: { label: "Get in touch", href: "#contact" },
    socials: [
      { label: "GitHub", href: "https://github.com/chinonsoxavier" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/chinonso-xavier/" },
      { label: "Email", href: "mailto:chinonsoxavier26@gmail.com" },
    ],
  },
  skills: [
    { name: "JavaScript", family: "core", category: "Language" },
    { name: "TypeScript", family: "core", category: "Language" },
    { name: "React", family: "frontend", category: "Frontend" },
    { name: "Next.js", family: "frontend", category: "Frontend" },
    { name: "Tailwind CSS", family: "frontend", category: "Styling" },
    { name: "Node.js", family: "backend", category: "Backend" },
    { name: "Express", family: "backend", category: "Backend" },
    { name: "NestJS", family: "backend", category: "Backend" },
    { name: "PostgreSQL", family: "systems", category: "Database" },
    { name: "Prisma", family: "systems", category: "ORM" },
    { name: "Redis", family: "systems", category: "Cache" },
    { name: "Docker", family: "systems", category: "Infrastructure" },
  ],
  projects: [
    {
      slug: "cristalpoint",
      title: "CristalPoint",
      category: "Corporate",
      role: "Full Stack Developer",
      duration: "3 Weeks",
      description:
        "A high-converting corporate website that strengthened brand credibility, improved engagement, and lifted online visibility — fast, fully responsive, with strong SEO foundations.",
      stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
      liveUrl: "https://cristalpoint.co/",
      cover: null,
      coverWidth: 1280,
      coverHeight: 800,
    },
    {
      slug: "seamailer",
      title: "Seamailer",
      category: "SaaS",
      role: "Full Stack Developer",
      duration: "2 Months",
      description:
        "A scalable email-marketing platform for automating campaigns, segmenting audiences, and driving engagement — with workflow builders, analytics dashboards, and authentication.",
      stack: ["Next.js", "React", "TypeScript", "Node.js"],
      liveUrl: "https://semailer.app/",
      cover: null,
      coverWidth: 1280,
      coverHeight: 800,
    },
    {
      slug: "noja360",
      title: "Noja360",
      category: "SaaS",
      role: "Full Stack Developer",
      duration: "3 Months",
      description:
        "An all-in-one business management platform for SMEs — customers, invoices, inventory, expenses, and sales — centralized in one dashboard with real analytics.",
      stack: ["Next.js", "React", "TypeScript", "Node.js"],
      liveUrl: "https://noja360.com/",
      cover: null,
      coverWidth: 1280,
      coverHeight: 800,
    },
    {
      slug: "pdf-plug",
      title: "Pdf Plug",
      category: "SaaS",
      role: "Frontend Developer",
      duration: "6 Weeks",
      description:
        "An online document-management and PDF-utility platform — process, manage, and interact with PDF documents through a streamlined web interface.",
      stack: ["React", "JavaScript", "Tailwind CSS"],
      liveUrl: "https://pdfplug.com",
      cover: null,
      coverWidth: 1280,
      coverHeight: 800,
    },
  ],
  about: {
    heading: "About",
    paragraphs: [
      "I'm Chinonso Xavier — a fullstack developer and the founder of Bytenux Studio. I design and build digital products end to end: the marketing site that has to convert, the SaaS platform behind it, and the infrastructure that keeps both fast and dependable.",
      "My work sits at the intersection of engineering and craft. I care about performance budgets the way designers care about typography — and I believe the interfaces that feel premium are the ones where the physics, motion, and detail were treated as engineering problems, not decoration.",
    ],
    timeline: [
      {
        period: "2027 —",
        title: "Portfolio 2027",
        description:
          "This site — a physics-driven scroll experience where one cast of objects is recycled through every section.",
      },
      {
        period: "2025 — 2026",
        title: "Bytenux Studio · Founder & Fullstack Developer",
        description:
          "Building SaaS and business platforms for clients — from product architecture to launch.",
      },
      {
        period: "2024 — 2025",
        title: "SaaS platforms at scale",
        description:
          "Shipped Seamailer, Noja360, and Pdf Plug — dashboards, automation, and business analytics.",
      },
      {
        period: "2023 — 2024",
        title: "Fullstack & frontend contract work",
        description:
          "Corporate sites, marketplaces, and landing experiences — CristalPoint, Evara, AAI, and more.",
      },
    ],
  },
  contact: {
    heading: "Contact",
    intro:
      "Have a product that deserves better than a template? Tell me what you're building — I answer every serious inquiry within a day.",
  },
  footer: {
    note: "Built with Next.js, Three.js & Rapier physics.",
    backToTopLabel: "Back to top",
  },
};
