import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Globe, Menu, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/register")({
  component: GMILandingPage,
});

const translations = {
  English: {
    applyTitle: "Apply for Mentorship",
    applySubtitle: "Unlock Your Potential with Personalized Mentorship",
    applyP1: "Starting your career can feel overwhelming—but you don't have to do it alone.",
    applyP2: "GMI connects students with experienced professionals who provide guidance, support, and workplace insights to help you transition confidently from education to employment.",
    applyBtn: "Apply",
    quoteText: "Connecting with such a motivating and accomplished person such as Alexandra has had such a profound impact on my professional journey. Thanks to her guidance, I now feel much more confident about applying for jobs that align with my career goals and aspirations.",
    quoteAuthor: "Jennifer O., El Salvador",
    quoteDesc: "Aspiring Business Engineer & GMI Program Graduate",
    howItWorks: "How It Works",
    step1Title: "1. Apply",
    step1Desc: "Submit your application to be matched with a mentor. GMI will notify you when your application has been approved.",
    step2Title: "2. Respond",
    step2Desc: "Check your email regularly for next steps and respond right away to requests for information.",
    step3Title: "3. Complete orientation",
    step3Desc: "Once approved, complete the interactive online orientation before you receive your mentor assignment.",
    step4Title: "4. Meet your mentor",
    step4Desc: "You and your mentor will work together to help you build confidence, refine your career goals, and prepare for success.",
    whyJoin: "Why Join the GMI Mentorship Program?",
    why1: "Personalized Mentorship: Work one-on-one with an experienced mentor who will guide you through career planning, resume/CV building, and interview preparation.",
    why2: "Career Readiness: Gain practical skills that will set you apart in the job market, from networking strategies to professional communication.",
    why3: "Industry Insights: Learn from professionals across different fields who can offer real-world advice tailored to your aspirations.",
    why4: "Global Connections: Join a network of mentors and peers from around the world, expanding your professional opportunities and perspectives.",
    why5: "Flexible & Free: Our mentorship program consists of 10 one-hour sessions designed to fit into your schedule. It's completely free for students.",
    eligibilityTitle: "Student Eligibility & Requirements",
    eligibilityItems: [
      "Proficient in English, Spanish or French",
      "Access to a video capable PC with a stable internet, not just a smartphone",
      "Can commit to actively engage in all 10 one-hour virtual sessions with your mentor",
      "Currently enrolled in school and will complete degree or certificate program within two years or has completed a degree or certificate program within the last two years and is still searching for first career job (Waived for displaced learners)",
      "First-generation college student or qualifies/qualified for educational financial aid (Waived for displaced learners)",
      "18 years old or older at time of application"
    ],
  },
  Français: {
    applyTitle: "Postuler pour le Mentorat",
    applySubtitle: "Libérez votre potentiel grâce à un mentorat personnalisé",
    applyP1: "Commencer sa carrière peut sembler accablant, mais vous n'avez pas à le faire seul.",
    applyP2: "GMI met en relation les étudiants avec des professionnels expérimentés qui offrent conseils, soutien et connaissances du monde du travail pour vous aider à passer avec confiance de l'éducation à l'emploi.",
    applyBtn: "Postuler",
    quoteText: "Se connecter avec une personne aussi motivante et accomplie qu'Alexandra a eu un impact profond sur mon parcours professionnel. Grâce à ses conseils, je me sens maintenant beaucoup plus confiante pour postuler à des emplois qui correspondent à mes objectifs de carrière et à mes aspirations.",
    quoteAuthor: "Jennifer O., Le Salvador",
    quoteDesc: "Future ingénieure d'affaires et diplômée du programme GMI",
    howItWorks: "Comment ça marche",
    step1Title: "1. Postuler",
    step1Desc: "Soumettez votre candidature. GMI vous informera de son approbation.",
    step2Title: "2. Répondre",
    step2Desc: "Consultez vos emails régulièrement et répondez rapidement aux demandes.",
    step3Title: "3. Orientation",
    step3Desc: "Une fois approuvé, terminez l'orientation en ligne avant de recevoir votre mentor.",
    step4Title: "4. Rencontrer",
    step4Desc: "Travaillez avec votre mentor pour atteindre vos objectifs de carrière.",
    whyJoin: "Pourquoi rejoindre le programme GMI ?",
    why1: "Mentorat personnalisé : Travaillez avec un mentor expérimenté.",
    why2: "Préparation à la carrière : Acquérez des compétences pratiques.",
    why3: "Aperçus de l'industrie : Apprenez des professionnels du monde réel.",
    why4: "Connexions mondiales : Rejoignez un réseau international.",
    why5: "Flexible et gratuit : 10 sessions gratuites d'une heure.",
    eligibilityTitle: "Admissibilité et exigences",
    eligibilityItems: [
      "Maîtrise de l'anglais, de l'espagnol ou du français",
      "Accès à un PC avec vidéo et internet stable",
      "Peut s'engager pour les 10 sessions d'une heure",
      "Actuellement inscrit à l'école ou diplômé récemment",
      "Étudiant de première génération ou éligible à une aide",
      "Âgé de 18 ans ou plus"
    ],
  },
  Español: {
    applyTitle: "Solicitar Mentoría",
    applySubtitle: "Desbloquee su potencial con mentoría personalizada",
    applyP1: "Comenzar su carrera puede parecer abrumador, pero no tiene que hacerlo solo.",
    applyP2: "GMI conecta a estudiantes con profesionales experimentados que brindan orientación, apoyo y conocimientos del lugar de trabajo para ayudarlo a hacer la transición con confianza de la educación al empleo.",
    applyBtn: "Solicitar",
    quoteText: "Conectarme con una persona tan motivadora y exitosa como Alexandra ha tenido un impacto profundo en mi trayectoria profesional. Gracias a su orientación, ahora me siento mucho más segura de postularme a trabajos que se alineen con mis metas profesionales y aspiraciones.",
    quoteAuthor: "Jennifer O., El Salvador",
    quoteDesc: "Aspirante a ingeniera comercial y graduada del programa GMI",
    howItWorks: "Cómo Funciona",
    step1Title: "1. Solicitar",
    step1Desc: "Envíe su solicitud para ser emparejado con un mentor.",
    step2Title: "2. Responder",
    step2Desc: "Revise su correo electrónico regularmente.",
    step3Title: "3. Orientación",
    step3Desc: "Complete la orientación en línea interactiva.",
    step4Title: "4. Conocer",
    step4Desc: "Trabaje con su mentor para prepararse para el éxito.",
    whyJoin: "¿Por qué unirse al programa GMI?",
    why1: "Mentoría personalizada: Trabaje de manera individual con un mentor.",
    why2: "Preparación profesional: Obtenga habilidades prácticas.",
    why3: "Perspectivas de la industria: Aprenda de profesionales.",
    why4: "Conexiones globales: Únase a una red mundial.",
    why5: "Flexible y Gratis: 10 sesiones diseñadas para adaptarse a su horario.",
    eligibilityTitle: "Elegibilidad y Requisitos del Estudiante",
    eligibilityItems: [
      "Dominio del inglés, español o francés",
      "Acceso a un PC con video y buena conexión a internet",
      "Puede comprometerse a participar en las 10 sesiones",
      "Actualmente matriculado en la escuela o graduado reciente",
      "Estudiante universitario de primera generación",
      "18 años o más al momento de la solicitud"
    ],
  }
};

