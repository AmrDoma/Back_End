// Organizations in the LinkUp seed. Companies are invented; schools are real universities used
// only as education entries (no posts or jobs are attributed to them).

export type OrgSeed = {
  key: string;
  name: string;
  category: "company" | "education";
  industry: string;
  size: string; // organizationSizeEnum value
  type: string; // organizationTypeEnum value
  tagline: string;
  description: string;
  city: string;
  country: string;
  color: string; // hex without '#', used for the generated logo and covers
};

export const COMPANIES: OrgSeed[] = [
  { key: "lab", name: "Cairo Biomedical & Web Lab", industry: "Software & Biomedical Engineering", size: "11-50 employees", tagline: "Full-stack software, clinical AI, and real-time signal systems", color: "0f766e", city: "Cairo" },
  { key: "deltapay", name: "Delta Pay", industry: "Financial Services", size: "201-500 employees", tagline: "Payments for small shops across Egypt", color: "1d4ed8", city: "Cairo" },
  { key: "nilecode", name: "Nilecode", industry: "IT Services and IT Consulting", size: "51-200 employees", tagline: "Product engineering for startups in MENA", color: "0369a1", city: "Giza" },
  { key: "qahwa", name: "Qahwa Labs", industry: "Software Development", size: "11-50 employees", tagline: "We design and build consumer apps", color: "92400e", city: "Cairo" },
  { key: "pharos", name: "Pharos Health", industry: "Hospitals and Health Care", size: "501-1000 employees", tagline: "Digital health tools for clinics in Alexandria and Cairo", color: "047857", city: "Alexandria" },
  { key: "mena", name: "Mena Commerce", industry: "Retail", size: "201-500 employees", tagline: "Online retail in Arabic and English", color: "b91c1c", city: "Cairo" },
  { key: "sinai", name: "Sinai Robotics", industry: "Robotics Engineering", size: "11-50 employees", tagline: "Agricultural robots built in Egypt", color: "4d7c0f", city: "Ismailia" },
  { key: "alexdata", name: "Alex Data Studio", industry: "Data Infrastructure and Analytics", size: "11-50 employees", tagline: "Arabic NLP and analytics", color: "6d28d9", city: "Alexandria" },
  { key: "tahrir", name: "Tahrir Cloud", industry: "Cloud Computing", size: "51-200 employees", tagline: "Managed Kubernetes and object storage hosted in Egypt", color: "0e7490", city: "Cairo" },
  { key: "ostaz", name: "Ostaz Learning", industry: "E-Learning Providers", size: "51-200 employees", tagline: "Arabic-first courses for school and university students", color: "c2410c", city: "Giza" },
  { key: "wadi", name: "Wadi Freight", industry: "Truck Transportation", size: "201-500 employees", tagline: "Shipment tracking for trucks between ports and cities", color: "a16207", city: "Alexandria" },
  { key: "bahr", name: "Bahr Mobility", industry: "Technology, Information and Internet", size: "51-200 employees", tagline: "Bus and ferry ticketing on your phone", color: "1e40af", city: "Cairo" },
  { key: "falak", name: "Falak Geo", industry: "Data Infrastructure and Analytics", size: "11-50 employees", tagline: "Satellite imagery analytics for farms and water planning", color: "15803d", city: "Cairo" },
  { key: "saqqara", name: "Saqqara Games", industry: "Computer Games", size: "11-50 employees", tagline: "Small team, mobile games with Egyptian stories", color: "9d174d", city: "Alexandria" },
  { key: "rawda", name: "Rawda Travel", industry: "Travel Arrangements", size: "51-200 employees", tagline: "Domestic trips and hotel booking across Egypt", color: "0891b2", city: "Cairo" },
  { key: "sanad", name: "Sanad Legal", industry: "Legal Services", size: "11-50 employees", tagline: "Contract tools for small businesses and freelancers", color: "475569", city: "Cairo" },
].map((c) => ({
  ...c,
  category: "company" as const,
  type: "Private company",
  country: "Egypt",
  description: `${c.name}: ${c.tagline.charAt(0).toLowerCase()}${c.tagline.slice(1)}. Based in ${c.city}.`,
}));

export const SCHOOLS: OrgSeed[] = [
  { key: "cu", name: "Cairo University", city: "Giza", color: "7f1d1d" },
  { key: "asu", name: "Ain Shams University", city: "Cairo", color: "1e3a8a" },
  { key: "au", name: "Alexandria University", city: "Alexandria", color: "065f46" },
  { key: "mu", name: "Mansoura University", city: "Mansoura", color: "78350f" },
  { key: "guc", name: "German University in Cairo", city: "Cairo", color: "111827" },
  { key: "auc", name: "The American University in Cairo", city: "Cairo", color: "1e40af" },
  { key: "nu", name: "Nile University", city: "Giza", color: "0369a1" },
  { key: "hu", name: "Helwan University", city: "Cairo", color: "374151" },
].map((s) => ({
  ...s,
  category: "education" as const,
  industry: "Higher Education",
  size: "5001-10000 employees",
  type: "University",
  tagline: "",
  description: "",
  country: "Egypt",
}));

export const ORGS: OrgSeed[] = [...COMPANIES, ...SCHOOLS];
