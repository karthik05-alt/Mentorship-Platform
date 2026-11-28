/** Central mock dataset. Replace with Spring Boot API responses later (see src/services). */

export type Role = "student" | "mentor" | "admin";

export interface Mentor {
  id: string;
  userId?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  country?: string;
  city?: string;
  profilePhoto?: string;
  title: string; // legacy jobTitle
  jobTitle?: string;
  company: string;
  industry?: string;
  functionalArea?: string;
  domain: string; // legacy primaryDomain
  primaryDomain?: string;
  secondaryDomain?: string;
  experience: number | string;
  skills: string[];
  secondarySkills?: string[];
  expertiseLevel?: string;
  supportedCareerGoals?: string[];
  mentorshipTypes?: string[];
  languages?: string[];
  preferredStudentLevels?: string[];
  mentoringFormats?: string[];
  detailedAvailability?: string[];
  studentCapacity?: number;
  currentMenteeCount?: number;
  motivation?: string;
  mentorshipExpectations?: string;
  portfolio?: string;
  resumeUrl?: string;
  availability: "High" | "Medium" | "Low" | string;
  availabilitySlots: string[];
  matchPercentage: number;
  avgResponseHours: number;
  rating: number;
  sessions: number;
  location: string;
  bio: string;
  breakdown: { factor: string; weight: number; score: number }[];
  reasons: string[];
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone?: string;
  country?: string;
  linkedinUrl?: string;
  college: string;
  degree?: string;
  department?: string;
  year: string;
  expectedGraduationYear?: number;
  domain: string; // Keep as primary domain for mock logic
  secondaryDomain?: string;
  careerGoal: string; // Keep as primary goal for mock logic
  skills: string[]; // Keep as primary skills for mock logic
  secondarySkills?: string[];
  skillLevel?: string;
  mentorshipNeeds?: string[];
  progress: number;
  mentorId: string;
  status: "Active" | "Pending" | "Completed";
  joined: string;
}

export interface Session {
  id: string;
  mentorId: string;
  studentId: string;
  topic: string;
  date: string;
  time: string;
  duration: string;
  status: "Upcoming" | "Completed" | "Cancelled";
  notes?: string;
}

export interface Interview {
  id: string;
  mentorId: string;
  type: "Technical" | "HR" | "Behavioral" | "Mixed";
  role: string;
  date: string;
  time: string;
  duration: string;
  status: "Upcoming" | "Completed" | "Cancelled";
  score?: number;
  scores?: { label: string; value: number }[];
  feedback?: string;
  suggestions?: string[];
}

export interface Conversation {
  id: string;
  mentorId: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
  avgResponse: string;
  messages: { id: string; from: "me" | "them"; text: string; at: string; attachment?: string }[];
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  status: "Completed" | "In Progress" | "Pending";
  date?: string;
}

export interface Resource {
  id: string;
  title: string;
  category: string;
  type: "Guide" | "Template" | "Video" | "Checklist";
  minutes: number;
  description: string;
}

export interface FeedbackEntry {
  id: string;
  studentId: string;
  mentorId: string;
  sessionTopic: string;
  mentorRating: number;
  sessionRating: number;
  comment: string;
  date: string;
}

