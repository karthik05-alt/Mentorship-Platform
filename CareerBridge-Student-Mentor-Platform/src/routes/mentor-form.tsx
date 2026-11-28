import { createFileRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { addMentor } from "@/data/db";
import { DOMAIN_SKILLS_MAP } from "@/data/domainMap";
import { Globe, Lock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/mentor-form")({
  component: MentorFormPage,
});

const COUNTRIES = [
  { code: "US", name: "United States", dial: "+1" },
  { code: "GB", name: "United Kingdom", dial: "+44" },
  { code: "IN", name: "India", dial: "+91" },
  { code: "CA", name: "Canada", dial: "+1" },
  { code: "AU", name: "Australia", dial: "+61" },
  { code: "FR", name: "France", dial: "+33" },
  { code: "DE", name: "Germany", dial: "+49" },
  { code: "ES", name: "Spain", dial: "+34" },
  { code: "NG", name: "Nigeria", dial: "+234" },
  { code: "BR", name: "Brazil", dial: "+55" },
  { code: "ZA", name: "South Africa", dial: "+27" },
  { code: "AE", name: "United Arab Emirates", dial: "+971" },
  { code: "SG", name: "Singapore", dial: "+65" },
  { code: "other", name: "Other / Enter manually", dial: "" }
];

const INDUSTRIES = [
  "Information Technology", "Software", "Artificial Intelligence", "Machine Learning", 
  "Data Science", "Cybersecurity", "Cloud Computing", "Telecommunications", "Finance / Banking", 
  "Healthcare", "Education", "E-commerce", "Retail", "Manufacturing", "Automotive", "Aerospace", 
  "Construction", "Engineering", "Energy", "Government", "Consulting", "Media & Entertainment", 
  "Gaming", "Marketing & Advertising", "Logistics & Transportation", "Real Estate", "Biotechnology", 
  "Pharmaceuticals", "Research", "Non-Profit / NGO", "Startup", "Other"
];

const FUNCTIONAL_AREAS = [
  "Software Development", "Web Development", "Mobile Development", "Frontend Development", "Backend Development", 
  "Full Stack Development", "AI / Machine Learning", "Data Science", "Data Analytics", "Data Engineering", 
  "Cloud Computing", "DevOps", "Cybersecurity", "Network Engineering", "Database Administration", "UI/UX Design", 
  "Product Management", "Project Management", "Business Analysis", "Quality Assurance / Testing", 
  "Research & Development", "Technical Consulting", "Engineering", "Mechanical Design", "Electrical Engineering", 
  "Electronics", "Sales", "Marketing", "Human Resources", "Finance", "Operations", "Entrepreneurship", "Other"
];

const CAREER_DOMAINS = [
  "Artificial Intelligence", "Machine Learning", "Data Science", "Data Analytics", "Software Engineering", 
  "Web Development", "Mobile Development", "Cloud Computing", "DevOps", "Cybersecurity", "Networking", 
  "Data Engineering", "Database", "UI/UX Design", "Product Management", "Blockchain / Web3", 
  "Internet of Things (IoT)", "Robotics", "Computer Vision", "Natural Language Processing", "Embedded Systems", 
  "Game Development", "Electronics", "Electrical Engineering", "Mechanical Engineering", "Mechanical Design", 
  "Civil Engineering", "Aerospace Engineering", "Biotechnology", "Business / Management", "Finance", 
  "Marketing", "Research", "Entrepreneurship", "Other"
];

const SKILL_CATEGORIES = [
  { category: "Programming", skills: ["C", "C++", "C#", "Java", "Python", "JavaScript", "TypeScript", "Go", "Rust", "PHP", "Ruby", "Kotlin", "Swift"] },
  { category: "Web Development", skills: ["HTML", "CSS", "React", "Angular", "Vue.js", "Node.js", "Express.js", "Next.js", "Spring Boot", "Django", "Flask", "FastAPI"] },
  { category: "Database", skills: ["MySQL", "PostgreSQL", "MongoDB", "Oracle", "SQL Server", "Redis", "Firebase"] },
  { category: "AI / Data", skills: ["Machine Learning", "Deep Learning", "Data Science", "Data Analytics", "Data Engineering", "Natural Language Processing", "Computer Vision", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "OpenCV"] },
  { category: "Cloud / DevOps", skills: ["AWS", "Microsoft Azure", "Google Cloud", "Docker", "Kubernetes", "Jenkins", "GitHub Actions", "CI/CD", "Terraform"] },
  { category: "Cybersecurity", skills: ["Network Security", "Ethical Hacking", "Penetration Testing", "Cryptography", "Security Analysis", "Linux Security"] },
  { category: "Software / Tools", skills: ["Git", "GitHub", "GitLab", "REST API", "GraphQL", "Microservices", "Linux", "Agile", "Scrum"] },
  { category: "Engineering", skills: ["AutoCAD", "SolidWorks", "CATIA", "MATLAB", "3D Modeling", "Embedded Systems", "Arduino", "Raspberry Pi", "IoT", "Robotics"] },
  { category: "Design / Business", skills: ["UI Design", "UX Design", "Figma", "Product Management", "Business Analysis", "Project Management", "Communication", "Leadership"] },
];

