// Jobs, conversations and notification-worthy events in the LinkUp seed.

export type JobSeed = {
  key: string;
  company: string;
  title: string;
  city: string;
  workplace: "On-site" | "Hybrid" | "Remote";
  type: "Full-time" | "Part-time" | "Contract" | "Internship";
  level: "Internship" | "Entry Level" | "Associate" | "Mid-Senior" | "Director";
  skills: string[];
  salary: number; // EGP per month
  summary: string;
  applicants?: [slug: string, status: "Pending" | "Viewed" | "Accepted" | "Rejected"][];
};

export const JOBS: JobSeed[] = [
  { key: "deltapay-backend", company: "deltapay", title: "Backend Engineer (Java or Go)", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Java", "Go", "PostgreSQL"], salary: 70000, summary: "Build the services that move money for 40,000 small merchants.", applicants: [["hesham-lotfy", "Viewed"], ["ibrahim-sobhy", "Pending"], ["wael-ghoneim", "Rejected"]] },
  { key: "deltapay-qa", company: "deltapay", title: "QA Automation Engineer", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["Playwright", "API Testing", "SQL"], salary: 40000, summary: "Own automated tests for checkout and merchant payouts.", applicants: [["salma-gamal", "Pending"]] },
  { key: "deltapay-ds", company: "deltapay", title: "Data Scientist, Risk", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Python", "SQL", "Machine Learning"], salary: 75000, summary: "Fraud and credit models for card-present payments.", applicants: [["omar-gamal", "Viewed"], ["laila-hassan", "Pending"]] },
  { key: "mena-data", company: "mena", title: "Data Engineer", city: "Cairo", workplace: "Remote", type: "Full-time", level: "Mid-Senior", skills: ["Python", "SQL", "Airflow"], salary: 60000, summary: "Pipelines for orders, inventory and marketing data.", applicants: [["reem-abdelaziz", "Viewed"], ["nesma-farag", "Pending"]] },
  { key: "mena-android", company: "mena", title: "Android Engineer", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["Kotlin", "Jetpack Compose"], salary: 45000, summary: "Make our shopping app fast on low-end phones.", applicants: [["menna-tawfik", "Rejected"], ["mohamed-ashraf", "Pending"]] },
  { key: "mena-go", company: "mena", title: "Senior Backend Engineer (Go)", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Go", "Kafka", "PostgreSQL"], salary: 85000, summary: "Order pipeline, payments integration and warehouse APIs." },
  { key: "qahwa-designer", company: "qahwa", title: "Junior Product Designer", city: "Cairo", workplace: "On-site", type: "Full-time", level: "Entry Level", skills: ["Figma", "UX Research"], salary: 22000, summary: "Design Arabic-first consumer apps with a small, kind team.", applicants: [["habiba-ehab", "Accepted"], ["yasmin-badr", "Viewed"]] },
  { key: "qahwa-fullstack", company: "qahwa", title: "Full-Stack Developer (Next.js)", city: "Mansoura", workplace: "Remote", type: "Contract", level: "Associate", skills: ["Next.js", "TypeScript", "PostgreSQL"], salary: 40000, summary: "Six-month contract to build a restaurant ordering platform.", applicants: [["ibrahim-sobhy", "Pending"]] },
  { key: "sinai-embedded", company: "sinai", title: "Embedded Software Engineer", city: "Ismailia", workplace: "On-site", type: "Full-time", level: "Associate", skills: ["C", "FreeRTOS", "STM32"], salary: 38000, summary: "Firmware for field robots that work in sand and heat.", applicants: [["mariam-wagdy", "Viewed"], ["seif-elnaggar", "Pending"]] },
  { key: "sinai-mech", company: "sinai", title: "Mechanical Engineer", city: "Ismailia", workplace: "On-site", type: "Full-time", level: "Entry Level", skills: ["SolidWorks", "DFM"], salary: 25000, summary: "Enclosures, frames and drivetrains for agricultural robots." },
  { key: "pharos-ml", company: "pharos", title: "ML Engineer, Medical Imaging", city: "Alexandria", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["PyTorch", "Computer Vision"], salary: 65000, summary: "Imaging models that radiologists can inspect and question.", applicants: [["malak-ayman", "Pending"], ["omar-gamal", "Pending"]] },
  { key: "pharos-intern", company: "pharos", title: "Biomedical Software Intern (Summer)", city: "Alexandria", workplace: "On-site", type: "Internship", level: "Internship", skills: ["Python", "Signal Processing"], salary: 8000, summary: "Ten weeks working on patient monitor data with our clinical engineers.", applicants: [["hana-ibrahim", "Accepted"], ["malak-ayman", "Viewed"]] },
  { key: "pharos-backend", company: "pharos", title: "Backend Engineer (.NET)", city: "Alexandria", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["C#", ".NET", "SQL Server"], salary: 42000, summary: "Appointment and clinic management APIs." },
  { key: "alexdata-nlp", company: "alexdata", title: "NLP Research Intern", city: "Alexandria", workplace: "Hybrid", type: "Internship", level: "Internship", skills: ["Python", "Transformers"], salary: 9000, summary: "Egyptian Arabic datasets and model evaluation.", applicants: [["omar-gamal", "Accepted"]] },
  { key: "alexdata-asr", company: "alexdata", title: "Speech Recognition Engineer", city: "Alexandria", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["ASR", "PyTorch", "Python"], salary: 70000, summary: "Speech-to-text for Egyptian Arabic call centers." },
  { key: "lab-fullstack", company: "lab", title: "Full-Stack Software Engineer (React / Node.js)", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Entry Level", skills: ["TypeScript", "React", "Node.js"], salary: 30000, summary: "Web tools for clinical research teams.", applicants: [["nada-adel", "Viewed"], ["abdelrahman-said", "Pending"]] },
  { key: "tahrir-sre", company: "tahrir", title: "Site Reliability Engineer", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Kubernetes", "Linux", "Prometheus"], salary: 80000, summary: "Keep our managed Kubernetes platform up for hundreds of customers.", applicants: [["fady-michel", "Viewed"], ["mahmoud-nasser", "Pending"]] },
  { key: "tahrir-go", company: "tahrir", title: "Go Engineer, Storage", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Go", "Distributed Systems"], salary: 85000, summary: "Object storage metadata and replication." },
  { key: "tahrir-support", company: "tahrir", title: "Cloud Support Engineer", city: "Cairo", workplace: "On-site", type: "Full-time", level: "Entry Level", skills: ["Linux", "Networking", "Kubernetes"], salary: 28000, summary: "Help customers run their workloads, in Arabic and English.", applicants: [["seif-elnaggar", "Pending"]] },
  { key: "ostaz-rn", company: "ostaz", title: "React Native Engineer", city: "Giza", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["React Native", "TypeScript"], salary: 45000, summary: "Offline-first study app used by a million students.", applicants: [["mohamed-ashraf", "Viewed"]] },
  { key: "ostaz-content", company: "ostaz", title: "Learning Designer (Science)", city: "Giza", workplace: "On-site", type: "Full-time", level: "Associate", skills: ["Instructional Design", "Video"], salary: 26000, summary: "Turn science lectures into short lessons with practice questions." },
  { key: "wadi-backend", company: "wadi", title: "Backend Engineer (Java)", city: "Alexandria", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["Java", "Spring Boot", "RabbitMQ"], salary: 45000, summary: "Shipment tracking and port integrations." },
  { key: "wadi-analyst", company: "wadi", title: "Operations Data Analyst", city: "Alexandria", workplace: "On-site", type: "Full-time", level: "Entry Level", skills: ["SQL", "Excel", "Looker Studio"], salary: 20000, summary: "Daily dispatch and delivery reporting.", applicants: [["omar-gamal", "Rejected"]] },
  { key: "bahr-ios", company: "bahr", title: "iOS Engineer", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["Swift", "MapKit"], salary: 60000, summary: "Ticketing and live trip tracking for buses and ferries.", applicants: [["yara-osama", "Viewed"]] },
  { key: "bahr-frontend", company: "bahr", title: "Frontend Engineer (React)", city: "Cairo", workplace: "Remote", type: "Full-time", level: "Associate", skills: ["React", "TypeScript"], salary: 42000, summary: "Dashboards for bus operators.", applicants: [["nadine-kamal", "Pending"], ["nada-adel", "Rejected"]] },
  { key: "falak-gis", company: "falak", title: "Remote Sensing Analyst", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Entry Level", skills: ["Python", "GDAL", "QGIS"], salary: 28000, summary: "Crop and water stress maps from satellite imagery." },
  { key: "saqqara-unity", company: "saqqara", title: "Unity Developer", city: "Alexandria", workplace: "On-site", type: "Full-time", level: "Associate", skills: ["Unity", "C#"], salary: 32000, summary: "Gameplay for our next mobile puzzle platformer.", applicants: [["ali-hesham", "Accepted"]] },
  { key: "rawda-laravel", company: "rawda", title: "Senior Laravel Engineer", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior", skills: ["PHP", "Laravel", "MySQL"], salary: 55000, summary: "Own the hotel booking engine.", applicants: [["ibrahim-sobhy", "Viewed"]] },
  { key: "sanad-python", company: "sanad", title: "Backend Engineer (Python)", city: "Cairo", workplace: "Hybrid", type: "Full-time", level: "Associate", skills: ["Python", "Django", "PostgreSQL"], salary: 40000, summary: "Contract generation, e-signatures and document search.", applicants: [["abdelrahman-said", "Pending"]] },
  { key: "sanad-designer", company: "sanad", title: "Product Designer (Contract)", city: "Cairo", workplace: "Remote", type: "Contract", level: "Mid-Senior", skills: ["Figma", "UX Writing"], salary: 35000, summary: "Three months redesigning our contract editor.", applicants: [["yasmin-badr", "Pending"], ["nermeen-osman", "Viewed"]] },
];

/** Message threads. The first speaker is user1. Times count back from now, oldest first. */
export type Thread = { a: string; b: string; messages: [from: "a" | "b", text: string][]; unreadForA?: number };

export const CONVERSATIONS: Thread[] = [
  { a: "amr-doma", b: "sara-adel", messages: [
    ["b", "Did you see the feed endpoint latency after the cursor change?"],
    ["a", "Yes, it is a lot faster now. The old offset query was scanning way too much."],
    ["b", "Nice. I'll add an index on date for the activity collection too."],
    ["a", "Perfect, ping me when it's merged and I'll test the infinite scroll again."],
  ] },
  { a: "amr-doma", b: "malak-ayman", unreadForA: 1, messages: [
    ["b", "Hi Amr, thanks for the comment on our graduation project post!"],
    ["a", "Of course. Per-stage recall will help a lot in your discussion section."],
    ["b", "Do you have any good references on class imbalance for N1?"],
  ] },
  { a: "amr-doma", b: "dina-wael", messages: [
    ["b", "Hi Amr, we have a frontend role opening at Mena Commerce next month. Would you be open to a chat?"],
    ["a", "Thanks Dina! Happy to hear more, can you share the job description when it's ready?"],
    ["b", "Will do."],
  ] },
  { a: "amr-doma", b: "omar-tarek", messages: [
    ["a", "Are the Flutter and web clients still using the same reactions payload?"],
    ["b", "Yes, same shape. We only added the top 3 reactions array on mobile."],
    ["a", "Great, I'll match that on the web so the counts look the same."],
  ] },
  { a: "amr-doma", b: "farida-sherif", unreadForA: 2, messages: [
    ["b", "Hi! I saw your post about the LinkUp feed. How did you structure the Redux slices?"],
    ["a", "One slice for posts keyed by id, one for the feed order (just ids and the cursor). Reactions update the post entry optimistically."],
    ["b", "That makes sense. Thank you!"],
    ["b", "Also, can I use a similar structure for my graduation project?"],
  ] },
  { a: "amr-doma", b: "karim-mostafa", messages: [
    ["b", "Are you still working on the skin lesion classifier?"],
    ["a", "It runs as an ONNX model on CPU now, about 200 ms per image. Want to see it?"],
    ["b", "Yes, send me the link when you can."],
  ] },
  { a: "linkup-guest", b: "amr-doma", unreadForA: 1, messages: [
    ["b", "Hi, and welcome to LinkUp! This is a shared guest account, so anything you post here is cleared every night. Sign in with Google if you want a profile of your own."],
  ] },
  { a: "linkup-guest", b: "nour-elsayed", messages: [
    ["b", "Thanks for connecting! Are you coming to the frontend meetup next month?"],
  ] },
  { a: "linkup-guest", b: "dina-wael", unreadForA: 1, messages: [
    ["b", "Hi! We have a few open roles at Mena Commerce. Take a look at the Jobs tab if you're curious."],
  ] },
];

/** Pending invitations: [from, to]. */
export const PENDING_INVITES: [string, string][] = [
  ["habiba-ehab", "amr-doma"], ["abdelrahman-said", "amr-doma"], ["ibrahim-sobhy", "amr-doma"], ["engy-lotfi", "amr-doma"],
  ["amr-doma", "wael-ghoneim"], ["amr-doma", "galal-hamdan"],
  ["seif-elnaggar", "linkup-guest"], ["menna-tawfik", "linkup-guest"], ["yasmin-badr", "linkup-guest"],
];