export const mentors: Mentor[] = [
  {
    id: "m1", name: "Ananya Rao", title: "Senior Software Engineer", company: "Google",
    domain: "Software Engineering", experience: 9,
    skills: ["System Design", "Java", "Spring Boot", "DSA", "Cloud"],
    availability: "High", availabilitySlots: ["Mon 6-8 PM", "Wed 7-9 PM", "Sat 10-12 AM"],
    matchPercentage: 92, avgResponseHours: 6, rating: 4.9, sessions: 148, location: "Bengaluru, IN",
    bio: "Backend engineer helping students crack product-based interviews and build strong CS fundamentals.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 95 },
      { factor: "Skills", weight: 25, score: 93 },
      { factor: "Career Goal", weight: 20, score: 90 },
      { factor: "Experience", weight: 15, score: 88 },
      { factor: "Availability", weight: 10, score: 90 },
    ],
    reasons: [
      "Domain matches your goal of backend engineering",
      "Shares 4 of your 6 target skills",
      "Consistently responds within 6 hours",
    ],
  },
  {
    id: "m2", name: "Daniel Okafor", title: "Engineering Manager", company: "Stripe",
    domain: "Software Engineering", experience: 12,
    skills: ["Leadership", "Distributed Systems", "Go", "Interviewing", "Career Growth"],
    availability: "Medium", availabilitySlots: ["Tue 8-9 PM", "Thu 8-9 PM"],
    matchPercentage: 87, avgResponseHours: 14, rating: 4.8, sessions: 96, location: "London, UK",
    bio: "Hiring manager perspective on resumes, interviews and first-90-day success in tech roles.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 90 },
      { factor: "Skills", weight: 25, score: 84 },
      { factor: "Career Goal", weight: 20, score: 88 },
      { factor: "Experience", weight: 15, score: 95 },
      { factor: "Availability", weight: 10, score: 70 },
    ],
    reasons: ["12 years of hiring experience", "Strong overlap with interview preparation goal"],
  },
  {
    id: "m3", name: "Priya Menon", title: "Data Scientist", company: "Microsoft",
    domain: "AI / Machine Learning", experience: 7,
    skills: ["Python", "ML", "Deep Learning", "Statistics", "MLOps"],
    availability: "High", availabilitySlots: ["Mon 7-8 PM", "Fri 6-8 PM", "Sun 11-1 PM"],
    matchPercentage: 81, avgResponseHours: 9, rating: 4.7, sessions: 112, location: "Hyderabad, IN",
    bio: "Guides students moving from academic ML projects to production data science roles.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 74 },
      { factor: "Skills", weight: 25, score: 80 },
      { factor: "Career Goal", weight: 20, score: 82 },
      { factor: "Experience", weight: 15, score: 85 },
      { factor: "Availability", weight: 10, score: 92 },
    ],
    reasons: ["Adjacent domain expertise", "High availability this month"],
  },
  {
    id: "m4", name: "Marcus Feld", title: "Product Manager", company: "Notion",
    domain: "Product Management", experience: 8,
    skills: ["Product Strategy", "Roadmapping", "User Research", "Analytics"],
    availability: "Medium", availabilitySlots: ["Wed 6-7 PM", "Sat 4-6 PM"],
    matchPercentage: 76, avgResponseHours: 20, rating: 4.6, sessions: 74, location: "Berlin, DE",
    bio: "Helps students transition from engineering into product roles.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 65 },
      { factor: "Skills", weight: 25, score: 72 },
      { factor: "Career Goal", weight: 20, score: 80 },
      { factor: "Experience", weight: 15, score: 86 },
      { factor: "Availability", weight: 10, score: 75 },
    ],
    reasons: ["Cross-functional guidance", "Great for career exploration"],
  },
  {
    id: "m5", name: "Sara Lindqvist", title: "Cloud Architect", company: "Amazon",
    domain: "Cloud & DevOps", experience: 11,
    skills: ["AWS", "Kubernetes", "Terraform", "System Design", "CI/CD"],
    availability: "Low", availabilitySlots: ["Thu 9-10 PM"],
    matchPercentage: 73, avgResponseHours: 30, rating: 4.5, sessions: 61, location: "Stockholm, SE",
    bio: "Cloud infrastructure mentor focused on certifications and real deployment practice.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 70 },
      { factor: "Skills", weight: 25, score: 78 },
      { factor: "Career Goal", weight: 20, score: 70 },
      { factor: "Experience", weight: 15, score: 92 },
      { factor: "Availability", weight: 10, score: 45 },
    ],
    reasons: ["Deep infrastructure experience", "Limited slots available"],
  },
  {
    id: "m6", name: "Rahul Verma", title: "Frontend Lead", company: "Atlassian",
    domain: "Software Engineering", experience: 10,
    skills: ["React", "TypeScript", "Design Systems", "Performance", "Accessibility"],
    availability: "High", availabilitySlots: ["Tue 7-9 PM", "Sun 5-7 PM"],
    matchPercentage: 84, avgResponseHours: 8, rating: 4.8, sessions: 132, location: "Sydney, AU",
    bio: "Frontend craft, portfolio reviews and UI engineering interview prep.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 88 },
      { factor: "Skills", weight: 25, score: 90 },
      { factor: "Career Goal", weight: 20, score: 78 },
      { factor: "Experience", weight: 15, score: 88 },
      { factor: "Availability", weight: 10, score: 85 },
    ],
    reasons: ["Strong skill overlap on React/TypeScript", "Fast responder"],
  },
  {
    id: "m7", name: "Chen Wei", title: "Security Engineer", company: "Cloudflare",
    domain: "Cybersecurity", experience: 6,
    skills: ["AppSec", "Threat Modeling", "Networking", "Python"],
    availability: "Medium", availabilitySlots: ["Mon 9-10 PM", "Fri 8-9 PM"],
    matchPercentage: 69, avgResponseHours: 18, rating: 4.4, sessions: 48, location: "Singapore",
    bio: "Security fundamentals and career pathways into blue-team roles.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 60 },
      { factor: "Skills", weight: 25, score: 66 },
      { factor: "Career Goal", weight: 20, score: 70 },
      { factor: "Experience", weight: 15, score: 80 },
      { factor: "Availability", weight: 10, score: 75 },
    ],
    reasons: ["Niche specialisation", "Good for exploratory sessions"],
  },
  {
    id: "m8", name: "Elena Rossi", title: "UX Designer", company: "Figma",
    domain: "Design", experience: 7,
    skills: ["UX Research", "Prototyping", "Design Systems", "Portfolio Review"],
    availability: "High", availabilitySlots: ["Wed 5-7 PM", "Sat 12-2 PM"],
    matchPercentage: 64, avgResponseHours: 10, rating: 4.7, sessions: 88, location: "Milan, IT",
    bio: "Portfolio and craft coaching for aspiring product designers.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 50 },
      { factor: "Skills", weight: 25, score: 58 },
      { factor: "Career Goal", weight: 20, score: 66 },
      { factor: "Experience", weight: 15, score: 84 },
      { factor: "Availability", weight: 10, score: 88 },
    ],
    reasons: ["Complementary design perspective"],
  },
  {
    id: "m9", name: "Tomás Herrera", title: "Staff Engineer", company: "Shopify",
    domain: "Software Engineering", experience: 13,
    skills: ["Ruby", "Architecture", "Mentoring", "System Design", "Scaling"],
    availability: "Medium", availabilitySlots: ["Thu 7-8 PM", "Sun 3-5 PM"],
    matchPercentage: 79, avgResponseHours: 12, rating: 4.6, sessions: 104, location: "Madrid, ES",
    bio: "Long-horizon career planning and technical depth for senior tracks.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 84 },
      { factor: "Skills", weight: 25, score: 76 },
      { factor: "Career Goal", weight: 20, score: 74 },
      { factor: "Experience", weight: 15, score: 96 },
      { factor: "Availability", weight: 10, score: 70 },
    ],
    reasons: ["Deep architecture experience", "Balanced availability"],
  },
  {
    id: "m10", name: "Aisha Bello", title: "Business Analyst", company: "Deloitte",
    domain: "Business & Consulting", experience: 5,
    skills: ["SQL", "Case Interviews", "Communication", "Excel Modelling"],
    availability: "High", availabilitySlots: ["Tue 6-7 PM", "Fri 7-9 PM"],
    matchPercentage: 61, avgResponseHours: 7, rating: 4.5, sessions: 57, location: "Lagos, NG",
    bio: "Consulting career prep with structured case practice.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 46 },
      { factor: "Skills", weight: 25, score: 56 },
      { factor: "Career Goal", weight: 20, score: 62 },
      { factor: "Experience", weight: 15, score: 74 },
      { factor: "Availability", weight: 10, score: 92 },
    ],
    reasons: ["Strong communication coaching"],
  },
  {
    id: "m11", name: "Arun Kumar", title: "Senior Developer", company: "Amazon",
    domain: "Software Engineering", experience: 8,
    skills: ["Java", "System Design", "AWS", "Backend"],
    availability: "High", availabilitySlots: ["Mon 7-9 PM", "Wed 7-9 PM"],
    matchPercentage: 92.4, avgResponseHours: 4, rating: 4.9, sessions: 120, location: "Bengaluru, IN",
    bio: "Backend specialist helping students crack top tech interviews.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 96 },
      { factor: "Skills", weight: 25, score: 94 },
      { factor: "Career Goal", weight: 20, score: 90 },
      { factor: "Experience", weight: 15, score: 90 },
      { factor: "Availability", weight: 10, score: 92 },
    ],
    reasons: ["Perfect domain match", "High availability"],
  },
  {
    id: "m12", name: "Priya Sharma", title: "Software Engineer II", company: "Microsoft",
    domain: "Software Engineering", experience: 5,
    skills: ["C#", "React", "Azure", "DSA"],
    availability: "High", availabilitySlots: ["Tue 6-8 PM", "Thu 6-8 PM"],
    matchPercentage: 89.7, avgResponseHours: 5, rating: 4.8, sessions: 90, location: "Hyderabad, IN",
    bio: "Full stack engineer passionate about mentoring new grads.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 90 },
      { factor: "Skills", weight: 25, score: 88 },
      { factor: "Career Goal", weight: 20, score: 92 },
      { factor: "Experience", weight: 15, score: 85 },
      { factor: "Availability", weight: 10, score: 95 },
    ],
    reasons: ["Strong skills overlap"],
  },
  {
    id: "m13", name: "Rahul Kumar", title: "Frontend Lead", company: "Flipkart",
    domain: "Software Engineering", experience: 7,
    skills: ["JavaScript", "React", "Frontend System Design", "Performance"],
    availability: "Medium", availabilitySlots: ["Sat 10-12 AM"],
    matchPercentage: 86.3, avgResponseHours: 12, rating: 4.7, sessions: 75, location: "Bengaluru, IN",
    bio: "Focused on crafting scalable frontend architectures.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 88 },
      { factor: "Skills", weight: 25, score: 82 },
      { factor: "Career Goal", weight: 20, score: 85 },
      { factor: "Experience", weight: 15, score: 90 },
      { factor: "Availability", weight: 10, score: 86 },
    ],
    reasons: ["Great for frontend paths"],
  },
  {
    id: "m14", name: "Meena Raj", title: "Data Engineer", company: "Swiggy",
    domain: "Data Engineering", experience: 6,
    skills: ["Python", "SQL", "Spark", "Airflow"],
    availability: "Medium", availabilitySlots: ["Sun 4-6 PM"],
    matchPercentage: 84.1, avgResponseHours: 9, rating: 4.6, sessions: 60, location: "Bengaluru, IN",
    bio: "Helping students build robust data pipelines.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 84 },
      { factor: "Skills", weight: 25, score: 80 },
      { factor: "Career Goal", weight: 20, score: 88 },
      { factor: "Experience", weight: 15, score: 85 },
      { factor: "Availability", weight: 10, score: 83 },
    ],
    reasons: ["Good data domain overlap"],
  },
  {
    id: "m15", name: "Vijay Kumar", title: "Product Engineer", company: "Razorpay",
    domain: "Software Engineering", experience: 4,
    skills: ["Node.js", "TypeScript", "System Design"],
    availability: "Low", availabilitySlots: ["Fri 8-9 PM"],
    matchPercentage: 81.8, avgResponseHours: 24, rating: 4.5, sessions: 40, location: "Bengaluru, IN",
    bio: "Product mindset engineering for fast-paced startups.",
    breakdown: [
      { factor: "Career Domain", weight: 30, score: 82 },
      { factor: "Skills", weight: 25, score: 78 },
      { factor: "Career Goal", weight: 20, score: 80 },
      { factor: "Experience", weight: 15, score: 82 },
      { factor: "Availability", weight: 10, score: 86 },
    ],
    reasons: ["Startup perspective"],
  },
  {
    id: "m16", name: "Satoshi Nakamoto", title: "Blockchain Architect", company: "Web3 Foundation",
    domain: "Blockchain", experience: 10,
    skills: ["Solidity", "Web3", "Cryptography", "Smart Contracts"],
    availability: "Medium", availabilitySlots: ["Mon 8-10 PM"],
    matchPercentage: 90.0, avgResponseHours: 12, rating: 4.8, sessions: 25, location: "Remote",
    bio: "Pioneering decentralized applications and mentoring blockchain enthusiasts.",
    breakdown: [],
    reasons: ["Expert in Web3"],
  },
  {
    id: "m17", name: "Elena Gilbert", title: "Lead Game Developer", company: "Epic Games",
    domain: "Game Development", experience: 8,
    skills: ["Unity", "C#", "3D Modeling", "Unreal Engine"],
    availability: "High", availabilitySlots: ["Wed 6-8 PM", "Sat 2-4 PM"],
    matchPercentage: 88.5, avgResponseHours: 5, rating: 4.9, sessions: 42, location: "Seattle, WA",
    bio: "Passionate about creating immersive gaming experiences.",
    breakdown: [],
    reasons: ["Game dev veteran"],
  },
  {
    id: "m18", name: "Alan Turing", title: "Principal Data Scientist", company: "OpenAI",
    domain: "Data Science", experience: 15,
    skills: ["R", "Pandas", "Scikit-Learn", "Deep Learning"],
    availability: "Low", availabilitySlots: ["Fri 5-6 PM"],
    matchPercentage: 95.0, avgResponseHours: 24, rating: 5.0, sessions: 110, location: "San Francisco, CA",
    bio: "Decades of experience in statistical modeling and AI.",
    breakdown: [],
    reasons: ["Deep AI knowledge"],
  },
  {
    id: "m19", name: "Grace Hopper", title: "Senior Mobile Engineer", company: "Apple",
    domain: "Mobile Development", experience: 12,
    skills: ["Swift", "iOS", "Kotlin", "Android", "Flutter"],
    availability: "Medium", availabilitySlots: ["Tue 7-9 PM"],
    matchPercentage: 82.0, avgResponseHours: 8, rating: 4.7, sessions: 85, location: "Cupertino, CA",
    bio: "Building robust mobile apps for millions of users.",
    breakdown: [],
    reasons: ["Mobile expert"],
  },
  {
    id: "m20", name: "Nikola Tesla", title: "Hardware Systems Engineer", company: "Tesla",
    domain: "Hardware Engineering", experience: 14,
    skills: ["VHDL", "Verilog", "Embedded Systems", "C++"],
    availability: "High", availabilitySlots: ["Thu 6-9 PM", "Sun 10-12 AM"],
    matchPercentage: 79.5, avgResponseHours: 4, rating: 4.6, sessions: 55, location: "Austin, TX",
    bio: "Bridging the gap between software and physical hardware.",
    breakdown: [],
    reasons: ["Hardware specialization"],
  },
  {
    id: "m21", name: "John Doe", title: "Marketing Director", company: "HubSpot",
    domain: "Marketing", experience: 10, email: "johndoe@gmail.com",
    skills: ["SEO", "Content Strategy", "Growth Marketing"],
    availability: "High", availabilitySlots: ["Mon 5-7 PM"],
    matchPercentage: 85.0, avgResponseHours: 6, rating: 4.7, sessions: 40, location: "New York, NY",
    bio: "Expert in growth marketing and content strategy.",
    breakdown: [],
    reasons: ["Marketing specialization"],
  },
  {
    id: "m22", name: "Jane Smith", title: "CFO", company: "Stripe",
    domain: "Finance", experience: 15, email: "janesmith@gmail.com",
    skills: ["Financial Modeling", "Accounting", "Corporate Finance"],
    availability: "Medium", availabilitySlots: ["Tue 6-8 PM"],
    matchPercentage: 91.0, avgResponseHours: 10, rating: 4.9, sessions: 65, location: "San Francisco, CA",
    bio: "Experienced finance leader for scaling startups.",
    breakdown: [],
    reasons: ["Finance specialization"],
  },
  {
    id: "m23", name: "Bob Johnson", title: "HealthTech Architect", company: "Cerner",
    domain: "Healthcare Tech", experience: 12, email: "bobjohnson@gmail.com",
    skills: ["EHR", "Compliance", "HIPAA", "HL7"],
    availability: "Low", availabilitySlots: ["Wed 7-8 PM"],
    matchPercentage: 78.0, avgResponseHours: 20, rating: 4.5, sessions: 20, location: "Boston, MA",
    bio: "Bridging healthcare and technology.",
    breakdown: [],
    reasons: ["Healthcare tech specialization"],
  },
  {
    id: "m24", name: "Alice Brown", title: "Senior AI Researcher", company: "DeepMind",
    domain: "AI / Machine Learning", experience: 8, email: "alicebrown@gmail.com",
    skills: ["NLP", "TensorFlow", "PyTorch", "Computer Vision"],
    availability: "High", availabilitySlots: ["Thu 5-8 PM"],
    matchPercentage: 89.0, avgResponseHours: 4, rating: 4.8, sessions: 80, location: "London, UK",
    bio: "Pushing the boundaries of AI.",
    breakdown: [],
    reasons: ["AI specialization"],
  },
  {
    id: "m25", name: "Charlie Davis", title: "DevOps Lead", company: "GitLab",
    domain: "Cloud & DevOps", experience: 9, email: "charliedavis@gmail.com",
    skills: ["Docker", "Kubernetes", "CI/CD", "Terraform"],
    availability: "Medium", availabilitySlots: ["Fri 6-8 PM"],
    matchPercentage: 82.0, avgResponseHours: 12, rating: 4.6, sessions: 50, location: "Austin, TX",
    bio: "Automating all the things.",
    breakdown: [],
    reasons: ["DevOps specialization"],
  },
];

