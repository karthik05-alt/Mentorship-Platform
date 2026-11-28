import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { addStudent } from "@/data/db";
import { DOMAIN_SKILLS_MAP } from "@/data/domainMap";
import { Globe, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/application-form")({
  component: GMIApplicationFormPage,
});

const formTranslations = {
  English: {
    formTitle: "Student Application",
    formSubtitle: "Select your language preference above",
    stepInfo: "",
    secured: "Secured",
    sections: {
      s1: "Section 1 — Personal Information",
      s2: "Section 2 — Education",
      s3: "Section 3 — Career Information",
      s4: "Section 4 — Skills",
      s5: "Section 5 — Mentorship Needs",
    },
    fields: {
      fullName: "Full Name",
      email: "Email",
      password: "Password",
      phone: "Phone Number",
      country: "Country / Location",
      linkedin: "LinkedIn URL",
      college: "College / University",
      degree: "Degree",
      department: "Department",
      currentYear: "Current Year",
      gradYear: "Expected Graduation Year",
      careerGoal: "What is your primary career goal?",
      primaryDomain: "What is your primary career domain?",
      hasSecondary: "Do you have a secondary career domain?",
      techSkills: "What technical skills do you currently have?",
      skillLevel: "What is your current skill level?",
      helpWith: "What do you want help with?",
    }
  },
  Français: {
    formTitle: "Candidature Étudiante",
    formSubtitle: "Sélectionnez votre langue ci-dessus",
    stepInfo: "",
    secured: "Sécurisé",
    sections: {
      s1: "Section 1 — Informations Personnelles",
      s2: "Section 2 — Éducation",
      s3: "Section 3 — Informations de Carrière",
      s4: "Section 4 — Compétences",
      s5: "Section 5 — Besoins de Mentorat",
    },
    fields: {
      fullName: "Nom Complet",
      email: "E-mail",
      password: "Mot de passe",
      phone: "Numéro de Téléphone",
      country: "Pays / Lieu",
      linkedin: "URL LinkedIn",
      college: "Université / École",
      degree: "Diplôme",
      department: "Département",
      currentYear: "Année actuelle",
      gradYear: "Année d'obtention prévue",
      careerGoal: "Quel est votre principal objectif de carrière ?",
      primaryDomain: "Quel est votre domaine de carrière principal ?",
      hasSecondary: "Avez-vous un domaine secondaire ?",
      techSkills: "Quelles compétences techniques possédez-vous ?",
      skillLevel: "Quel est votre niveau de compétence actuel ?",
      helpWith: "Avec quoi voulez-vous de l'aide ?",
    }
  },
  Español: {
    formTitle: "Solicitud de Estudiante",
    formSubtitle: "Seleccione su preferencia de idioma",
    stepInfo: "",
    secured: "Seguro",
    sections: {
      s1: "Sección 1 — Información Personal",
      s2: "Sección 2 — Educación",
      s3: "Sección 3 — Información Profesional",
      s4: "Sección 4 — Habilidades",
      s5: "Sección 5 — Necesidades de Mentoría",
    },
    fields: {
      fullName: "Nombre Completo",
      email: "Correo Electrónico",
      password: "Contraseña",
      phone: "Número de Teléfono",
      country: "País / Ubicación",
      linkedin: "URL de LinkedIn",
      college: "Universidad / Colegio",
      degree: "Título",
      department: "Departamento",
      currentYear: "Año Actual",
      gradYear: "Año de Graduación Esperado",
      careerGoal: "¿Cuál es su meta profesional principal?",
      primaryDomain: "¿Cuál es su dominio profesional principal?",
      hasSecondary: "¿Tiene un dominio secundario?",
      techSkills: "¿Qué habilidades técnicas tiene?",
      skillLevel: "¿Cuál es su nivel de habilidad actual?",
      helpWith: "¿En qué desea ayuda?",
    }
  }
};

function GMIApplicationFormPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { language?: string };
  const [lang, setLang] = useState<"English" | "Français" | "Español">("English");

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    countryCode: "+1",
    phone: "",
    country: "",
    customCountry: "",
    linkedin: "",
    college: "",
    degree: "",
    customDegree: "",
    department: "",
    customDepartment: "",
    currentYear: "",
    customYear: "",
    gradYear: "",
    careerGoal: "",
    customCareerGoal: "",
    primaryDomain: "",
    customPrimaryDomain: "",
    hasSecondary: "no",
    secondaryDomain: "",
    customSecondaryDomain: "",
    secondarySkills: [] as string[],
    techSkills: [] as string[],
    customSkill: "",
    skillLevel: "beginner",
    helpWith: [] as string[]
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCheckboxChange = (field: "techSkills" | "helpWith" | "secondarySkills", value: string, checked: boolean) => {
    setFormData(prev => {
      const current = prev[field];
      const updated = checked ? [...current, value] : current.filter(item => item !== value);
      return { ...prev, [field]: updated };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      toast.error("Please fill in all required fields including password.");
      return;
    }
    if (!formData.email.endsWith("@gmail.com") && !formData.email.endsWith("@google.com")) {
      toast.error("Please use a Google email address (@gmail.com).");
      return;
    }
    
    try {
      // Save to DB
      await addStudent({
        id: `s_new_${Date.now()}`,
        name: formData.name,
        email: formData.email,
        phone: formData.phone ? `${formData.countryCode} ${formData.phone}` : "",
        country: formData.country === "other" ? formData.customCountry : formData.country,
        linkedinUrl: formData.linkedin,
        college: formData.college,
        degree: formData.degree === "other" ? formData.customDegree : formData.degree,
        department: formData.department === "other" ? formData.customDepartment : formData.department,
        year: formData.currentYear === "other" ? formData.customYear : formData.currentYear,
        expectedGraduationYear: formData.gradYear ? parseInt(formData.gradYear) : undefined,
        domain: formData.primaryDomain === "other" ? formData.customPrimaryDomain : formData.primaryDomain,
        secondaryDomain: formData.hasSecondary === "yes" ? (formData.secondaryDomain === "other" ? formData.customSecondaryDomain : formData.secondaryDomain) : undefined,
        careerGoal: formData.careerGoal === "other" ? formData.customCareerGoal : formData.careerGoal,
        skills: formData.techSkills,
        secondarySkills: formData.hasSecondary === "yes" ? formData.secondarySkills : undefined,
        skillLevel: formData.skillLevel,
        mentorshipNeeds: formData.helpWith,
        progress: 0,
        mentorId: "",
        status: "Pending",
        joined: new Date().toISOString().split('T')[0],
        rawData: formData // Store full form for Admin View Details
      });

      toast.success("Application submitted successfully!");
      navigate({ to: "/login" });
    } catch (err: any) {
      toast.error(err.message || "Registration failed. Please try again.");
    }
  };

  useEffect(() => {
    handleInputChange("secondarySkills", []);
    if (formData.hasSecondary === "no") {
      handleInputChange("secondaryDomain", "");
      handleInputChange("customSecondaryDomain", "");
    }
  }, [formData.secondaryDomain, formData.hasSecondary]);

  useEffect(() => {
    if (state?.language && ["English", "Français", "Español"].includes(state.language)) {
      setLang(state.language as any);
    }
  }, [state]);

  const t = formTranslations[lang];

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans font-['Montserrat'] text-slate-800">
      {/* Top Banner */}
      <div className="w-full bg-[#E5E7EB] py-2 hidden md:block border-b border-slate-200">
        <div className="mx-auto flex max-w-[1200px] items-center justify-end gap-3 px-6">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-1 rounded-sm bg-[#1e275d] px-3 py-1.5 text-xs font-bold text-white outline-none">
              <Globe className="size-3.5" /> {lang} <span className="ml-1 text-[10px]">▼</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="min-w-[120px] rounded-md bg-[#1e275d] text-white">
              <DropdownMenuItem onClick={() => setLang("English")} className="cursor-pointer hover:bg-white/10 text-base font-semibold py-2">English</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLang("Français")} className="cursor-pointer hover:bg-white/10 text-base font-semibold py-2">Français</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLang("Español")} className="cursor-pointer hover:bg-white/10 text-base font-semibold py-2">Español</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <header className="bg-white shadow-sm py-4 border-b border-slate-200">
         <div className="mx-auto max-w-[900px] px-6 flex items-center justify-between">
            <Link to="/register" className="text-sm font-bold text-[#428bca] hover:underline inline-flex items-center gap-1">
               ← Back to Home
            </Link>
            <Link to="/">
               <img src="/logo.png" alt="CareerBridge Logo" className="h-12 w-auto object-contain" />
            </Link>
         </div>
      </header>

      {/* Embedded Form Section */}
      <section id="application-form" className="bg-[#F8F9FA] py-12">
         <div className="mx-auto max-w-[900px] px-6">
            <div className="rounded-xl bg-white shadow-2xl overflow-hidden border border-slate-200">
               {/* Form Header */}
               <div className="bg-gradient-to-br from-[#4a58b0] to-[#7f8bd8] p-8 text-white relative">
                  <div className="absolute top-4 right-4">
                     <select 
                       className="bg-[#2c377c] text-white text-sm rounded px-3 py-1.5 border border-white/20 outline-none cursor-pointer"
                       value={lang}
                       onChange={(e) => setLang(e.target.value as any)}
                     >
                        <option value="English">en</option>
                        <option value="Español">es</option>
                        <option value="Français">fr</option>
                     </select>
                  </div>
                  <div className="flex items-center gap-4">
                     <div className="rounded-xl bg-white p-2 shadow-sm shrink-0">
                       <img src="/logo.png" alt="CareerBridge Logo" className="h-12 w-12 object-contain" />
                     </div>
                     <div>
                        <h2 className="text-3xl font-bold">CareerBridge</h2>
                        <h3 className="text-xl font-semibold mt-1">{t.formTitle}</h3>
                        <p className="text-sm mt-1 opacity-90">{t.formSubtitle}</p>
                     </div>
                  </div>
               </div>

               {/* Form Body Mockup */}
               <div className="p-8 pb-12 bg-white">
                  <div className="flex justify-end items-center mb-4 text-sm font-medium text-slate-500">
                     <span className="flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1 rounded shadow-sm border border-green-200">
                        <Lock className="size-3" /> {t.secured}
                     </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full mb-10">
                     <div className="bg-[#428bca] h-2 rounded-full w-[10%] transition-all"></div>
                  </div>

                  <form className="space-y-12" onSubmit={handleSubmit}>
                     {/* Section 1 */}
                     <div className="border-l-4 border-[#ed8a22] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s1}</h4>
                        <div className="grid gap-6 md:grid-cols-2">
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.fullName} <span className="text-red-500">*</span></Label>
                              <Input className="mt-2" placeholder="John Doe" value={formData.name} onChange={(e) => handleInputChange("name", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.email} <span className="text-red-500">*</span></Label>
                              <Input className="mt-2" type="email" placeholder="john@gmail.com" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.password} <span className="text-red-500">*</span></Label>
                              <Input className="mt-2" type="password" placeholder="••••••••" value={formData.password} onChange={(e) => handleInputChange("password", e.target.value)} required minLength={6} />
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.phone}</Label>
                              <div className="flex gap-2 mt-2">
                                <Select value={formData.countryCode} onValueChange={(val) => handleInputChange("countryCode", val)}>
                                   <SelectTrigger className="w-[110px]"><SelectValue placeholder="+1" /></SelectTrigger>
                                   <SelectContent>
                                      <SelectItem value="+1">+1 (US/CA)</SelectItem>
                                      <SelectItem value="+44">+44 (UK)</SelectItem>
                                      <SelectItem value="+91">+91 (IN)</SelectItem>
                                      <SelectItem value="+33">+33 (FR)</SelectItem>
                                      <SelectItem value="+49">+49 (DE)</SelectItem>
                                      <SelectItem value="+86">+86 (CN)</SelectItem>
                                      <SelectItem value="+81">+81 (JP)</SelectItem>
                                      <SelectItem value="+61">+61 (AU)</SelectItem>
                                   </SelectContent>
                                </Select>
                                <Input className="flex-1" type="tel" placeholder="9876543210" value={formData.phone} onChange={(e) => handleInputChange("phone", e.target.value)} />
                              </div>
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.country} <span className="text-red-500">*</span></Label>
                              <Select value={formData.country} onValueChange={(val) => handleInputChange("country", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select country..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="United States">United States</SelectItem>
                                    <SelectItem value="India">India</SelectItem>
                                    <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                                    <SelectItem value="Canada">Canada</SelectItem>
                                    <SelectItem value="Australia">Australia</SelectItem>
                                    <SelectItem value="France">France</SelectItem>
                                    <SelectItem value="Germany">Germany</SelectItem>
                                    <SelectItem value="Japan">Japan</SelectItem>
                                    <SelectItem value="other">Other / Enter manually</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.country === "other" && (
                                <Input className="mt-2" placeholder="Enter country" value={formData.customCountry} onChange={(e) => handleInputChange("customCountry", e.target.value)} required />
                              )}
                           </div>
                           <div className="md:col-span-2">
                              <Label className="font-bold text-slate-700">{t.fields.linkedin} <span className="text-red-500">*</span></Label>
                              <Input className="mt-2" type="url" placeholder="https://linkedin.com/in/..." value={formData.linkedin} onChange={(e) => handleInputChange("linkedin", e.target.value)} />
                           </div>
                        </div>
                     </div>

                     {/* Section 2 */}
                     <div className="border-l-4 border-[#ed8a22] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s2}</h4>
                        <div className="grid gap-6 md:grid-cols-2">
                           <div className="md:col-span-2">
                              <Label className="font-bold text-slate-700">{t.fields.college} <span className="text-red-500">*</span></Label>
                              <Input className="mt-2" placeholder="University Name" value={formData.college} onChange={(e) => handleInputChange("college", e.target.value)} required />
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.degree} <span className="text-red-500">*</span></Label>
                              <Select value={formData.degree} onValueChange={(val) => handleInputChange("degree", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Bachelors..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="Diploma">Diploma</SelectItem>
                                    <SelectItem value="Undergraduate / UG">Undergraduate / UG</SelectItem>
                                    <SelectItem value="Bachelor's Degree">Bachelor's Degree</SelectItem>
                                    <SelectItem value="Postgraduate / PG">Postgraduate / PG</SelectItem>
                                    <SelectItem value="Master's Degree">Master's Degree</SelectItem>
                                    <SelectItem value="M.Phil">M.Phil</SelectItem>
                                    <SelectItem value="Ph.D">Ph.D</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.degree === "other" && (
                                <Input className="mt-2" placeholder="Enter degree" value={formData.customDegree} onChange={(e) => handleInputChange("customDegree", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.department} <span className="text-red-500">*</span></Label>
                              <Select value={formData.department} onValueChange={(val) => handleInputChange("department", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Computer Science..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="Computer Science">Computer Science</SelectItem>
                                    <SelectItem value="Information Technology">Information Technology</SelectItem>
                                    <SelectItem value="Artificial Intelligence">Artificial Intelligence</SelectItem>
                                    <SelectItem value="Data Science">Data Science</SelectItem>
                                    <SelectItem value="Software Engineering">Software Engineering</SelectItem>
                                    <SelectItem value="Cybersecurity">Cybersecurity</SelectItem>
                                    <SelectItem value="Mechanical Engineering">Mechanical Engineering</SelectItem>
                                    <SelectItem value="Electrical Engineering">Electrical Engineering</SelectItem>
                                    <SelectItem value="Civil Engineering">Civil Engineering</SelectItem>
                                    <SelectItem value="other">Other / Enter manually</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.department === "other" && (
                                <Input className="mt-2" placeholder="Enter department" value={formData.customDepartment} onChange={(e) => handleInputChange("customDepartment", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.currentYear} <span className="text-red-500">*</span></Label>
                              <Select value={formData.currentYear} onValueChange={(val) => handleInputChange("currentYear", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="3rd Year..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="1st Year">1st Year</SelectItem>
                                    <SelectItem value="2nd Year">2nd Year</SelectItem>
                                    <SelectItem value="3rd Year">3rd Year</SelectItem>
                                    <SelectItem value="4th Year">4th Year</SelectItem>
                                    <SelectItem value="5th Year">5th Year</SelectItem>
                                    <SelectItem value="Final Year">Final Year</SelectItem>
                                    <SelectItem value="Graduated">Graduated</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.currentYear === "other" && (
                                <Input className="mt-2" placeholder="Enter year" value={formData.customYear} onChange={(e) => handleInputChange("customYear", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.gradYear} <span className="text-red-500">*</span></Label>
                              <Select value={formData.gradYear} onValueChange={(val) => handleInputChange("gradYear", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="2027..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="2026">2026</SelectItem>
                                    <SelectItem value="2027">2027</SelectItem>
                                    <SelectItem value="2028">2028</SelectItem>
                                    <SelectItem value="2029">2029</SelectItem>
                                    <SelectItem value="2030">2030</SelectItem>
                                    <SelectItem value="2031">2031</SelectItem>
                                 </SelectContent>
                              </Select>
                           </div>
                        </div>
                     </div>

                     {/* Section 3 */}
                     <div className="border-l-4 border-[#ed8a22] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s3}</h4>
                        <div className="grid gap-6">
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.careerGoal} <span className="text-red-500">*</span></Label>
                              <Select value={formData.careerGoal} onValueChange={(val) => handleInputChange("careerGoal", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select goal..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="AI Engineer">AI Engineer</SelectItem>
                                    <SelectItem value="Machine Learning Engineer">Machine Learning Engineer</SelectItem>
                                    <SelectItem value="Data Scientist">Data Scientist</SelectItem>
                                    <SelectItem value="Software Developer">Software Developer</SelectItem>
                                    <SelectItem value="Full Stack Developer">Full Stack Developer</SelectItem>
                                    <SelectItem value="Cloud Engineer">Cloud Engineer</SelectItem>
                                    <SelectItem value="Cybersecurity Analyst">Cybersecurity Analyst</SelectItem>
                                    <SelectItem value="Product Manager">Product Manager</SelectItem>
                                    <SelectItem value="UI/UX Designer">UI/UX Designer</SelectItem>
                                    <SelectItem value="other">Other / Enter manually</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.careerGoal === "other" && (
                                <Input className="mt-2" placeholder="Enter career goal" value={formData.customCareerGoal} onChange={(e) => handleInputChange("customCareerGoal", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700">{t.fields.primaryDomain} <span className="text-red-500">*</span></Label>
                              <Select value={formData.primaryDomain} onValueChange={(val) => handleInputChange("primaryDomain", val)}>
                                 <SelectTrigger className="mt-2"><SelectValue placeholder="Select domain..." /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="Artificial Intelligence">Artificial Intelligence</SelectItem>
                                    <SelectItem value="Software Engineering">Software Engineering</SelectItem>
                                    <SelectItem value="Web Development">Web Development</SelectItem>
                                    <SelectItem value="Cloud Computing">Cloud Computing</SelectItem>
                                    <SelectItem value="Cybersecurity">Cybersecurity</SelectItem>
                                    <SelectItem value="Data Science">Data Science</SelectItem>
                                    <SelectItem value="UI/UX Design">UI/UX Design</SelectItem>
                                    <SelectItem value="other">Other / Enter manually</SelectItem>
                                 </SelectContent>
                              </Select>
                              {formData.primaryDomain === "other" && (
                                <Input className="mt-2" placeholder="Enter domain" value={formData.customPrimaryDomain} onChange={(e) => handleInputChange("customPrimaryDomain", e.target.value)} required />
                              )}
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700 mb-3 block">{t.fields.hasSecondary}</Label>
                              <RadioGroup value={formData.hasSecondary} onValueChange={(val) => handleInputChange("hasSecondary", val)} className="flex gap-6">
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="r-yes" /><Label htmlFor="r-yes">Yes</Label></div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="r-no" /><Label htmlFor="r-no">No</Label></div>
                              </RadioGroup>
                              {formData.hasSecondary === "yes" && (
                                 <div className="mt-6 space-y-6 p-4 bg-slate-50 border border-slate-200 rounded-md">
                                    <div>
                                      <Label className="font-bold text-slate-700">Secondary Career Domain <span className="text-red-500">*</span></Label>
                                      <Select value={formData.secondaryDomain} onValueChange={(val) => handleInputChange("secondaryDomain", val)}>
                                         <SelectTrigger className="mt-2"><SelectValue placeholder="Select secondary domain..." /></SelectTrigger>
                                         <SelectContent>
                                            <SelectItem value="Artificial Intelligence">Artificial Intelligence</SelectItem>
                                            <SelectItem value="Software Engineering">Software Engineering</SelectItem>
                                            <SelectItem value="Web Development">Web Development</SelectItem>
                                            <SelectItem value="Cloud Computing">Cloud Computing</SelectItem>
                                            <SelectItem value="Cybersecurity">Cybersecurity</SelectItem>
                                            <SelectItem value="Mechanical Design">Mechanical Design</SelectItem>
                                            <SelectItem value="other">Other / Enter manually</SelectItem>
                                         </SelectContent>
                                      </Select>
                                      {formData.secondaryDomain === "other" && (
                                        <Input className="mt-2" placeholder="Enter secondary domain" value={formData.customSecondaryDomain} onChange={(e) => handleInputChange("customSecondaryDomain", e.target.value)} required />
                                      )}
                                    </div>
                                    <div>
                                      <Label className="font-bold text-slate-700 block mb-3">Secondary Career Skills</Label>
                                      {formData.secondaryDomain && formData.secondaryDomain !== "other" && DOMAIN_SKILLS_MAP[formData.secondaryDomain] && (
                                      <div className="grid grid-cols-2 gap-3 max-h-[250px] overflow-y-auto">
                                         {DOMAIN_SKILLS_MAP[formData.secondaryDomain].map(skill => (
                                            <div key={skill} className="flex items-center space-x-2">
                                               <Checkbox id={`sec-skill-${skill}`} checked={formData.secondarySkills.includes(skill)} onCheckedChange={(c) => handleCheckboxChange("secondarySkills", skill, c === true)} />
                                               <Label htmlFor={`sec-skill-${skill}`} className="text-sm font-normal">{skill}</Label>
                                            </div>
                                         ))}
                                      </div>
                                      )}
                                    </div>
                                 </div>
                              )}
                           </div>
                        </div>
                     </div>

                     {/* Section 4 */}
                     <div className="border-l-4 border-[#ed8a22] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s4}</h4>
                        <div className="grid gap-6">
                           <div>
                              <Label className="font-bold text-slate-700 mb-3 block">{t.fields.techSkills} <span className="text-red-500">*</span></Label>
                              <div className="max-h-60 overflow-y-auto p-4 border border-slate-200 rounded-md bg-slate-50 space-y-6">
                                 {Object.entries({
                                   "Programming": ["Python", "Java", "C++", "JavaScript", "TypeScript", "Go", "Rust"],
                                   "Web": ["React", "Angular", "Vue.js", "Node.js", "Spring Boot", "Django"],
                                   "Data/AI": ["Machine Learning", "Deep Learning", "Data Science", "SQL", "Pandas", "PyTorch"],
                                   "Cloud/DevOps": ["AWS", "Docker", "Kubernetes", "CI/CD", "Azure"],
                                   "Other": ["Git", "Linux", "Agile", "UI/UX Design"]
                                 }).map(([category, skills]) => (
                                   <div key={category}>
                                      <h5 className="font-semibold text-slate-600 mb-2 text-sm uppercase">{category}</h5>
                                      <div className="grid grid-cols-2 gap-2">
                                         {skills.map(skill => (
                                            <div key={skill} className="flex items-center space-x-2">
                                               <Checkbox id={`skill-${skill}`} checked={formData.techSkills.includes(skill)} onCheckedChange={(c) => handleCheckboxChange("techSkills", skill, c === true)} />
                                               <Label htmlFor={`skill-${skill}`} className="text-sm font-normal">{skill}</Label>
                                            </div>
                                         ))}
                                      </div>
                                   </div>
                                 ))}
                              </div>
                              <div className="mt-4 flex gap-2">
                                <Input placeholder="Add custom skill..." value={formData.customSkill} onChange={(e) => handleInputChange("customSkill", e.target.value)} />
                                <Button type="button" variant="outline" onClick={() => {
                                  if (formData.customSkill && !formData.techSkills.includes(formData.customSkill)) {
                                    handleCheckboxChange("techSkills", formData.customSkill, true);
                                    handleInputChange("customSkill", "");
                                  }
                                }}>Add</Button>
                              </div>
                           </div>
                           <div>
                              <Label className="font-bold text-slate-700 mb-3 block">{t.fields.skillLevel} <span className="text-red-500">*</span></Label>
                              <RadioGroup value={formData.skillLevel} onValueChange={(val) => handleInputChange("skillLevel", val)} className="flex gap-6">
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="beginner" id="l-beg" /><Label htmlFor="l-beg">Beginner</Label></div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="inter" id="l-int" /><Label htmlFor="l-int">Intermediate</Label></div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="adv" id="l-adv" /><Label htmlFor="l-adv">Advanced</Label></div>
                              </RadioGroup>
                           </div>
                        </div>
                     </div>

                     {/* Section 5 */}
                     <div className="border-l-4 border-[#ed8a22] pl-6 py-2">
                        <h4 className="text-[#1e275d] font-bold text-xl mb-6">{t.sections.s5}</h4>
                        <div className="grid gap-6">
                           <div>
                              <Label className="font-bold text-slate-700 mb-3 block">{t.fields.helpWith} <span className="text-red-500">*</span></Label>
                              <div className="grid grid-cols-2 gap-3">
                                 {["Career Guidance", "Technical Skills", "Resume Improvement", "Interview Preparation"].map(h => (
                                    <div key={h} className="flex items-center space-x-2">
                                      <Checkbox id={`h-${h}`} checked={formData.helpWith.includes(h)} onCheckedChange={(c) => handleCheckboxChange("helpWith", h, c === true)} />
                                      <Label htmlFor={`h-${h}`} className="text-sm font-normal">{h}</Label>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        </div>
                     </div>

                     <Button type="submit" size="lg" className="w-full bg-[#1e275d] hover:bg-[#2c377c] text-white font-bold h-14 text-lg rounded-xl mt-8">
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
