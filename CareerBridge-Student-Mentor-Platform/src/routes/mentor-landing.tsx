import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Globe, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/mentor-landing")({
  component: MentorLandingPage,
});

const translations = {
  English: {
    heroTitle: "Become a CareerBridge Mentor",
    heroDesc: "You don't need to be an expert in your field to become a great mentor. CareerBridge's Mentorship program follows a structured and easy-to-follow curriculum, ensuring that all students receive the same great content, while making it easy for anyone to make life-changing impact as a volunteer mentor.",
    applyBtn: "Start your Volunteer Mentor Application",
    howItWorksTitle: "How It Works",
    howItWorksP1: "Each mentoring session comes with a guide and corresponding student materials that are all available in our Mentor Resources Portal.",
    howItWorksP2: "Weekly emails keep students engaged and on track. Tools like email templates help mentors to communicate with their students after each session, saving valuable time.",
    howItWorksP3: "The program consists of 10 one-hour virtual sessions via a videoconferencing platform. Students and mentors set their own schedule together. There is no obligation to maintain contact beyond the 10 sessions.",
    pathwayBtn: "CareerBridge Mentorship Pathway",
    mentorsMustTitle: "Mentors must:",
    req1: "Be at least 25 years old",
    req2: "Either have 3+ years of professional experience in their chosen field or be currently employed",
    reqContact: "If you have questions or updates, or if you are a registered volunteer mentor who is ready for a new student, please email:",
    footerImpact: "Mentors can double their impact...",
    footerQuestions: "Still have questions",
    learnHowBtn: "Learn how",
    visitFaqBtn: "Visit FAQs"
  },
  Français: {
    heroTitle: "Devenez un Mentor CareerBridge",
    heroDesc: "Il n'est pas nécessaire d'être un expert dans votre domaine pour devenir un excellent mentor. Le programme de mentorat suit un cursus structuré et facile à suivre.",
    applyBtn: "Commencez votre candidature de mentor",
    howItWorksTitle: "Comment ça marche",
    howItWorksP1: "Chaque session de mentorat est accompagnée d'un guide et de documents correspondants.",
    howItWorksP2: "Des e-mails hebdomadaires maintiennent l'engagement des étudiants. Des modèles d'e-mails aident les mentors à gagner du temps.",
    howItWorksP3: "Le programme comprend 10 sessions virtuelles d'une heure. Étudiants et mentors fixent leur propre emploi du temps.",
    pathwayBtn: "Parcours de mentorat CareerBridge",
    mentorsMustTitle: "Les mentors doivent :",
    req1: "Avoir au moins 25 ans",
    req2: "Avoir plus de 3 ans d'expérience professionnelle ou être actuellement employé",
    reqContact: "Pour toute question, veuillez envoyer un e-mail à :",
    footerImpact: "Les mentors peuvent doubler leur impact...",
    footerQuestions: "Vous avez encore des questions ?",
    learnHowBtn: "Découvrir comment",
    visitFaqBtn: "Visiter la FAQ"
  },
  Español: {
    heroTitle: "Conviértete en Mentor de CareerBridge",
    heroDesc: "No necesitas ser un experto en tu campo para ser un gran mentor. El programa de Mentoría sigue un currículo estructurado y fácil de seguir.",
    applyBtn: "Comienza tu solicitud de mentor voluntario",
    howItWorksTitle: "Cómo Funciona",
    howItWorksP1: "Cada sesión de mentoría viene con una guía y materiales correspondientes.",
    howItWorksP2: "Correos electrónicos semanales mantienen a los estudiantes comprometidos. Las plantillas de correo ayudan a los mentores a ahorrar tiempo.",
    howItWorksP3: "El programa consta de 10 sesiones virtuales de una hora. Estudiantes y mentores establecen su propio horario.",
    pathwayBtn: "Camino de Mentoría CareerBridge",
    mentorsMustTitle: "Los mentores deben:",
    req1: "Tener al menos 25 años",
    req2: "Tener más de 3 años de experiencia profesional o estar empleado actualmente",
    reqContact: "Si tiene preguntas, envíe un correo a:",
    footerImpact: "Los mentores pueden duplicar su impacto...",
    footerQuestions: "¿Aún tienes preguntas?",
    learnHowBtn: "Saber cómo",
    visitFaqBtn: "Visitar Preguntas Frecuentes"
  }
};

