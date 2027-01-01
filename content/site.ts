export interface SocialLink {
  label: string;
  href: string;
  placeholder?: string;
}

export interface Skill {
  name: string;
  category: string;
}

export interface Project {
  slug: string;
  title: string;
  imagePlaceholder: string;
  problem: string;
  role: string;
  stack: string[];
  liveUrl: string;
  sourceUrl: string;
  placeholder?: string;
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
  formEndpoint: string;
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
    availability: string;
  };
  footer: {
    note: string;
    backToTopLabel: string;
  };
}

export const SITE: SiteContent = {
  brand: "Chinonso Xavier",
  studio: "Bytenux Studio",
  siteUrl: "[INSERT DEPLOYED SITE URL]",
  title: "Chinonso Xavier — Developer Portfolio",
  description:
    "Portfolio of Chinonso Xavier. [INSERT SHORT BIO / SPECIALISM AND AVAILABILITY]",
  email: "[INSERT EMAIL ADDRESS]",
  formEndpoint: "[INSERT FORM ENDPOINT]",
  nav: [
    { label: "Home", href: "#hero" },
    { label: "Skills", href: "#skills" },
    { label: "Projects", href: "#projects" },
    { label: "About", href: "#about" },
    { label: "Contact", href: "#contact" },
  ],
  hero: {
    eyebrow: "[INSERT AVAILABILITY / LOCATION]",
    name: "Chinonso Xavier",
    title: "[INSERT ROLE / TITLE]",
    intro:
      "[INSERT HERO INTRO: WHO YOU ARE, WHAT YOU BUILD, AND WHO YOU BUILD IT FOR]",
    primaryCta: { label: "View projects", href: "#projects" },
    secondaryCta: { label: "Get in touch", href: "#contact" },
    socials: [
      {
        label: "GitHub",
        href: "#",
        placeholder: "[INSERT GITHUB URL]",
      },
      {
        label: "LinkedIn",
        href: "#",
        placeholder: "[INSERT LINKEDIN URL]",
      },
      {
        label: "Email",
        href: "#",
        placeholder: "[INSERT EMAIL ADDRESS]",
      },
    ],
  },
  skills: [
    { name: "React", category: "Frontend" },
    { name: "Next.js", category: "Frontend" },
    { name: "TypeScript", category: "Language" },
    { name: "Tailwind CSS", category: "Styling" },
    { name: "PHP", category: "Backend" },
    { name: "MySQL", category: "Database" },
    { name: "cPanel", category: "Infrastructure" },
    { name: "Node.js", category: "Backend" },
    { name: "NestJS", category: "Backend" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Prisma", category: "Database" },
  ],
  projects: [
    {
      slug: "cristalpoint",
      title: "CristalPoint",
      imagePlaceholder: "[INSERT CRISTALPOINT IMAGE]",
      problem: "[INSERT THE PROBLEM THIS PROJECT SOLVES]",
      role: "[INSERT YOUR CONTRIBUTION]",
      stack: ["[INSERT STACK]"],
      liveUrl: "#",
      sourceUrl: "#",
      placeholder: "[INSERT LIVE AND SOURCE LINKS IF PERMITTED]",
    },
    {
      slug: "seamailer",
      title: "Seamailer",
      imagePlaceholder: "[INSERT SEAMAILER IMAGE]",
      problem: "[INSERT THE PROBLEM THIS PROJECT SOLVES]",
      role: "[INSERT YOUR CONTRIBUTION]",
      stack: ["[INSERT STACK]"],
      liveUrl: "#",
      sourceUrl: "#",
      placeholder: "[INSERT LIVE AND SOURCE LINKS IF PERMITTED]",
    },
    {
      slug: "noja360",
      title: "Noja360",
      imagePlaceholder: "[INSERT NOJA360 IMAGE]",
      problem: "[INSERT THE PROBLEM THIS PROJECT SOLVES]",
      role: "[INSERT YOUR CONTRIBUTION]",
      stack: ["[INSERT STACK]"],
      liveUrl: "#",
      sourceUrl: "#",
      placeholder: "[INSERT LIVE AND SOURCE LINKS IF PERMITTED]",
    },
  ],
  about: {
    heading: "About",
    paragraphs: [
      "[INSERT ABOUT PARAGRAPH 1: BACKGROUND AND APPROACH]",
      "[INSERT ABOUT PARAGRAPH 2: WHAT YOU ENJOY BUILDING]",
    ],
    timeline: [
      {
        period: "[INSERT DATE RANGE]",
        title: "[INSERT ROLE / COMPANY]",
        description: "[INSERT DESCRIPTION]",
      },
      {
        period: "[INSERT DATE RANGE]",
        title: "[INSERT ROLE / COMPANY]",
        description: "[INSERT DESCRIPTION]",
      },
    ],
  },
  contact: {
    heading: "Contact",
    intro: "[INSERT CONTACT COPY AND PREFERRED CONTACT METHOD]",
    availability: "[INSERT AVAILABILITY STATUS]",
  },
  footer: {
    note: "Concept stage — replace bracketed placeholders with verified facts.",
    backToTopLabel: "Back to top",
  },
};
