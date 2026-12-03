// People in the LinkUp seed: a fictional MENA tech community around Amr Doma's profile.
// Everyone except Amr is invented. Tracks drive the generated past jobs and degrees.

export type Track =
  | "frontend" | "backend" | "mobile" | "devops" | "data" | "ml" | "design" | "qa" | "embedded"
  | "security" | "product" | "recruiting" | "biomed" | "student" | "founder" | "manager" | "games" | "nlp";

export type PersonSeed = {
  slug: string;
  first: string;
  last: string;
  sex: "Male" | "Female";
  city: string;
  country?: string;
  headline: string;
  title: string; // current job title; for students, what they study
  company: string | null; // org key from orgs.ts, null for freelancers and students
  track: Track;
  about: string;
  skills: string[];
};

type Row = [string, string, string, "M" | "F", string, string, string, string | null, Track, string, string[]];

// [slug, first, last, sex, city, headline, title, company, track, about, skills]
const ROWS: Row[] = [
  // The original 25 from the first demo seed.
  ["sara-adel", "Sara", "Adel", "F", "Cairo", "Backend & Distributed Systems Engineer", "Senior Backend Engineer", "nilecode", "backend", "Express, Socket.IO real-time messaging, and OpenAPI specs.", ["Node.js", "TypeScript", "MongoDB", "Socket.IO"]],
  ["omar-tarek", "Omar", "Tarek", "M", "Giza", "Mobile & Cross-Platform Engineer", "Mobile Engineer", "qahwa", "mobile", "Shipping Flutter and web releases together.", ["Flutter", "Dart", "React", "REST APIs"]],
  ["nour-elsayed", "Nour", "Elsayed", "F", "Cairo", "Senior Frontend Engineer at Delta Pay", "Senior Frontend Engineer", "deltapay", "frontend", "I care about fast checkout pages and accessible forms.", ["React", "TypeScript", "Accessibility", "Vite"]],
  ["youssef-hamdy", "Youssef", "Hamdy", "M", "Giza", "DevOps Engineer at Nilecode", "DevOps Engineer", "nilecode", "devops", "Kubernetes, Terraform, and boring deploys.", ["Kubernetes", "Terraform", "AWS", "GitHub Actions"]],
  ["mariam-fathy", "Mariam", "Fathy", "F", "Cairo", "Product Designer at Qahwa Labs", "Product Designer", "qahwa", "design", "Designing Arabic-first interfaces that read right in RTL.", ["Figma", "UX Research", "Design Systems", "RTL"]],
  ["karim-mostafa", "Karim", "Mostafa", "M", "Alexandria", "ML Engineer at Pharos Health", "Machine Learning Engineer", "pharos", "ml", "Medical imaging models that doctors can question.", ["PyTorch", "Computer Vision", "MLOps", "Python"]],
  ["hana-ibrahim", "Hana", "Ibrahim", "F", "Giza", "Biomedical Engineering Student at Cairo University", "Biomedical Engineering", null, "student", "Signals, sensors, and a lot of MATLAB.", ["MATLAB", "Python", "Signal Processing", "C++"]],
  ["ahmed-salah", "Ahmed", "Salah", "M", "Cairo", "Backend Engineer (Go) at Mena Commerce", "Backend Engineer", "mena", "backend", "Order pipelines, queues, and idempotency keys.", ["Go", "PostgreSQL", "Kafka", "gRPC"]],
  ["laila-hassan", "Laila", "Hassan", "F", "Alexandria", "Data Analyst at Alex Data Studio", "Data Analyst", "alexdata", "data", "SQL first, dashboards second.", ["SQL", "Power BI", "Python", "dbt"]],
  ["mohamed-ashraf", "Mohamed", "Ashraf", "M", "Mansoura", "Freelance Flutter Developer", "Flutter Developer", null, "mobile", "Building apps for clinics, gyms, and restaurants.", ["Flutter", "Firebase", "Dart", "Riverpod"]],
  ["salma-gamal", "Salma", "Gamal", "F", "Cairo", "QA Automation Engineer at Nilecode", "QA Automation Engineer", "nilecode", "qa", "Playwright, contract tests, and flaky-test hunting.", ["Playwright", "Cypress", "Jest", "API Testing"]],
  ["ziad-khaled", "Ziad", "Khaled", "M", "Ismailia", "Embedded Systems Engineer at Sinai Robotics", "Embedded Systems Engineer", "sinai", "embedded", "STM32, FreeRTOS, and motors that should not catch fire.", ["C", "FreeRTOS", "STM32", "ROS 2"]],
  ["rana-mahmoud", "Rana", "Mahmoud", "F", "Cairo", "Engineering Manager at Delta Pay", "Engineering Manager", "deltapay", "manager", "Growing engineers and keeping on-call humane.", ["Leadership", "System Design", "Hiring", "Java"]],
  ["tarek-nabil", "Tarek", "Nabil", "M", "Alexandria", "Security Engineer at Pharos Health", "Security Engineer", "pharos", "security", "AppSec, threat modeling, and patient data privacy.", ["AppSec", "OWASP", "Burp Suite", "Cloud Security"]],
  ["farida-sherif", "Farida", "Sherif", "F", "Cairo", "Computer Science Student at Ain Shams University", "Computer Science", null, "student", "Competitive programming and my first React projects.", ["C++", "Algorithms", "React", "JavaScript"]],
  ["hassan-ali", "Hassan", "Ali", "M", "Mansoura", "Full-Stack Developer at Qahwa Labs", "Full-Stack Developer", "qahwa", "frontend", "Next.js, Prisma, and shipping on Fridays (sometimes).", ["Next.js", "Prisma", "PostgreSQL", "Tailwind CSS"]],
  ["dina-wael", "Dina", "Wael", "F", "Cairo", "Technical Recruiter at Mena Commerce", "Technical Recruiter", "mena", "recruiting", "Hiring backend, data, and mobile engineers.", ["Recruiting", "Employer Branding", "Sourcing"]],
  ["mostafa-reda", "Mostafa", "Reda", "M", "Dubai", "Cloud Architect", "Cloud Architect", null, "devops", "Egyptian engineer in Dubai. Multi-region systems and cost reviews.", ["AWS", "Azure", "Architecture", "FinOps"]],
  ["yara-osama", "Yara", "Osama", "F", "Cairo", "iOS Engineer at Delta Pay", "iOS Engineer", "deltapay", "mobile", "SwiftUI and payment flows that work on bad networks.", ["Swift", "SwiftUI", "Combine", "iOS"]],
  ["omar-farouk", "Omar", "Farouk", "M", "Cairo", "Founder at Sinai Robotics", "Founder & CEO", "sinai", "founder", "Robots for small farms. Previously embedded engineer.", ["Robotics", "Product", "Fundraising"]],
  ["aya-emad", "Aya", "Emad", "F", "Alexandria", "Arabic NLP Researcher at Alex Data Studio", "NLP Researcher", "alexdata", "nlp", "Dialect identification and Egyptian Arabic datasets.", ["NLP", "Transformers", "Python", "Arabic"]],
  ["khaled-samir", "Khaled", "Samir", "M", "Alexandria", "Clinical Engineer at Pharos Health", "Clinical Engineer", "pharos", "biomed", "Keeping ICU monitors calibrated and connected.", ["Medical Devices", "HL7", "Biomedical Engineering"]],
  ["nada-adel", "Nada", "Adel", "F", "Cairo", "Frontend Intern at Nilecode", "Frontend Intern", "nilecode", "frontend", "Learning in public.", ["HTML", "CSS", "JavaScript", "React"]],
  ["ali-hesham", "Ali", "Hesham", "M", "Alexandria", "Freelance Game Developer (Unity)", "Game Developer", null, "games", "Small games, big physics bugs.", ["Unity", "C#", "Blender", "Game Design"]],

  // Added for the persistent network.
  ["mai-fawzy", "Mai", "Fawzy", "F", "Cairo", "Staff Engineer at Tahrir Cloud", "Staff Software Engineer", "tahrir", "backend", "Storage systems, Go, and writing design docs people actually finish reading.", ["Go", "Distributed Systems", "Ceph", "gRPC"]],
  ["sherif-anwar", "Sherif", "Anwar", "M", "Cairo", "Site Reliability Engineer at Tahrir Cloud", "Site Reliability Engineer", "tahrir", "devops", "On-call for a Kubernetes platform that other teams run their businesses on.", ["Kubernetes", "Prometheus", "Linux", "Terraform"]],
  ["noha-saad", "Noha", "Saad", "F", "Giza", "Head of Product at Ostaz Learning", "Head of Product", "ostaz", "product", "Building study tools for students preparing for Thanaweya Amma and university exams.", ["Product Strategy", "User Research", "Analytics", "Roadmapping"]],
  ["amir-yousry", "Amir", "Yousry", "M", "Giza", "React Native Engineer at Ostaz Learning", "React Native Engineer", "ostaz", "mobile", "Offline video lessons on cheap Android phones.", ["React Native", "TypeScript", "Expo", "SQLite"]],
  ["reem-abdelaziz", "Reem", "Abdelaziz", "F", "Alexandria", "Data Engineer at Wadi Freight", "Data Engineer", "wadi", "data", "GPS pings from 3,000 trucks a day, turned into ETAs people can plan around.", ["Python", "Airflow", "BigQuery", "Kafka"]],
  ["hesham-lotfy", "Hesham", "Lotfy", "M", "Alexandria", "Backend Engineer at Wadi Freight", "Backend Engineer", "wadi", "backend", "Java, Spring, and the occasional port strike.", ["Java", "Spring Boot", "PostgreSQL", "RabbitMQ"]],
  ["menna-tawfik", "Menna", "Tawfik", "F", "Cairo", "Android Engineer at Bahr Mobility", "Android Engineer", "bahr", "mobile", "Kotlin, Jetpack Compose, and QR tickets that scan in direct sunlight.", ["Kotlin", "Jetpack Compose", "Android", "Room"]],
  ["kareem-zaki", "Kareem", "Zaki", "M", "Cairo", "Engineering Lead at Bahr Mobility", "Engineering Lead", "bahr", "manager", "Running a ten-person team across mobile, backend and ops.", ["System Design", "Node.js", "Team Leadership", "AWS"]],
  ["salwa-hamed", "Salwa", "Hamed", "F", "Cairo", "Remote Sensing Scientist at Falak Geo", "Remote Sensing Scientist", "falak", "ml", "Crop maps and water stress estimates from Sentinel-2 imagery.", ["Remote Sensing", "Python", "GDAL", "PyTorch"]],
  ["adel-mansour", "Adel", "Mansour", "M", "Cairo", "GIS Developer at Falak Geo", "GIS Developer", "falak", "data", "PostGIS and map tiles. Mostly map tiles.", ["PostGIS", "QGIS", "TypeScript", "MapLibre"]],
  ["jana-mostafa", "Jana", "Mostafa", "F", "Alexandria", "Game Artist at Saqqara Games", "2D Game Artist", "saqqara", "games", "Drawing characters for mobile games set in old Alexandria.", ["Illustration", "Spine", "Aseprite", "Unity"]],
  ["ramy-ezzat", "Ramy", "Ezzat", "M", "Alexandria", "Gameplay Programmer at Saqqara Games", "Gameplay Programmer", "saqqara", "games", "Unity, C#, and making jumps feel right.", ["Unity", "C#", "Game Design", "Shaders"]],
  ["nadine-kamal", "Nadine", "Kamal", "F", "Cairo", "Frontend Engineer at Rawda Travel", "Frontend Engineer", "rawda", "frontend", "Search pages, date pickers, and Arabic number formatting.", ["Vue.js", "TypeScript", "Nuxt", "CSS"]],
  ["bassem-gaber", "Bassem", "Gaber", "M", "Cairo", "CTO at Rawda Travel", "Chief Technology Officer", "rawda", "manager", "Ex-backend engineer. Now I mostly read pull requests and budgets.", ["Architecture", "Hiring", "PHP", "Laravel"]],
  ["lina-saber", "Lina", "Saber", "F", "Cairo", "Product Manager at Sanad Legal", "Product Manager", "sanad", "product", "Making contracts readable for people who never went to law school.", ["Product Management", "Legal Tech", "Jira", "SQL"]],
  ["ahmed-fekry", "Ahmed", "Fekry", "M", "Cairo", "Full-Stack Engineer at Sanad Legal", "Full-Stack Engineer", "sanad", "backend", "Django, PDF generation, and e-signatures.", ["Python", "Django", "React", "PostgreSQL"]],
  ["rania-shawky", "Rania", "Shawky", "F", "Cairo", "Senior Data Scientist at Delta Pay", "Senior Data Scientist", "deltapay", "ml", "Fraud models for card-present payments in small shops.", ["Python", "XGBoost", "SQL", "Feature Engineering"]],
  ["mahmoud-nasser", "Mahmoud", "Nasser", "M", "Giza", "Platform Engineer at Nilecode", "Platform Engineer", "nilecode", "devops", "Internal developer platform, Backstage, and golden paths.", ["Backstage", "Kubernetes", "ArgoCD", "Go"]],
  ["heba-sultan", "Heba", "Sultan", "F", "Cairo", "UX Researcher at Mena Commerce", "UX Researcher", "mena", "design", "Interviewing shoppers in Cairo, Assiut, and Tanta about how they pay.", ["User Research", "Usability Testing", "Survey Design", "Figma"]],
  ["moataz-hosny", "Moataz", "Hosny", "M", "Cairo", "Android Engineer at Mena Commerce", "Android Engineer", "mena", "mobile", "Making a shopping app fit on a 2 GB RAM phone.", ["Kotlin", "Android", "Coroutines", "Hilt"]],
  ["eman-salem", "Eman", "Salem", "F", "Alexandria", "Biomedical Engineer at Pharos Health", "Biomedical Engineer", "pharos", "biomed", "Patient monitor integrations and alarm fatigue research.", ["Biomedical Engineering", "HL7 FHIR", "Python", "Signal Processing"]],
  ["youssef-adly", "Youssef", "Adly", "M", "Alexandria", "Backend Engineer at Pharos Health", "Backend Engineer", "pharos", "backend", "FHIR APIs and appointment systems for clinics.", ["C#", ".NET", "FHIR", "SQL Server"]],
  ["marwa-ragab", "Marwa", "Ragab", "F", "Alexandria", "Data Annotator Lead at Alex Data Studio", "Annotation Team Lead", "alexdata", "nlp", "Leading a team that labels Egyptian Arabic text and speech.", ["Annotation", "Arabic Linguistics", "Label Studio", "Quality Assurance"]],
  ["hazem-wahba", "Hazem", "Wahba", "M", "Alexandria", "Speech Engineer at Alex Data Studio", "Speech Recognition Engineer", "alexdata", "nlp", "Speech-to-text for Egyptian Arabic call centers.", ["ASR", "Whisper", "Python", "Kaldi"]],
  ["sohaila-magdy", "Sohaila", "Magdy", "F", "Ismailia", "Mechanical Engineer at Sinai Robotics", "Mechanical Design Engineer", "sinai", "embedded", "SolidWorks, sheet metal, and dust-proof enclosures.", ["SolidWorks", "Mechanical Design", "3D Printing", "DFM"]],
  ["karim-hegazy", "Karim", "Hegazy", "M", "Cairo", "Senior iOS Engineer at Bahr Mobility", "Senior iOS Engineer", "bahr", "mobile", "Swift, maps, and battery-friendly location tracking.", ["Swift", "MapKit", "Core Location", "iOS"]],
  ["dalia-fouad", "Dalia", "Fouad", "F", "Giza", "Learning Designer at Ostaz Learning", "Learning Experience Designer", "ostaz", "design", "Turning a 90-minute lecture into ten short videos students finish.", ["Instructional Design", "Figma", "Video Production", "UX Writing"]],
  ["tamer-shaker", "Tamer", "Shaker", "M", "Cairo", "Security Consultant", "Security Consultant", null, "security", "Penetration testing for banks and fintechs. I break things with permission.", ["Penetration Testing", "Burp Suite", "Active Directory", "OSCP"]],
  ["ola-mekky", "Ola", "Mekky", "F", "Cairo", "Talent Acquisition at Tahrir Cloud", "Talent Acquisition Partner", "tahrir", "recruiting", "Hiring SREs, Go engineers, and support engineers.", ["Recruiting", "Interviewing", "Employer Branding"]],
  ["seif-elnaggar", "Seif", "Elnaggar", "M", "Cairo", "Computer Engineering Student at Cairo University", "Computer Engineering", null, "student", "Third year. Compilers, operating systems, and too many side projects.", ["C++", "Rust", "Linux", "Python"]],
  ["malak-ayman", "Malak", "Ayman", "F", "Cairo", "Systems & Biomedical Engineering Student at Cairo University", "Systems and Biomedical Engineering", null, "student", "Graduation project on EEG-based sleep staging.", ["Python", "MATLAB", "EEG", "PyTorch"]],
  ["abdelrahman-said", "Abdelrahman", "Said", "M", "Mansoura", "Computer Science Student at Mansoura University", "Computer Science", null, "student", "ICPC regional contestant. Learning backend with NestJS.", ["C++", "NestJS", "Algorithms", "TypeScript"]],
  ["habiba-ehab", "Habiba", "Ehab", "F", "Cairo", "Informatics Student at the German University in Cairo", "Media Engineering and Technology", null, "student", "Interested in human-computer interaction and accessibility.", ["Java", "Figma", "React", "Accessibility"]],
  ["omar-gamal", "Omar", "Gamal", "M", "Alexandria", "Data Science Student at Alexandria University", "Data Science", null, "student", "Kaggle notebooks, Arabic datasets, and a lot of pandas.", ["Python", "Pandas", "Scikit-learn", "SQL"]],
  ["yasmin-badr", "Yasmin", "Badr", "F", "Cairo", "Freelance Brand & UI Designer", "Brand and UI Designer", null, "design", "Logos, landing pages, and design systems for early-stage startups.", ["Branding", "Figma", "Webflow", "Illustration"]],
  ["ibrahim-sobhy", "Ibrahim", "Sobhy", "M", "Tanta", "Freelance Backend Developer", "Backend Developer", null, "backend", "Laravel and Node.js APIs for small businesses in the Delta.", ["Laravel", "Node.js", "MySQL", "Docker"]],
  ["nermeen-osman", "Nermeen", "Osman", "F", "Riyadh", "Senior Product Designer", "Senior Product Designer", null, "design", "Egyptian designer in Riyadh. Banking apps and Arabic type.", ["Product Design", "Design Systems", "Figma", "Arabic Typography"]],
  ["wael-ghoneim", "Wael", "Ghoneim", "M", "Berlin", "Senior Backend Engineer", "Senior Backend Engineer", null, "backend", "From Cairo to Berlin. Kotlin, event sourcing, and good coffee.", ["Kotlin", "Event Sourcing", "PostgreSQL", "Kafka"]],
  ["samar-hussein", "Samar", "Hussein", "F", "Cairo", "QA Lead at Delta Pay", "QA Lead", "deltapay", "qa", "Risk-based testing for payment flows. Nothing ships without a rollback plan.", ["Test Strategy", "Playwright", "Postman", "SQL"]],
  ["mohab-taha", "Mohab", "Taha", "M", "Cairo", "Machine Learning Engineer at Tahrir Cloud", "Machine Learning Engineer", "tahrir", "ml", "GPU scheduling and serving LLMs on our own hardware.", ["PyTorch", "vLLM", "Kubernetes", "CUDA"]],
  ["aya-sami", "Aya", "Sami", "F", "Cairo", "Technical Writer at Tahrir Cloud", "Technical Writer", "tahrir", "product", "Docs, tutorials, and error messages that say what to do next.", ["Technical Writing", "Docs as Code", "Markdown", "API Docs"]],
  ["hussein-fahmy", "Hussein", "Fahmy", "M", "Giza", "Backend Engineer at Ostaz Learning", "Backend Engineer", "ostaz", "backend", "Video pipelines and exam results day traffic spikes.", ["Node.js", "FFmpeg", "Redis", "AWS"]],
  ["nesma-farag", "Nesma", "Farag", "F", "Alexandria", "Operations Analyst at Wadi Freight", "Operations Analyst", "wadi", "data", "Spreadsheets that became dashboards that became a product.", ["Excel", "SQL", "Looker Studio", "Operations"]],
  ["ziad-emam", "Ziad", "Emam", "M", "Cairo", "Founder at Falak Geo", "Co-founder & CEO", "falak", "founder", "Satellite data for farmers who cannot wait for a field visit.", ["Entrepreneurship", "Remote Sensing", "Sales", "Fundraising"]],
  ["rehab-nour", "Rehab", "Nour", "F", "Cairo", "Founder at Sanad Legal", "Founder & CEO", "sanad", "founder", "Lawyer turned founder. Plain-language contracts for Egyptian SMEs.", ["Legal", "Product", "Fundraising", "Partnerships"]],
  ["fady-michel", "Fady", "Michel", "M", "Cairo", "DevOps Engineer at Rawda Travel", "DevOps Engineer", "rawda", "devops", "CI pipelines, Nginx, and getting off a single big VM.", ["Docker", "Nginx", "GitLab CI", "Ansible"]],
  ["mariam-wagdy", "Mariam", "Wagdy", "F", "Cairo", "Embedded Software Engineer", "Embedded Software Engineer", null, "embedded", "Automotive ECUs, AUTOSAR, and CAN traces at 2 AM.", ["AUTOSAR", "C", "CAN", "Embedded C"]],
  ["youssef-ragheb", "Youssef", "Ragheb", "M", "Assiut", "Biomedical Engineering Teaching Assistant", "Teaching Assistant", null, "biomed", "Teaching medical instrumentation labs and researching low-cost ECG devices.", ["Medical Instrumentation", "Arduino", "MATLAB", "Teaching"]],
  ["shahd-elbaz", "Shahd", "Elbaz", "F", "Cairo", "Frontend Engineer at Bahr Mobility", "Frontend Engineer", "bahr", "frontend", "React dashboards for bus operators.", ["React", "TypeScript", "Redux Toolkit", "Testing Library"]],
  ["galal-hamdan", "Galal", "Hamdan", "M", "Kuwait City", "Engineering Manager", "Engineering Manager", null, "manager", "Leading a payments team in Kuwait. Still write code on Fridays.", ["Engineering Management", "Java", "Microservices", "Mentoring"]],
  ["engy-lotfi", "Engy", "Lotfi", "F", "Cairo", "Developer Advocate at Tahrir Cloud", "Developer Advocate", "tahrir", "product", "Workshops, sample apps, and answering questions in Arabic and English.", ["Public Speaking", "Kubernetes", "Python", "Content"]],
];