function GMILandingPage() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"English" | "Français" | "Español">("English");
  const navigate = useNavigate();
  
  const t = translations[lang];

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans font-['Montserrat'] text-slate-800">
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
      <section className="bg-[#040D27] text-white py-20 px-6">
        <div className="mx-auto flex max-w-[1200px] flex-col md:flex-row items-center justify-between gap-12">
          <div className="flex-1 space-y-6">
            <h1 className="text-5xl font-bold leading-tight md:text-6xl">
              {t.applyTitle.split(" ").map((word, i) => (
                <span key={i}>{word} {i === 1 && <br/>}</span>
              ))}
            </h1>
            <h2 className="text-2xl font-bold md:text-3xl text-white">
              {t.applySubtitle}
            </h2>
            <div className="text-lg leading-relaxed text-slate-300 max-w-lg">
              <p className="mb-4">{t.applyP1}</p>
              <p>{t.applyP2}</p>
            </div>
            {/* The Apply button navigates to the form page and passes the selected language via state */}
            <Button 
              onClick={() => navigate({ to: "/application-form", state: { language: lang } })}
              className="mt-8 h-12 rounded-md bg-white px-10 text-base font-bold text-[#1e275d] transition-colors hover:bg-slate-100"
            >
              {t.applyBtn}
            </Button>
          </div>

          <div className="flex-1 relative mt-16 md:mt-0">
             {/* Quote Card */}
             <div className="relative rounded-[2rem] bg-white p-10 md:p-14 text-[#1e275d] shadow-2xl mr-8 ml-8">
                {/* Quote marks */}
                <div className="absolute -left-10 top-10 text-[100px] font-serif text-[#ed8a22] leading-none drop-shadow-md">
                   “
                </div>
                <div className="absolute -right-8 bottom-10 text-[100px] font-serif text-[#ed8a22] leading-none drop-shadow-md">
                   ”
                </div>
                <p className="text-lg md:text-xl font-medium leading-relaxed relative z-10">
                  {t.quoteText}
                </p>
                <div className="mt-8">
                  <p className="text-xl font-bold">{t.quoteAuthor}</p>
                  <p className="text-slate-600 mt-1 text-lg">{t.quoteDesc}</p>
                </div>
             </div>
             
             {/* Profile Picture overlapping */}
             <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full overflow-hidden border-4 border-[#040D27]">
                <img 
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80" 
                  alt={t.quoteAuthor}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => { e.currentTarget.src = "https://i.pravatar.cc/300?img=5"; }}
                />
             </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="bg-[#4a8bc2] text-white py-16 mt-16">
         <div className="max-w-[1200px] mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold mb-12">{t.howItWorks}</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
               <div>
                  <h3 className="font-bold text-xl mb-3">{t.step1Title}</h3>
                  <p className="text-sm opacity-90">{t.step1Desc}</p>
               </div>
               <div>
                  <h3 className="font-bold text-xl mb-3">{t.step2Title}</h3>
                  <p className="text-sm opacity-90">{t.step2Desc}</p>
               </div>
               <div>
                  <h3 className="font-bold text-xl mb-3">{t.step3Title}</h3>
                  <p className="text-sm opacity-90">{t.step3Desc}</p>
               </div>
               <div>
                  <h3 className="font-bold text-xl mb-3">{t.step4Title}</h3>
                  <p className="text-sm opacity-90">{t.step4Desc}</p>
               </div>
            </div>
         </div>
      </section>

      {/* Why Join Section */}
      <section className="bg-white py-16">
         <div className="max-w-[1200px] mx-auto px-6">
            <h2 className="text-3xl font-bold text-[#1e275d] mb-10">{t.whyJoin}</h2>
            <div className="space-y-4">
               {[t.why1, t.why2, t.why3, t.why4, t.why5].map((text, i) => (
                  <div key={i} className="bg-[#4a8bc2] text-white rounded-lg p-5 shadow-sm text-sm md:text-base">
                     <span className="mr-2">•</span> <span dangerouslySetInnerHTML={{ __html: text.replace(/:/g, ':</strong>').replace(/^/g, '<strong>') }} />
                  </div>
               ))}
            </div>
         </div>
      </section>

      {/* Eligibility Section */}
      <section className="bg-white py-16 border-t border-slate-100">
         <div className="max-w-[1200px] mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
            <div>
               <h2 className="text-3xl font-bold text-[#1e275d] mb-8">{t.eligibilityTitle}</h2>
               <ul className="space-y-3 list-disc pl-5 text-slate-700">
                  {t.eligibilityItems.map((item, i) => (
                     <li key={i}>{item}</li>
                  ))}
               </ul>
            </div>
            <div className="bg-slate-500 rounded-xl aspect-video flex items-center justify-center text-white relative shadow-lg overflow-hidden">
               <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-6 text-center">
                  <div className="bg-black/60 rounded-xl p-4 mb-2">
                     <Lock className="size-8 text-white/80" />
                  </div>
                  <p className="font-bold text-white bg-black/80 px-4 py-1 rounded">Please accept cookies to access this content</p>
               </div>
            </div>
         </div>
      </section>
    </div>
  );
}
