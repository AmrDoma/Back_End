import type { Track } from "./people.ts";

/** Earlier job titles per track, most junior first. */
export const PAST_TITLES: Record<Track, string[]> = {
  frontend: ["Frontend Intern", "Junior Frontend Developer", "Frontend Engineer"],
  backend: ["Backend Intern", "Junior Backend Developer", "Software Engineer"],
  mobile: ["Mobile Intern", "Junior Android Developer", "Mobile Developer"],
  devops: ["Linux System Administrator", "Junior DevOps Engineer", "DevOps Engineer"],
  data: ["Data Intern", "Junior Data Analyst", "BI Developer"],
  ml: ["Research Assistant", "Junior Data Scientist", "Data Scientist"],
  design: ["Design Intern", "Graphic Designer", "UI/UX Designer"],
  qa: ["QA Intern", "Manual Tester", "Software Test Engineer"],
  embedded: ["Embedded Intern", "Junior Embedded Engineer", "Firmware Engineer"],
  security: ["IT Support Engineer", "SOC Analyst", "Application Security Engineer"],
  product: ["Business Analyst", "Associate Product Manager", "Product Owner"],
  recruiting: ["HR Coordinator", "Recruitment Specialist", "Talent Sourcer"],
  biomed: ["Biomedical Engineering Intern", "Field Service Engineer", "Medical Equipment Engineer"],
  student: ["Summer Intern", "Teaching Assistant (Student)", "Research Intern"],
  founder: ["Software Engineer", "Engineering Lead", "Product Manager"],
  manager: ["Software Engineer", "Senior Software Engineer", "Tech Lead"],
  games: ["Game Design Intern", "Junior Unity Developer", "Game Developer"],
  nlp: ["Research Assistant", "Data Annotator", "NLP Engineer"],
};

/** Degree fields per track. */
export const FIELD_OF_STUDY: Record<Track, string[]> = {
  frontend: ["Computer Engineering", "Computer Science"],
  backend: ["Computer Science", "Computer Engineering"],
  mobile: ["Computer Science", "Information Systems"],
  devops: ["Computer Engineering", "Communications and Electronics Engineering"],
  data: ["Statistics", "Computer Science", "Information Systems"],
  ml: ["Computer Science", "Systems and Biomedical Engineering", "Mathematics"],
  design: ["Applied Arts", "Fine Arts", "Media Engineering and Technology"],
  qa: ["Computer Science", "Information Systems"],
  embedded: ["Electronics and Communications Engineering", "Mechatronics Engineering", "Mechanical Engineering"],
  security: ["Computer Engineering", "Computer Science"],
  product: ["Business Administration", "Computer Science", "Law"],
  recruiting: ["Business Administration", "Psychology"],
  biomed: ["Systems and Biomedical Engineering", "Biomedical Engineering"],
  student: ["Computer Science"],
  founder: ["Computer Engineering", "Business Administration", "Law"],
  manager: ["Computer Engineering", "Computer Science"],
  games: ["Computer Science", "Fine Arts"],
  nlp: ["Computer Science", "Linguistics", "Arabic Language and Literature"],
};

/** Schools nearest each city, for picking plausible universities. */
export const SCHOOLS_BY_CITY: Record<string, string[]> = {
  Cairo: ["cu", "asu", "guc", "auc", "hu"],
  Giza: ["cu", "nu", "auc"],
  Alexandria: ["au"],
  Mansoura: ["mu"],
  Tanta: ["mu", "cu"],
  Ismailia: ["asu", "cu"],
  Assiut: ["cu"],
};

/** Amr's real experience, from his portfolio. Organizations here have no invented details. */
export const OWNER_EXPERIENCE = [
  { org: "mylo", title: "Software Engineer", type: "Internship", start: [2025, 10], end: [2026, 5], location: "Cairo", current: false,
    description: "Built internal tools that improved employee productivity, and distributed services with Docker microservices." },
  { org: "crewteq", title: "Embedded AI R&D", type: "Internship", start: [2025, 8], end: [2025, 9], location: "Cairo", current: false,
    description: "Optimized Embedded C for real-time sensor processing and deployed Edge AI and TinyML pipelines on PSoC 6 kits." },
  { org: "cloudio", title: "Software Engineer", type: "Freelance", start: [2024, 8], end: [2025, 10], location: "Cairo", current: false,
    description: "Full-stack web platforms and an e-commerce mobile app with React, Next.js, React Native and GCP. AI job matching with Sentence Transformers and vector search." },
  { org: "valeo", title: "Software Engineer", type: "Internship", start: [2024, 7], end: [2024, 8], location: "Smart Village, Cairo", current: false,
    description: "Built a React and Next.js web app used by 1,000+ employees, with vector semantic search and LangChain pipelines." },
] as const;

/** Organizations that only appear in Amr's experience. */
export const OWNER_ORGS = [
  { key: "mylo", name: "mylo" },
  { key: "crewteq", name: "CrewTeQ" },
  { key: "cloudio", name: "Cloudio DEV" },
  { key: "valeo", name: "Valeo Egypt" },
];