export const students: Student[] = [
  { id: "s1", name: "Pavithra N", email: "pavithra@campus.edu", college: "PSG Tech", year: "Final Year", domain: "Software Engineering", careerGoal: "Backend Engineer at a product company", skills: ["Java", "Spring Boot", "React", "SQL"], progress: 68, mentorId: "m1", status: "Active", joined: "2026-01-12" },
  { id: "s2", name: "Arjun Kapoor", email: "arjun@campus.edu", college: "VIT Vellore", year: "Third Year", domain: "AI / Machine Learning", careerGoal: "ML Engineer", skills: ["Python", "PyTorch"], progress: 42, mentorId: "m3", status: "Active", joined: "2026-02-02" },
  { id: "s3", name: "Meera Iyer", email: "meera@campus.edu", college: "NIT Trichy", year: "Final Year", domain: "Software Engineering", careerGoal: "Frontend Engineer", skills: ["React", "TypeScript"], progress: 81, mentorId: "m6", status: "Active", joined: "2025-11-20" },
  { id: "s4", name: "Kwame Mensah", email: "kwame@campus.edu", college: "University of Ghana", year: "Second Year", domain: "Cloud & DevOps", careerGoal: "Cloud Engineer", skills: ["Linux", "AWS"], progress: 24, mentorId: "m5", status: "Pending", joined: "2026-03-04" },
  { id: "s5", name: "Sofia Alvarez", email: "sofia@campus.edu", college: "UNAM", year: "Final Year", domain: "Design", careerGoal: "Product Designer", skills: ["Figma", "Research"], progress: 55, mentorId: "m8", status: "Active", joined: "2026-01-28" },
  { id: "s6", name: "Liam O'Brien", email: "liam@campus.edu", college: "Trinity College", year: "Third Year", domain: "Product Management", careerGoal: "Associate PM", skills: ["Analytics", "SQL"], progress: 37, mentorId: "m4", status: "Active", joined: "2026-02-14" },
  { id: "s7", name: "Zara Khan", email: "zara@campus.edu", college: "IIT Delhi", year: "Final Year", domain: "Cybersecurity", careerGoal: "Security Analyst", skills: ["Networking", "Python"], progress: 91, mentorId: "m7", status: "Completed", joined: "2025-09-09" },
  { id: "s8", name: "Noah Schmidt", email: "noah@campus.edu", college: "TU Munich", year: "Masters", domain: "Software Engineering", careerGoal: "Platform Engineer", skills: ["Go", "Kubernetes"], progress: 63, mentorId: "m9", status: "Active", joined: "2025-12-05" },
  { id: "s9", name: "Ifeoma Nwosu", email: "ifeoma@campus.edu", college: "Covenant University", year: "Third Year", domain: "Business & Consulting", careerGoal: "Business Analyst", skills: ["Excel", "SQL"], progress: 48, mentorId: "m10", status: "Active", joined: "2026-02-22" },
  { id: "s10", name: "Haruto Sato", email: "haruto@campus.edu", college: "Kyoto University", year: "Final Year", domain: "Software Engineering", careerGoal: "Full-stack Engineer", skills: ["Node", "React"], progress: 72, mentorId: "m2", status: "Active", joined: "2025-10-30" },
  { id: "s11", name: "Karthik Raja", email: "karthik@campus.edu", college: "Anna University", year: "Third Year", domain: "Software Engineering", careerGoal: "Backend Engineer", skills: ["Java", "DSA"], progress: 0, mentorId: "", status: "Pending", joined: "2026-08-20" },
  { id: "s12", name: "Alice Wonderland", email: "alice@campus.edu", college: "MIT", year: "Second Year", domain: "Blockchain", careerGoal: "Smart Contract Developer", skills: ["Solidity", "JavaScript"], progress: 15, mentorId: "m16", status: "Active", joined: "2026-09-01" },
  { id: "s13", name: "Bob Builder", email: "bob@campus.edu", college: "Stanford", year: "First Year", domain: "Game Development", careerGoal: "Game Designer", skills: ["Unity", "C#"], progress: 5, mentorId: "m17", status: "Pending", joined: "2026-09-10" },
  { id: "s14", name: "Charlie Brown", email: "charlie@campus.edu", college: "Harvard", year: "Final Year", domain: "Data Science", careerGoal: "Data Analyst", skills: ["Python", "SQL", "R"], progress: 40, mentorId: "m18", status: "Active", joined: "2026-05-15" },
  { id: "s15", name: "Diana Prince", email: "diana@campus.edu", college: "Oxford", year: "Third Year", domain: "Mobile Development", careerGoal: "iOS Developer", skills: ["Swift", "React Native"], progress: 60, mentorId: "m19", status: "Active", joined: "2026-03-22" },
  { id: "s16", name: "Evan Hansen", email: "evan@campus.edu", college: "Caltech", year: "Masters", domain: "Hardware Engineering", careerGoal: "Firmware Engineer", skills: ["C", "Arduino", "IoT"], progress: 25, mentorId: "m20", status: "Pending", joined: "2026-07-11" },
  { id: "s17", name: "Liam Smith", email: "student17@gmail.com", college: "NYU", year: "Third Year", domain: "Marketing", careerGoal: "Marketing Manager", skills: ["SEO", "Google Analytics"], progress: 10, mentorId: "m21", status: "Active", joined: "2026-09-12" },
  { id: "s18", name: "Emma Johnson", email: "student18@gmail.com", college: "Wharton", year: "Final Year", domain: "Finance", careerGoal: "Investment Banker", skills: ["Accounting", "Excel"], progress: 80, mentorId: "m22", status: "Active", joined: "2026-08-15" },
  { id: "s19", name: "Oliver Williams", email: "student19@gmail.com", college: "Johns Hopkins", year: "Masters", domain: "Healthcare Tech", careerGoal: "Health Informatics Specialist", skills: ["EHR", "Data Analysis"], progress: 45, mentorId: "m23", status: "Active", joined: "2026-07-20" },
  { id: "s20", name: "Ava Brown", email: "student20@gmail.com", college: "Stanford", year: "Second Year", domain: "AI / Machine Learning", careerGoal: "AI Engineer", skills: ["TensorFlow", "Python"], progress: 30, mentorId: "m24", status: "Active", joined: "2026-06-10" },
  { id: "s21", name: "William Jones", email: "student21@gmail.com", college: "MIT", year: "Third Year", domain: "Cloud & DevOps", careerGoal: "DevOps Engineer", skills: ["Docker", "Linux"], progress: 55, mentorId: "m25", status: "Active", joined: "2026-05-05" },
  { id: "s22", name: "Sophia Garcia", email: "student22@gmail.com", college: "CMU", year: "Final Year", domain: "Software Engineering", careerGoal: "Software Engineer", skills: ["C++", "Algorithms"], progress: 90, mentorId: "m1", status: "Active", joined: "2026-04-18" },
  { id: "s23", name: "James Martinez", email: "student23@gmail.com", college: "RISD", year: "Second Year", domain: "Design", careerGoal: "UX Designer", skills: ["UI/UX", "Figma"], progress: 20, mentorId: "m8", status: "Pending", joined: "2026-03-25" },
  { id: "s24", name: "Isabella Rodriguez", email: "student24@gmail.com", college: "UC Berkeley", year: "Third Year", domain: "Mobile Development", careerGoal: "Mobile App Developer", skills: ["React Native", "JavaScript"], progress: 65, mentorId: "m19", status: "Active", joined: "2026-02-14" },
  { id: "s25", name: "Benjamin Hernandez", email: "student25@gmail.com", college: "Cornell", year: "Final Year", domain: "Blockchain", careerGoal: "Blockchain Developer", skills: ["Solidity", "Cryptography"], progress: 75, mentorId: "m16", status: "Active", joined: "2026-01-30" },
  { id: "s26", name: "Mia Lopez", email: "student26@gmail.com", college: "USC", year: "First Year", domain: "Game Development", careerGoal: "Game Developer", skills: ["Blender", "Unity"], progress: 5, mentorId: "m17", status: "Pending", joined: "2026-09-25" },
];