// DOMAIN_SKILLS_MAP is imported from @/data/domainMap

const CAREER_GOALS = [
  "AI Engineer", "Machine Learning Engineer", "Data Scientist", "Data Analyst", "Data Engineer", 
  "Software Developer", "Software Engineer", "Full Stack Developer", "Frontend Developer", "Backend Developer", 
  "Web Developer", "Mobile App Developer", "Android Developer", "iOS Developer", "Cloud Engineer", "Cloud Architect", 
  "DevOps Engineer", "Site Reliability Engineer", "Cybersecurity Analyst", "Cybersecurity Engineer", "Ethical Hacker", 
  "Security Engineer", "Network Engineer", "Database Administrator", "UI/UX Designer", "UX Researcher", 
  "Product Manager", "Project Manager", "Business Analyst", "Game Developer", "Blockchain Developer", 
  "Embedded Systems Engineer", "IoT Engineer", "Robotics Engineer", "Computer Vision Engineer", "NLP Engineer", 
  "Research Scientist", "Mechanical Design Engineer", "Civil Engineer", "Electrical Engineer", "Electronics Engineer", 
  "Entrepreneur", "Consultant", "Research / Higher Studies", "Other"
];

const LANGUAGES = ["English", "French", "Spanish", "Hindi", "Tamil", "Telugu", "Malayalam", "Kannada", "German", "Arabic", "Other"];
const STUDENT_LEVELS = ["School Student", "Diploma Student", "Undergraduate / UG", "Postgraduate / PG", "Master's Student", "Ph.D / Research Student", "Fresh Graduate", "Working Professional", "Career Switcher", "Any"];
const MENTORING_FORMATS = ["Video Call", "Audio Call", "Chat / Messaging", "Email", "In-Person", "Hybrid", "Flexible"];
const AVAILABILITY = ["Weekday Morning", "Weekday Afternoon", "Weekday Evening", "Weekend Morning", "Weekend Afternoon", "Weekend Evening", "Flexible"];

const translations = {
  English: {
    formTitle: "CareerBridge Mentor Application",
    formSubtitle: "Select your language preference above",
    stepInfo: "Step 1 of 1 | Mentor Application",
    secured: "Secured",
    sections: {
      s1: "Step 1 — Personal Information",
      s2: "Step 2 — Professional Information",
      s3: "Step 3 — Skills & Expertise ⭐",
      s4: "Step 4 — Career Goals You Can Support ⭐",
      s5: "Step 5 — Mentorship Preferences",
      s6: "Step 6 — About You",
    }
  },
  Français: {
    formTitle: "Candidature de Mentor CareerBridge",
    formSubtitle: "Sélectionnez votre langue ci-dessus",
    stepInfo: "Étape 1 sur 1 | Candidature de Mentor",
    secured: "Sécurisé",
    sections: {
      s1: "Étape 1 — Informations Personnelles",
      s2: "Étape 2 — Informations Professionnelles",
      s3: "Étape 3 — Compétences et Expertise ⭐",
      s4: "Étape 4 — Objectifs de carrière soutenus ⭐",
      s5: "Étape 5 — Préférences de Mentorat",
      s6: "Étape 6 — À Propos de Vous",
    }
  },
  Español: {
    formTitle: "Solicitud de Mentor CareerBridge",
    formSubtitle: "Seleccione su preferencia de idioma",
    stepInfo: "Paso 1 de 1 | Solicitud de Mentor",
    secured: "Seguro",
    sections: {
      s1: "Paso 1 — Información Personal",
      s2: "Paso 2 — Información Profesional",
      s3: "Paso 3 — Habilidades y Experiencia ⭐",
      s4: "Paso 4 — Metas que Puedes Apoyar ⭐",
      s5: "Paso 5 — Preferencias de Mentoría",
      s6: "Paso 6 — Sobre Ti",
    }
  }
};

function MentorFormPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { language?: string };
  const [lang, setLang] = useState<"English" | "Français" | "Español">("English");
  const t = translations[lang];

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    country: "",
    customCountry: "",
    city: "",
    linkedin: "",
    jobTitle: "",
    company: "",
    yearsExp: "",
    industry: "",
    customIndustry: "",
    functionalArea: "",
    customFunctionalArea: "",
    primaryDomain: "",
    customPrimaryDomain: "",
    hasSecondaryDomain: "no",
    secondaryDomain: "",
    customSecondaryDomain: "",
    techSkills: [] as string[],
    customSkills: [] as string[],
    secondarySkills: [] as string[],
    customSecondarySkills: [] as string[],
    expertise: "Intermediate",
    careerGoals: [] as string[],
    customCareerGoals: [] as string[],
    mentorType: [] as string[],
    languages: [] as string[],
    customLanguages: [] as string[],
    studentLevels: [] as string[],
    formats: [] as string[],
    availability: [] as string[],
    studentsCount: "1",
    aboutYou: "",
    whyMentor: "",
    expectations: "",
    portfolio: "",
    resume: ""
  });

  const [skillSearch, setSkillSearch] = useState("");
  const [customSkillInput, setCustomSkillInput] = useState("");
  
  const [secSkillSearch, setSecSkillSearch] = useState("");
  const [customSecSkillInput, setCustomSecSkillInput] = useState("");
  
  const [customGoalInput, setCustomGoalInput] = useState("");
  const [customLangInput, setCustomLangInput] = useState("");

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCheckboxChange = (field: string, value: string, checked: boolean) => {
    setFormData(prev => {
      const current = (prev as any)[field] as string[];
      const updated = checked ? [...current, value] : current.filter(item => item !== value);
      return { ...prev, [field]: updated };
    });
  };

  useEffect(() => {
    if (state?.language && ["English", "Français", "Español"].includes(state.language)) {
      setLang(state.language as any);
    }
  }, [state]);

  // When secondary domain changes, clear secondary skills
  useEffect(() => {
    handleInputChange("secondarySkills", []);
    handleInputChange("customSecondarySkills", []);
    if (formData.hasSecondaryDomain === "no") {
      handleInputChange("secondaryDomain", "");
      handleInputChange("customSecondaryDomain", "");
    }
  }, [formData.secondaryDomain, formData.hasSecondaryDomain]);

  const selectedCountryObj = COUNTRIES.find(c => c.name === formData.country);
  const countryDialCode = selectedCountryObj?.dial || "";

  const addCustomSkill = () => {
    if (customSkillInput.trim() && !formData.customSkills.includes(customSkillInput.trim())) {
      setFormData(prev => ({ ...prev, customSkills: [...prev.customSkills, customSkillInput.trim()] }));
      setCustomSkillInput("");
    }
  };
  
  const addCustomSecSkill = () => {
    if (customSecSkillInput.trim() && !formData.customSecondarySkills.includes(customSecSkillInput.trim())) {
      setFormData(prev => ({ ...prev, customSecondarySkills: [...prev.customSecondarySkills, customSecSkillInput.trim()] }));
      setCustomSecSkillInput("");
    }
  };
  
  const addCustomGoal = () => {
    if (customGoalInput.trim() && !formData.customCareerGoals.includes(customGoalInput.trim())) {
      setFormData(prev => ({ ...prev, customCareerGoals: [...prev.customCareerGoals, customGoalInput.trim()] }));
      setCustomGoalInput("");
    }
  };
  
  const addCustomLang = () => {
    if (customLangInput.trim() && !formData.customLanguages.includes(customLangInput.trim())) {
      setFormData(prev => ({ ...prev, customLanguages: [...prev.customLanguages, customLangInput.trim()] }));
      setCustomLangInput("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password || !formData.country || !formData.jobTitle || !formData.company || !formData.yearsExp || !formData.industry || !formData.functionalArea) {
      toast.error("Please fill in all required fields.");
      return;
    }
    
    if (formData.techSkills.length === 0 && formData.customSkills.length === 0) {
      toast.error("Please select at least one skill.");
      return;
    }
    
    if (!formData.primaryDomain) {
      toast.error("Please select a primary domain.");
      return;
    }

    if (formData.careerGoals.length === 0 && formData.customCareerGoals.length === 0) {
      toast.error("Please select at least one career goal.");
      return;
    }

    const finalCountry = formData.country === "Other / Enter manually" ? formData.customCountry : formData.country;
    const finalIndustry = formData.industry === "Other" ? formData.customIndustry : formData.industry;
    const finalFunctionalArea = formData.functionalArea === "Other" ? formData.customFunctionalArea : formData.functionalArea;
    const finalPrimaryDomain = formData.primaryDomain === "Other" ? formData.customPrimaryDomain : formData.primaryDomain;
    
    let finalSecDomain = "";
    if (formData.hasSecondaryDomain === "yes") {
        finalSecDomain = formData.secondaryDomain === "Other" ? formData.customSecondaryDomain : formData.secondaryDomain;
    }

    const allSkills = [...formData.techSkills, ...formData.customSkills];
    const allSecSkills = formData.hasSecondaryDomain === "yes" ? [...formData.secondarySkills, ...formData.customSecondarySkills] : [];
    const allGoals = [...formData.careerGoals, ...formData.customCareerGoals];
    const allLangs = [...formData.languages, ...formData.customLanguages];

    try {
      const mentorPayload = {
        id: "m_new_" + Date.now(),
        name: (formData.firstName + " " + formData.lastName).trim(),
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: countryDialCode ? (countryDialCode + " " + formData.phone) : formData.phone,
        country: finalCountry,
        city: formData.city,
        title: formData.jobTitle,
        jobTitle: formData.jobTitle,
        company: formData.company,
        industry: finalIndustry,
        functionalArea: finalFunctionalArea,
        domain: finalPrimaryDomain,
        primaryDomain: finalPrimaryDomain,
        secondaryDomain: finalSecDomain,
        experience: formData.yearsExp,
        skills: allSkills,
        secondarySkills: allSecSkills,
        expertiseLevel: formData.expertise,
        supportedCareerGoals: allGoals,
        mentorshipTypes: formData.mentorType,
        languages: allLangs,
        preferredStudentLevels: formData.studentLevels,
        mentoringFormats: formData.formats,
        detailedAvailability: formData.availability,
        studentCapacity: parseInt(formData.studentsCount) || 1,
        currentMenteeCount: 0,
        rating: 5.0,
        averageRating: 5.0,
        ratingCount: 0,
        motivation: formData.whyMentor,
        mentorshipExpectations: formData.expectations,
        portfolio: formData.portfolio,
        resumeUrl: formData.resume,
        availability: "High",
        availabilitySlots: formData.availability,
        matchPercentage: 0,
        avgResponseHours: 12,
        sessions: 0,
        location: (formData.city ? formData.city + ", " : "") + finalCountry,
        bio: formData.aboutYou,
        breakdown: [],
        reasons: [],
        rawData: { ...formData, password: formData.password }
      };

      await addMentor(mentorPayload);
      toast.success("Mentor Application submitted successfully!");
      navigate({ to: "/login" });
    } catch (err: any) {
      toast.error(err.message || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans font-['Montserrat'] text-slate-800">
      <header className="bg-white shadow-sm py-6">
         <div className="mx-auto max-w-[900px] px-6">
            <Link to="/mentor-landing" className="text-sm font-bold text-[#428bca] hover:underline mb-4 inline-block">
               ← Back to Home
            </Link>
         </div>
      </header>

      <section id="application-form" className="bg-[#F8F9FA] py-12">
         <div className="mx-auto max-w-[900px] px-6">
            <div className="rounded-xl bg-white shadow-2xl overflow-hidden border border-slate-200">
               <div className="bg-gradient-to-br from-[#1e275d] to-[#3a479b] p-8 text-white relative">
                  <div className="absolute top-4 right-4">
                     <select 
                       className="bg-white/20 text-white text-sm rounded px-3 py-1.5 border border-white/20 outline-none cursor-pointer"
                       value={lang}
                       onChange={(e) => setLang(e.target.value as any)}
                     >
                        <option value="English" className="text-black">en</option>
                        <option value="Español" className="text-black">es</option>
                        <option value="Français" className="text-black">fr</option>
                     </select>
                  </div>
                  <div>
                     <h2 className="text-3xl font-bold">CareerBridge</h2>
                     <h3 className="text-xl font-semibold mt-1">{t.formTitle}</h3>
                  </div>
               </div>

               <div className="p-8 pb-12 bg-white">
                  <div className="flex justify-between items-center mb-4 text-sm font-medium text-slate-500">
                     <span>{t.stepInfo}</span>
                     <span className="flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1 rounded shadow-sm border border-green-200">
                        <Lock className="size-3" /> {t.secured}
                     </span>
                  </div>

                  <form className="space-y-12" onSubmit={handleSubmit}>
                     
                     {/* Section 1 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s1}</h4>
                        <div className="grid gap-6 md:grid-cols-2">
                           <div>
                              <Label className="font-bold">First Name *</Label>
                              <Input className="mt-2" value={formData.firstName} onChange={(e) => handleInputChange("firstName", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Last Name *</Label>
                              <Input className="mt-2" value={formData.lastName} onChange={(e) => handleInputChange("lastName", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Email *</Label>
                              <Input className="mt-2" type="email" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Password *</Label>
                              <Input className="mt-2" type="password" value={formData.password} onChange={(e) => handleInputChange("password", e.target.value)} required minLength={6} />
                           </div>
                           <div>
                              <Label className="font-bold">Country / Location *</Label>
                              <Select value={formData.country} onValueChange={(val) => handleInputChange("country", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select Country" /></SelectTrigger>
                                 <SelectContent>
                                    {COUNTRIES.map(c => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                              {formData.country === "Other / Enter manually" && (
                                <Input className="mt-2" placeholder="Enter country manually" value={formData.customCountry} onChange={(e) => handleInputChange("customCountry", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold">City (Optional)</Label>
                              <Input className="mt-2" value={formData.city} onChange={(e) => handleInputChange("city", e.target.value)} />
                           </div>
                           <div>
                              <Label className="font-bold">Phone Number *</Label>
                              <div className="flex mt-2 gap-2">
                                 <Input className="w-24 bg-slate-100" value={countryDialCode} readOnly placeholder="Code" />
                                 <Input className="flex-1" type="tel" value={formData.phone} onChange={(e) => handleInputChange("phone", e.target.value)} required />
                              </div>
                           </div>
                           <div>
                              <Label className="font-bold">LinkedIn URL *</Label>
                              <Input className="mt-2" type="url" value={formData.linkedin} onChange={(e) => handleInputChange("linkedin", e.target.value)} required />
                           </div>
                        </div>
                     </div>

                     {/* Section 2 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s2}</h4>
                        <div className="grid gap-6 md:grid-cols-2">
                           <div>
                              <Label className="font-bold">Current Job Title *</Label>
                              <Input className="mt-2" value={formData.jobTitle} onChange={(e) => handleInputChange("jobTitle", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Current Company / Organization *</Label>
                              <Input className="mt-2" value={formData.company} onChange={(e) => handleInputChange("company", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Years of Professional Experience *</Label>
                              <Select value={formData.yearsExp} onValueChange={(val) => handleInputChange("yearsExp", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select..." /></SelectTrigger>
                                 <SelectContent>
                                    {["0-2 years", "3-5 years", "6-10 years", "11-15 years", "15+ years"].map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                           </div>
                           <div>
                              <Label className="font-bold">Industry *</Label>
                              <Select value={formData.industry} onValueChange={(val) => handleInputChange("industry", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select..." /></SelectTrigger>
                                 <SelectContent>
                                    {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                              {formData.industry === "Other" && (
                                <Input className="mt-2" placeholder="Enter industry manually" value={formData.customIndustry} onChange={(e) => handleInputChange("customIndustry", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold">Functional Area *</Label>
                              <Select value={formData.functionalArea} onValueChange={(val) => handleInputChange("functionalArea", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select..." /></SelectTrigger>
                                 <SelectContent>
                                    {FUNCTIONAL_AREAS.map(fa => <SelectItem key={fa} value={fa}>{fa}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                              {formData.functionalArea === "Other" && (
                                <Input className="mt-2" placeholder="Enter functional area manually" value={formData.customFunctionalArea} onChange={(e) => handleInputChange("customFunctionalArea", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold">Primary Career Domain *</Label>
                              <Select value={formData.primaryDomain} onValueChange={(val) => handleInputChange("primaryDomain", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select..." /></SelectTrigger>
                                 <SelectContent>
                                    {CAREER_DOMAINS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                              {formData.primaryDomain === "Other" && (
                                <Input className="mt-2" placeholder="Enter primary domain manually" value={formData.customPrimaryDomain} onChange={(e) => handleInputChange("customPrimaryDomain", e.target.value)} required />
                              )}
                           </div>
                        </div>
                     </div>

                     {/* Section 3 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2 bg-slate-50 p-6 rounded-r-xl">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s3}</h4>
                        
                        <div className="mb-6">
                          <Label className="font-bold mb-2 block">Search Skills</Label>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 size-4" />
                            <Input className="pl-10" placeholder="e.g. React, Python, AWS" value={skillSearch} onChange={(e) => setSkillSearch(e.target.value)} />
                          </div>
                        </div>

                        <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {SKILL_CATEGORIES.map(cat => {
                            const filtered = cat.skills.filter(s => s.toLowerCase().includes(skillSearch.toLowerCase()));
                            if (filtered.length === 0) return null;
                            return (
                              <div key={cat.category}>
                                <h5 className="font-bold text-[#f29f45] mb-3 text-sm uppercase tracking-wider">{cat.category}</h5>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                  {filtered.map(skill => (
                                    <div key={skill} className="flex items-center space-x-2">
                                      <Checkbox id={`ts-${skill}`} checked={formData.techSkills.includes(skill)} onCheckedChange={(c) => handleCheckboxChange("techSkills", skill, c === true)} />
                                      <Label htmlFor={`ts-${skill}`} className="text-sm font-medium">{skill}</Label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        
                        <div className="mt-6">
                           <Label className="font-bold mb-2 block">Other / Add Custom Skill</Label>
                           <div className="flex gap-2">
                             <Input placeholder="Add custom skill" value={customSkillInput} onChange={e => setCustomSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill(); } }} />
                             <Button type="button" onClick={addCustomSkill} className="bg-[#1e275d]">Add</Button>
                           </div>
                           {formData.customSkills.length > 0 && (
                             <div className="flex flex-wrap gap-2 mt-3">
                               {formData.customSkills.map(cs => (
                                 <span key={cs} className="bg-[#1e275d] text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                                   {cs} <button type="button" onClick={() => setFormData(p => ({...p, customSkills: p.customSkills.filter(x => x !== cs)}))}>×</button>
                                 </span>
                               ))}
                             </div>
                           )}
                        </div>

                        <div className="mt-8">
                           <Label className="font-bold mb-3 block">Overall Expertise Level *</Label>
                           <RadioGroup value={formData.expertise} onValueChange={(val) => handleInputChange("expertise", val)} className="flex gap-6">
                              <div className="flex items-center space-x-2"><RadioGroupItem value="Intermediate" id="e-int" /><Label htmlFor="e-int">Intermediate</Label></div>
                              <div className="flex items-center space-x-2"><RadioGroupItem value="Advanced" id="e-adv" /><Label htmlFor="e-adv">Advanced</Label></div>
                              <div className="flex items-center space-x-2"><RadioGroupItem value="Expert" id="e-exp" /><Label htmlFor="e-exp">Expert</Label></div>
                           </RadioGroup>
                        </div>
                     </div>

                     {/* Dynamic Secondary Section */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2">
                        <Label className="font-bold text-lg mb-3 block">Do you have a secondary career domain? *</Label>
                        <RadioGroup value={formData.hasSecondaryDomain} onValueChange={(val) => handleInputChange("hasSecondaryDomain", val)} className="flex gap-6 mb-6">
                           <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="sd-yes" /><Label htmlFor="sd-yes">Yes</Label></div>
                           <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="sd-no" /><Label htmlFor="sd-no">No</Label></div>
                        </RadioGroup>
                        
                        {formData.hasSecondaryDomain === "yes" && (
                          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                             <Label className="font-bold">Secondary Career Domain *</Label>
                             <Select value={formData.secondaryDomain} onValueChange={(val) => handleInputChange("secondaryDomain", val)}>
                                <SelectTrigger className="mt-2"><SelectValue placeholder="Select..." /></SelectTrigger>
                                <SelectContent>
                                   {CAREER_DOMAINS.map(d => <SelectItem key={`sec-${d}`} value={d}>{d}</SelectItem>)}
                                </SelectContent>
                             </Select>
                             {formData.secondaryDomain === "Other" && (
                               <Input className="mt-2" placeholder="Enter secondary domain manually" value={formData.customSecondaryDomain} onChange={(e) => handleInputChange("customSecondaryDomain", e.target.value)} required />
                             )}
                             
                             {formData.secondaryDomain && formData.secondaryDomain !== "Other" && DOMAIN_SKILLS_MAP[formData.secondaryDomain] && (
                               <div className="mt-6">
                                  <Label className="font-bold mb-3 block">Secondary Career Skills for {formData.secondaryDomain}</Label>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                     {DOMAIN_SKILLS_MAP[formData.secondaryDomain].map(skill => (
                                        <div key={`sec-${skill}`} className="flex items-center space-x-2">
                                           <Checkbox id={`secs-${skill}`} checked={formData.secondarySkills.includes(skill)} onCheckedChange={(c) => handleCheckboxChange("secondarySkills", skill, c === true)} />
                                           <Label htmlFor={`secs-${skill}`} className="text-sm font-medium">{skill}</Label>
                                        </div>
                                     ))}
                                  </div>
                               </div>
                             )}

                             <div className="mt-6">
                               <Label className="font-bold mb-2 block">Other / Add Custom Secondary Skill</Label>
                               <div className="flex gap-2">
                                 <Input placeholder="Add custom skill" value={customSecSkillInput} onChange={e => setCustomSecSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSecSkill(); } }} />
                                 <Button type="button" onClick={addCustomSecSkill} className="bg-[#1e275d]">Add</Button>
                               </div>
                               {formData.customSecondarySkills.length > 0 && (
                                 <div className="flex flex-wrap gap-2 mt-3">
                                   {formData.customSecondarySkills.map(cs => (
                                     <span key={cs} className="bg-[#1e275d] text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                                       {cs} <button type="button" onClick={() => setFormData(p => ({...p, customSecondarySkills: p.customSecondarySkills.filter(x => x !== cs)}))}>×</button>
                                     </span>
                                   ))}
                                 </div>
                               )}
                             </div>
                          </div>
                        )}
                     </div>

                     {/* Section 4 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2 bg-slate-50 p-6 rounded-r-xl">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s4}</h4>
                        <div>
                           <Label className="font-bold text-slate-700 mb-4 block">Which career goals can you help students achieve? *</Label>
                           <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                              {CAREER_GOALS.map(goal => (
                                 <div key={goal} className="flex items-center space-x-2">
                                    <Checkbox id={`cg-${goal}`} checked={formData.careerGoals.includes(goal)} onCheckedChange={(c) => handleCheckboxChange("careerGoals", goal, c === true)} />
                                    <Label htmlFor={`cg-${goal}`} className="text-sm font-medium">{goal}</Label>
                                 </div>
                              ))}
                           </div>
                           <div className="mt-4">
                             <div className="flex gap-2">
                               <Input placeholder="Add custom career goal" value={customGoalInput} onChange={e => setCustomGoalInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomGoal(); } }} />
                               <Button type="button" onClick={addCustomGoal} className="bg-[#1e275d]">Add</Button>
                             </div>
                             {formData.customCareerGoals.length > 0 && (
                               <div className="flex flex-wrap gap-2 mt-3">
                                 {formData.customCareerGoals.map(cg => (
                                   <span key={cg} className="bg-[#1e275d] text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                                     {cg} <button type="button" onClick={() => setFormData(p => ({...p, customCareerGoals: p.customCareerGoals.filter(x => x !== cg)}))}>×</button>
                                   </span>
                                 ))}
                               </div>
                             )}
                           </div>
                        </div>
                     </div>

                     {/* Section 5 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s5}</h4>
                        
                        <div className="grid gap-8 md:grid-cols-2">
                          <div>
                             <Label className="font-bold mb-3 block">Preferred Student Level</Label>
                             <div className="grid grid-cols-1 gap-2">
                               {STUDENT_LEVELS.map(level => (
                                  <div key={level} className="flex items-center space-x-2">
                                     <Checkbox id={`sl-${level}`} checked={formData.studentLevels.includes(level)} onCheckedChange={(c) => handleCheckboxChange("studentLevels", level, c === true)} />
                                     <Label htmlFor={`sl-${level}`} className="text-sm font-medium">{level}</Label>
                                  </div>
                               ))}
                             </div>
                          </div>

                          <div>
                             <Label className="font-bold mb-3 block">Preferred Mentoring Format</Label>
                             <div className="grid grid-cols-1 gap-2">
                               {MENTORING_FORMATS.map(fmt => (
                                  <div key={fmt} className="flex items-center space-x-2">
                                     <Checkbox id={`f-${fmt}`} checked={formData.formats.includes(fmt)} onCheckedChange={(c) => handleCheckboxChange("formats", fmt, c === true)} />
                                     <Label htmlFor={`f-${fmt}`} className="text-sm font-medium">{fmt}</Label>
                                  </div>
                               ))}
                             </div>
                          </div>
                          
                          <div>
                             <Label className="font-bold mb-3 block">Mentoring Language</Label>
                             <div className="grid grid-cols-2 gap-2">
                               {LANGUAGES.map(lang => (
                                  <div key={`lang-${lang}`} className="flex items-center space-x-2">
                                     <Checkbox id={`lang-${lang}`} checked={formData.languages.includes(lang)} onCheckedChange={(c) => handleCheckboxChange("languages", lang, c === true)} />
                                     <Label htmlFor={`lang-${lang}`} className="text-sm font-medium">{lang}</Label>
                                  </div>
                               ))}
                             </div>
                             <div className="mt-2 flex gap-2">
                               <Input placeholder="Other language" value={customLangInput} onChange={e => setCustomLangInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomLang(); } }} />
                               <Button type="button" onClick={addCustomLang} className="bg-[#1e275d]">Add</Button>
                             </div>
                             {formData.customLanguages.length > 0 && (
                               <div className="flex flex-wrap gap-2 mt-2">
                                 {formData.customLanguages.map(cl => (
                                   <span key={cl} className="bg-[#1e275d] text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                                     {cl} <button type="button" onClick={() => setFormData(p => ({...p, customLanguages: p.customLanguages.filter(x => x !== cl)}))}>×</button>
                                   </span>
                                 ))}
                               </div>
                             )}
                          </div>

                          <div>
                             <Label className="font-bold mb-3 block">General Availability</Label>
                             <div className="grid grid-cols-1 gap-2">
                               {AVAILABILITY.map(avail => (
                                  <div key={avail} className="flex items-center space-x-2">
                                     <Checkbox id={`avail-${avail}`} checked={formData.availability.includes(avail)} onCheckedChange={(c) => handleCheckboxChange("availability", avail, c === true)} />
                                     <Label htmlFor={`avail-${avail}`} className="text-sm font-medium">{avail}</Label>
                                  </div>
                               ))}
                             </div>
                          </div>

                          <div>
                             <Label className="font-bold mb-2 block">How many students can you mentor at a time?</Label>
                             <Select value={formData.studentsCount} onValueChange={(val) => handleInputChange("studentsCount", val)}>
                                <SelectTrigger className="mt-2 w-[200px]"><SelectValue placeholder="Select..." /></SelectTrigger>
                                <SelectContent>
                                   {["1", "2", "3", "4", "5", "6+"].map(c => <SelectItem key={`cap-${c}`} value={c}>{c}</SelectItem>)}
                                </SelectContent>
                             </Select>
                          </div>
                        </div>
                     </div>

                     {/* Section 6 */}
                     <div className="border-l-4 border-[#1e275d] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s6}</h4>
                        <div className="grid gap-6">
                           <div>
                              <Label className="font-bold">Tell us about yourself *</Label>
                              <Textarea className="mt-2" placeholder="Describe your professional experience and expertise." value={formData.aboutYou} onChange={(e) => handleInputChange("aboutYou", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">Why do you want to become a CareerBridge mentor? *</Label>
                              <Textarea className="mt-2" placeholder="I want to help students because..." value={formData.whyMentor} onChange={(e) => handleInputChange("whyMentor", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold">What can students expect from your mentorship? *</Label>
                              <Textarea className="mt-2" placeholder="Students can expect..." value={formData.expectations} onChange={(e) => handleInputChange("expectations", e.target.value)} required />
                           </div>
                           <div className="grid md:grid-cols-2 gap-6">
                              <div>
                                 <Label className="font-bold">Portfolio / Professional Website (Optional)</Label>
                                 <Input className="mt-2" type="url" placeholder="https://..." value={formData.portfolio} onChange={(e) => handleInputChange("portfolio", e.target.value)} />
                              </div>
                              <div>
                                 <Label className="font-bold">Resume / CV (Optional)</Label>
                                 <Input className="mt-2" type="file" />
                              </div>
                           </div>
                        </div>
                     </div>

                     <Button type="submit" size="lg" className="w-full bg-[#f29f45] hover:bg-[#d68a35] text-[#1e275d] font-bold h-14 text-lg rounded-xl mt-8">
                        Submit Application
                     </Button>
                  </form>
               </div>
            </div>
         </div>
      </section>
    </div>
  );
}