function MentorLandingPage() {
  const [lang, setLang] = useState<"English" | "Français" | "Español">("English");
  const navigate = useNavigate();
  const t = translations[lang];

  return (
    <div className="min-h-screen bg-white font-sans font-['Montserrat'] text-slate-800">
      {/* Top Banner */}
      <div className="w-full bg-[#E5E7EB] py-2 hidden md:block">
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

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-slate-200">
        <div className="mx-auto flex h-24 max-w-[1200px] items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="CareerBridge Logo" className="h-16 w-auto object-contain" />
          </Link>
          <nav className="hidden items-center gap-2 md:flex lg:gap-4">
            <a href="#" className="rounded-full bg-slate-50 px-5 py-2 text-sm font-semibold text-[#1e275d] transition-all hover:bg-slate-100">About</a>
            <a href="#" className="rounded-full bg-slate-50 px-5 py-2 text-sm font-semibold text-[#1e275d] transition-all hover:bg-slate-100">Get Involved</a>
            <a href="#" className="rounded-full bg-slate-50 px-5 py-2 text-sm font-semibold text-[#1e275d] transition-all hover:bg-slate-100">Contact Us</a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white py-24 px-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-[45%] bg-[#E5E7EB] rounded-l-[100px] z-0 hidden md:block"></div>
        <div className="mx-auto flex max-w-[1200px] flex-col md:flex-row items-center justify-between gap-12 relative z-10">
          <div className="flex-1 space-y-6">
            <h1 className="text-4xl font-bold leading-tight md:text-5xl text-[#1e275d]">
              {t.heroTitle}
            </h1>
            <div className="text-lg leading-relaxed text-slate-700">
              <p>{t.heroDesc}</p>
            </div>
            <Button 
              onClick={() => navigate({ to: "/mentor-form", state: { language: lang } })}
              className="mt-8 h-12 rounded-md bg-[#1e275d] px-8 text-base font-bold text-white transition-colors hover:bg-[#2c377c]"
            >
              {t.applyBtn}
            </Button>
          </div>

          <div className="flex-1 relative flex justify-end">
             <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xl w-full max-w-md relative border border-slate-100">
                <img 
                   src="/mentor-hero.jpg" 
                   alt="CareerBridge Professional Mentor" 
                   className="w-full aspect-square object-cover rounded-xl shadow-sm"
                   onError={(e) => { e.currentTarget.src = "/portrait-3.png"; }}
                />
             </div>
          </div>
        </div>
      </section>

      {/* How it Works Video Section */}
      <section className="bg-[#242A5C] text-white py-20 px-6">
         <div className="max-w-[1200px] mx-auto grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 text-slate-200">
               <h2 className="text-3xl font-bold text-white mb-6">{t.howItWorksTitle}</h2>
               <p dangerouslySetInnerHTML={{ __html: t.howItWorksP1.replace('Mentor Resources Portal', '<strong class="text-white">Mentor Resources Portal</strong>') }} />
               <p>{t.howItWorksP2}</p>
               <p>{t.howItWorksP3}</p>
               <Button className="mt-4 bg-[#5493C9] hover:bg-[#417CAE] text-white font-bold h-11 px-8 rounded-md">
                  {t.pathwayBtn}
               </Button>
            </div>
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
               <img src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80" alt="Video thumbnail" className="w-full" onError={(e) => e.currentTarget.src = "https://i.pravatar.cc/800x450?img=12"} />
            </div>
         </div>
      </section>

      {/* Eligibility Section */}
      <section className="bg-white py-20 px-6">
         <div className="max-w-[1200px] mx-auto">
            <h2 className="text-3xl font-bold text-[#1e275d] mb-6">{t.mentorsMustTitle}</h2>
            <ul className="space-y-4 list-disc pl-6 text-xl text-slate-700 max-w-3xl">
               <li>{t.req1}</li>
               <li>{t.req2}</li>
            </ul>
            <p className="mt-8 text-xl text-slate-700 max-w-4xl leading-relaxed">
               {t.reqContact} <a href="mailto:info@globalmentorship.org" className="text-[#5493C9] hover:underline">info@globalmentorship.org</a>.
            </p>
         </div>
      </section>

      {/* Footer Banner */}
      <section className="bg-[#242A5C] text-white py-12 px-6">
         <div className="max-w-[1000px] mx-auto grid md:grid-cols-2 gap-8 text-center md:text-left items-center justify-items-center">
            <div className="space-y-4 flex flex-col items-center">
               <h3 className="text-2xl font-bold">{t.footerImpact}</h3>
               <Button className="bg-[#5493C9] hover:bg-[#417CAE] text-white rounded-full px-8">{t.learnHowBtn}</Button>
            </div>
            <div className="space-y-4 flex flex-col items-center">
               <h3 className="text-2xl font-bold">{t.footerQuestions}</h3>
               <Button className="bg-[#5493C9] hover:bg-[#417CAE] text-white rounded-full px-8">{t.visitFaqBtn}</Button>
            </div>
         </div>
      </section>
      
      {/* Actual Footer */}
      <footer className="bg-[#EFA146] text-[#1e275d] py-16 px-6">
         <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 md:col-span-1">
               <Link to="/" className="inline-block">
                 <img src="/logo.png" alt="CareerBridge" className="h-16 w-auto object-contain bg-white rounded-lg p-1.5 shadow" />
               </Link>
            </div>
            <div className="space-y-3 font-medium text-slate-800">
               <p><a href="#">About GMI</a></p>
               <p><a href="#">News</a></p>
               <p><a href="#">Contact Us</a></p>
               <p><a href="#">Code of Conduct</a></p>
            </div>
            <div className="space-y-3 font-medium text-slate-800">
               <p><a href="#">Student Portal</a></p>
               <p><a href="#">Mentor Portal</a></p>
               <p><a href="#">Privacy Policy</a></p>
               <p><a href="#">Whistleblower Policy</a></p>
               <p><a href="#">Document retention and<br/>destruction policy</a></p>
            </div>
            <div className="col-span-2 md:col-span-1 space-y-3">
               <h4 className="font-bold text-lg">Contact Us</h4>
               <p className="text-slate-800">info@globalmentorship.org</p>
               <p className="text-slate-800 font-bold mt-4">15600 NE 8th St.<br/>Suite B1-800<br/>Bellevue, WA 98008, USA</p>
            </div>
         </div>
      </footer>
    </div>
  );
}