export const currentStudent = students[0]!;
export const currentMentor = mentors[0]!;

export const sessions: Session[] = [
  { id: "se1", mentorId: "m1", studentId: "s1", topic: "System Design: URL Shortener", date: "2026-08-19", time: "18:30", duration: "45 min", status: "Upcoming" },
  { id: "se2", mentorId: "m1", studentId: "s1", topic: "Resume Review Round 2", date: "2026-08-23", time: "19:00", duration: "30 min", status: "Upcoming" },
  { id: "se3", mentorId: "m1", studentId: "s1", topic: "Career Goal Definition", date: "2026-07-28", time: "18:00", duration: "60 min", status: "Completed", notes: "Defined 6-month backend roadmap." },
  { id: "se4", mentorId: "m1", studentId: "s1", topic: "DSA: Graphs deep dive", date: "2026-07-14", time: "20:00", duration: "45 min", status: "Completed", notes: "Practice 15 graph problems." },
  { id: "se5", mentorId: "m1", studentId: "s1", topic: "Intro & Expectations", date: "2026-06-30", time: "18:30", duration: "30 min", status: "Completed" },
  { id: "se6", mentorId: "m1", studentId: "s1", topic: "LinkedIn Optimisation", date: "2026-07-05", time: "17:00", duration: "30 min", status: "Cancelled" },
  { id: "se7", mentorId: "m6", studentId: "s3", topic: "Portfolio Review", date: "2026-08-20", time: "19:30", duration: "45 min", status: "Upcoming" },
  { id: "se8", mentorId: "m3", studentId: "s2", topic: "ML Project Feedback", date: "2026-08-21", time: "18:00", duration: "60 min", status: "Upcoming" },
];