const AMR: PersonSeed = {
  slug: "amr-doma",
  first: "Amr",
  last: "Doma",
  sex: "Male",
  city: "Cairo",
  headline: "Software Engineer | Full-Stack TypeScript, Python & C++ | Biomedical data",
  title: "Software Engineer",
  company: null, // his real experience comes from OWNER_EXPERIENCE in careers.ts
  track: "frontend",
  about:
    "Software engineer in Cairo working on front ends, back ends and AI features. I graduated from Cairo University's Faculty of Engineering in 2026. On LinkUp I built the News Feed module, across a 19-engineer team spanning Web, Flutter, Backend, DevOps, and QA.",
  skills: ["TypeScript", "React", "Redux Toolkit", "Next.js", "NestJS", "Python", "C++", "Docker"],
};

/** The shared account behind the "Sign in as demo user" button. Its activity is wiped nightly. */
export const VISITOR: PersonSeed = {
  slug: "linkup-guest",
  first: "Guest",
  last: "Visitor",
  sex: "Female",
  city: "Cairo",
  headline: "Trying out LinkUp",
  title: "Guest",
  company: null,
  track: "student",
  about: "This is the shared demo account. Anything posted here is cleared every night.",
  skills: ["Curiosity"],
};

export const PEOPLE: PersonSeed[] = [
  AMR,
  ...ROWS.map(([slug, first, last, sex, city, headline, title, company, track, about, skills]) => ({
    slug, first, last, sex: sex === "M" ? ("Male" as const) : ("Female" as const), city, headline, title, company, track, about, skills,
  })),
];

export const OWNER_SLUG = AMR.slug;
export const VISITOR_SLUG = VISITOR.slug;

export const COUNTRY_BY_CITY: Record<string, string> = {
  Dubai: "United Arab Emirates",
  Riyadh: "Saudi Arabia",
  Berlin: "Germany",
  "Kuwait City": "Kuwait",
};