export const interviews: Interview[] = [
  { id: "i1", mentorId: "m1", type: "Technical", role: "Backend Engineer Intern", date: "2026-08-18", time: "19:00", duration: "45 min", status: "Upcoming" },
  { id: "i2", mentorId: "m2", type: "HR", role: "Software Engineer", date: "2026-08-26", time: "20:00", duration: "30 min", status: "Upcoming" },
  {
    id: "i3", mentorId: "m1", type: "Mixed", role: "Backend Engineer", date: "2026-07-30", time: "18:30", duration: "60 min", status: "Completed",
    score: 82,
    scores: [
      { label: "Technical Knowledge", value: 85 },
      { label: "Communication", value: 78 },
      { label: "Confidence", value: 74 },
      { label: "Problem Solving", value: 88 },
      { label: "Professionalism", value: 90 },
    ],
    feedback: "Strong fundamentals and clean problem decomposition. Slow down when explaining trade-offs; interviewers value clarity over speed.",
    suggestions: ["Practice explaining time complexity out loud", "Prepare 3 STAR stories", "Revise database indexing"],
  },
  {
    id: "i4", mentorId: "m9", type: "Behavioral", role: "Graduate Engineer", date: "2026-07-08", time: "17:30", duration: "30 min", status: "Completed",
    score: 74,
    scores: [
      { label: "Technical Knowledge", value: 70 },
      { label: "Communication", value: 76 },
      { label: "Confidence", value: 68 },
      { label: "Problem Solving", value: 75 },
      { label: "Professionalism", value: 82 },
    ],
    feedback: "Good structure, but answers ran long. Tighten stories to 2 minutes.",
    suggestions: ["Use STAR consistently", "Record yourself answering 5 questions"],
  },
];

export const conversations: Conversation[] = [
  {
    id: "c1", mentorId: "m1", lastMessage: "Shared the system design checklist — review before Wednesday.", lastAt: "2h ago", unread: 2, avgResponse: "6h",
    messages: [
      { id: "cm1", from: "them", text: "Hi Pavithra! How did the graph problems go this week?", at: "Mon 09:12" },
      { id: "cm2", from: "me", text: "Finished 12 of 15. Union-find still feels shaky.", at: "Mon 10:04" },
      { id: "cm3", from: "them", text: "That's normal. Let's cover it live on Wednesday.", at: "Mon 15:40" },
      { id: "cm4", from: "them", text: "Shared the system design checklist — review before Wednesday.", at: "Tue 08:22", attachment: "system-design-checklist.pdf" },
    ],
  },
  {
    id: "c2", mentorId: "m2", lastMessage: "Your resume bullets look much stronger now.", lastAt: "1d ago", unread: 0, avgResponse: "14h",
    messages: [
      { id: "cm5", from: "me", text: "Updated the resume with metrics as you suggested.", at: "Sun 11:00", attachment: "pavithra-resume-v3.pdf" },
      { id: "cm6", from: "them", text: "Your resume bullets look much stronger now.", at: "Sun 21:30" },
    ],
  },
  {
    id: "c3", mentorId: "m6", lastMessage: "Great job on the portfolio refresh!", lastAt: "4d ago", unread: 0, avgResponse: "8h",
    messages: [
      { id: "cm7", from: "them", text: "Great job on the portfolio refresh!", at: "Thu 12:10" },
    ],
  },
];

export const milestones: Milestone[] = [
  { id: "j1", title: "Registration", description: "Account created on CareerBridge", status: "Completed", date: "12 Jan 2026" },
  { id: "j2", title: "Profile Completed", description: "Skills, goals and education added", status: "Completed", date: "14 Jan 2026" },
  { id: "j3", title: "Mentor Assigned", description: "Matched with Ananya Rao (92%)", status: "Completed", date: "18 Jan 2026" },
  { id: "j4", title: "First Session", description: "Intro & expectations call", status: "Completed", date: "30 Jun 2026" },
  { id: "j5", title: "Resume Reviewed", description: "Two rounds of resume feedback", status: "Completed", date: "12 Jul 2026" },
  { id: "j6", title: "Career Goal Defined", description: "6-month backend engineering roadmap", status: "Completed", date: "28 Jul 2026" },
  { id: "j7", title: "Mock Interview Completed", description: "Mixed interview scored 82/100", status: "In Progress" },
  { id: "j8", title: "Final Mentor Evaluation", description: "Mentor submits closing assessment", status: "Pending" },
  { id: "j9", title: "Mentorship Completed", description: "Program wrap-up session", status: "Pending" },
  { id: "j10", title: "Certificate Generated", description: "Downloadable completion certificate", status: "Pending" },
];

export const resources: Resource[] = [
  { id: "r1", title: "The 45-Minute Interview Playbook", category: "Interview", type: "Guide", minutes: 18, description: "Structure, signals and recovery tactics for technical rounds." },
  { id: "r2", title: "STAR Story Bank Template", category: "Interview", type: "Template", minutes: 10, description: "Build 8 reusable behavioral stories." },
  { id: "r3", title: "One-Page Resume Framework", category: "Resume", type: "Template", minutes: 12, description: "Metric-driven bullets that survive ATS screening." },
  { id: "r4", title: "Resume Red Flags Checklist", category: "Resume", type: "Checklist", minutes: 6, description: "24 issues recruiters reject on sight." },
  { id: "r5", title: "LinkedIn Profile Teardown", category: "LinkedIn", type: "Video", minutes: 22, description: "Headline, About and featured sections that convert." },
  { id: "r6", title: "Cold Outreach That Gets Replies", category: "LinkedIn", type: "Guide", minutes: 9, description: "Templates for referrals and informational chats." },
  { id: "r7", title: "DSA 60-Day Roadmap", category: "Coding", type: "Guide", minutes: 25, description: "Topic order, problem sets and revision cadence." },
  { id: "r8", title: "System Design Primer", category: "Coding", type: "Guide", minutes: 30, description: "Caching, sharding and consistency explained simply." },
  { id: "r9", title: "From Notebooks to Production ML", category: "AI/ML", type: "Guide", minutes: 20, description: "What hiring managers expect beyond model accuracy." },
  { id: "r10", title: "ML Interview Question Bank", category: "AI/ML", type: "Checklist", minutes: 15, description: "80 questions across stats, ML and MLOps." },
  { id: "r11", title: "Negotiating Your First Offer", category: "Career Development", type: "Video", minutes: 17, description: "Scripts for compensation conversations." },
  { id: "r12", title: "90-Day Onboarding Plan", category: "Career Development", type: "Template", minutes: 11, description: "Make an impact in your first quarter." },
];

export const feedbackEntries: FeedbackEntry[] = [
  { id: "f1", studentId: "s1", mentorId: "m1", sessionTopic: "Career Goal Definition", mentorRating: 5, sessionRating: 5, comment: "Extremely structured and practical guidance.", date: "28 Jul 2026" },
  { id: "f2", studentId: "s1", mentorId: "m1", sessionTopic: "DSA: Graphs deep dive", mentorRating: 4, sessionRating: 5, comment: "Loved the whiteboard walkthrough.", date: "14 Jul 2026" },
  { id: "f3", studentId: "s3", mentorId: "m6", sessionTopic: "Portfolio Review", mentorRating: 5, sessionRating: 4, comment: "Direct feedback, immediately actionable.", date: "02 Aug 2026" },
];

export const responseTimeTrend = [
  { month: "Mar", hours: 22 },
  { month: "Apr", hours: 18 },
  { month: "May", hours: 15 },
  { month: "Jun", hours: 11 },
  { month: "Jul", hours: 8 },
  { month: "Aug", hours: 6 },
];

export const responseDistribution = [
  { bucket: "Fast (<12h)", value: 62 },
  { bucket: "Moderate (12-48h)", value: 28 },
  { bucket: "Delayed (>48h)", value: 10 },
];

export const platformGrowth = [
  { month: "Mar", students: 180, mentors: 42 },
  { month: "Apr", students: 240, mentors: 55 },
  { month: "May", students: 320, mentors: 68 },
  { month: "Jun", students: 410, mentors: 80 },
  { month: "Jul", students: 505, mentors: 94 },
  { month: "Aug", students: 612, mentors: 110 },
];

export const domainSplit = [
  { domain: "Software", value: 44 },
  { domain: "AI/ML", value: 21 },
  { domain: "Product", value: 13 },
  { domain: "Cloud", value: 12 },
  { domain: "Design", value: 10 },
];

export const domains = [...new Set(mentors.map((m) => m.domain))];
export const allSkills = [...new Set(mentors.flatMap((m) => m.skills))].sort();

export const getMentor = (id: string) => mentors.find((m) => m.id === id);
export const getStudent = (id: string) => students.find((s) => s.id === id);
