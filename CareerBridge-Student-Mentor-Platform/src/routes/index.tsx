import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Sparkles, Video, Route as RouteIcon, Timer, BookOpen, ShieldCheck,
  Globe, Menu, Check, Facebook, Instagram, Linkedin, ArrowRight,
  GraduationCap, Users, Shield, ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  landingTranslations,
  type Language
} from "@/data/landingTranslations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CareerBridge — Student Mentorship & Career Guidance" },
      { name: "description", content: "CareerBridge matches students with industry mentors, runs live mock interviews and tracks the full mentorship journey to job-ready." },
      { property: "og:title", content: "CareerBridge — Student Mentorship & Career Guidance" },
      { property: "og:description", content: "Intelligent mentor matching, live mock interviews and a guided mentorship journey for students." },
    ],
  }),
  component: Landing,
});

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState<Language>("en");

  // Load language preference from localStorage if set
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("careerbridge.lang") as Language;
      if (savedLang && landingTranslations[savedLang]) {
        setCurrentLang(savedLang);
      }
    } catch {
      /* ignore storage read error */
    }
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    try {
      localStorage.setItem("careerbridge.lang", lang);
    } catch {
      /* ignore storage write error */
    }
  };

  const t = landingTranslations[currentLang] || landingTranslations.en;

  const features = [
    { icon: Sparkles, title: t.features.matchingTitle, body: t.features.matchingBody },
    { icon: Video, title: t.features.interviewsTitle, body: t.features.interviewsBody },
    { icon: RouteIcon, title: t.features.journeyTitle, body: t.features.journeyBody },
    { icon: Timer, title: t.features.trackingTitle, body: t.features.trackingBody },
    { icon: BookOpen, title: t.features.resourcesTitle, body: t.features.resourcesBody },
    { icon: ShieldCheck, title: t.features.adminTitle, body: t.features.adminBody },
  ];

  const steps = [
    { n: "01", title: t.howItWorks.step1Title, body: t.howItWorks.step1Body },
    { n: "02", title: t.howItWorks.step2Title, body: t.howItWorks.step2Body },
    { n: "03", title: t.howItWorks.step3Title, body: t.howItWorks.step3Body },
    { n: "04", title: t.howItWorks.step4Title, body: t.howItWorks.step4Body },
  ];

  const stats = [
    { value: "612", label: t.stats.studentsMentored },
    { value: "110", label: t.stats.industryMentors },
    { value: "4.8 / 5", label: t.stats.avgRating },
    { value: "6h", label: t.stats.medianResponse },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans text-slate-800">
      {/* Top Banner with Language Selector and 3 Separate Portal Access Links */}
      <div className="w-full bg-[#E5E9EE] py-2 border-b border-slate-300/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#1e275d]">
            <span>CareerBridge Portal Access</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Functional Language Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded bg-[#1e275d] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#151c4a] focus:outline-none"
                >
                  <Globe className="size-3.5" />
                  <span>{t.langName}</span>
                  <ChevronDown className="size-3 text-white/80" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36 bg-white shadow-md border">
                <DropdownMenuItem
                  className={`cursor-pointer text-xs font-medium ${currentLang === 'en' ? 'bg-primary/10 text-primary font-bold' : ''}`}
                  onClick={() => handleLanguageChange("en")}
                >
                  English
                </DropdownMenuItem>
                <DropdownMenuItem
                  className={`cursor-pointer text-xs font-medium ${currentLang === 'fr' ? 'bg-primary/10 text-primary font-bold' : ''}`}
                  onClick={() => handleLanguageChange("fr")}
                >
                  Français
                </DropdownMenuItem>
                <DropdownMenuItem
                  className={`cursor-pointer text-xs font-medium ${currentLang === 'es' ? 'bg-primary/10 text-primary font-bold' : ''}`}
                  onClick={() => handleLanguageChange("es")}
                >
                  Español
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Portal 1: Student Portal */}
            <Link
              to="/student/login"
              className="flex items-center gap-1 rounded bg-[#3a93d3] px-3 sm:px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2b7cb7] shadow-xs"
            >
              <GraduationCap className="size-3.5 hidden sm:inline" />
              <span>{t.nav.studentPortal}</span>
            </Link>

            {/* Portal 2: Mentor Portal */}
            <Link
              to="/mentor/login"
              className="flex items-center gap-1 rounded bg-[#2c3e50] px-3 sm:px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1a252f] shadow-xs"
            >
              <Users className="size-3.5 hidden sm:inline" />
              <span>{t.nav.mentorPortal}</span>
            </Link>

            {/* Portal 3: Admin Login */}
            <Link
              to="/admin/login"
              className="flex items-center gap-1 rounded bg-[#1e275d] px-3 sm:px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#12183a] shadow-xs"
            >
              <Shield className="size-3.5 hidden sm:inline" />
              <span>{t.nav.adminLogin}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header with Larger Prominent CareerBridge Logo */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-xs border-b border-slate-200">
        <div className="mx-auto flex h-24 max-w-7xl items-center justify-between px-6">
          {/* Enhanced Larger Logo */}
          <Link to="/" className="flex items-center gap-3 py-2 group">
            <img
              src="/logo.png"
              alt="CareerBridge Logo"
              className="h-16 sm:h-20 w-auto object-contain transition-transform group-hover:scale-[1.02]"
            />
          </Link>

          <nav className="hidden items-center gap-3 md:flex lg:gap-4">
            <a
              href="#features"
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#1e275d] hover:bg-slate-100 transition-colors"
            >
              {t.nav.about}
            </a>
            <a
              href="#how-it-works"
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#1e275d] hover:bg-slate-100 transition-colors"
            >
              {t.nav.getInvolved}
            </a>
            <Link
              to="/contact"
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#1e275d] hover:bg-slate-100 transition-colors"
            >
              {t.nav.contactUs}
            </Link>
          </nav>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 bg-white">
              <SheetTitle className="text-left font-bold text-lg text-[#1e275d]">CareerBridge Menu</SheetTitle>
              <div className="mt-6 flex flex-col gap-3">
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-4 py-2.5 font-medium text-[#1e275d] hover:bg-slate-50"
                >
                  {t.nav.about}
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-4 py-2.5 font-medium text-[#1e275d] hover:bg-slate-50"
                >
                  {t.nav.getInvolved}
                </a>
                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-4 py-2.5 font-medium text-[#1e275d] hover:bg-slate-50"
                >
                  {t.nav.contactUs}
                </Link>

                <div className="my-2 border-t border-slate-200"></div>
                <p className="px-4 text-xs font-bold uppercase tracking-wider text-slate-400">Portals</p>

                <Link
                  to="/student/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-[#3a93d3] px-4 py-2.5 text-sm font-semibold text-white flex items-center gap-2"
                >
                  <GraduationCap className="size-4" /> {t.nav.studentPortal}
                </Link>
                <Link
                  to="/mentor/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-[#2c3e50] px-4 py-2.5 text-sm font-semibold text-white flex items-center gap-2"
                >
                  <Users className="size-4" /> {t.nav.mentorPortal}
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-[#1e275d] px-4 py-2.5 text-sm font-semibold text-white flex items-center gap-2"
                >
                  <Shield className="size-4" /> {t.nav.adminLogin}
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative h-[620px] w-full overflow-hidden bg-slate-900 md:h-[720px]">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src="/hero-bg.png"
            alt="Smiling mentee"
            className="h-full w-full object-cover object-right md:object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/50 to-transparent"></div>
        </div>

        {/* Hero Content with Live Translations */}
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-6 md:px-12">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl md:text-[62px]">
              {t.hero.title}
            </h1>
            <p className="mt-6 text-lg text-white/90 leading-relaxed font-normal">
              {t.hero.subtitle}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/register" state={{ role: "student" }}>
                <Button className="h-12 rounded-lg bg-[#f29f45] px-8 text-base font-bold text-[#1e275d] transition-colors hover:bg-[#de8d35] shadow-md">
                  {t.hero.applyBtn}
                </Button>
              </Link>
              <Link to="/mentor-landing">
                <Button className="h-12 rounded-lg bg-[#1e275d] px-8 text-base font-semibold text-white transition-colors hover:bg-[#151c4a] border border-white/20 shadow-md">
                  {t.hero.mentorBtn}
                </Button>
              </Link>
            </div>

            <div className="mt-12 flex items-center gap-4 text-white">
              <span className="text-sm font-medium">{t.hero.followUs}</span>
              <a href="#" className="flex size-8 items-center justify-center rounded-sm bg-[#0077b5] text-white hover:bg-[#005e93]" aria-label="LinkedIn">
                <Linkedin className="size-4" />
              </a>
              <a href="#" className="flex size-8 items-center justify-center rounded-sm bg-gradient-to-tr from-[#f09433] via-[#e6683c] to-[#bc1888] text-white hover:opacity-90" aria-label="Instagram">
                <Instagram className="size-4" />
              </a>
              <a href="#" className="flex size-8 items-center justify-center rounded-sm bg-[#1877f2] text-white hover:bg-[#0c59bb]" aria-label="Facebook">
                <Facebook className="size-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Mentorship Worldwide Section */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="grid gap-16 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-[#1e275d] md:text-4xl lg:text-5xl">
              {t.worldwide.title}
            </h2>
            <div className="mt-8 space-y-6 text-lg text-slate-700 leading-relaxed">
              <p>{t.worldwide.p1}</p>
              <p>{t.worldwide.p2}</p>
              <p>{t.worldwide.p3}</p>
            </div>
          </div>
          <div className="relative">
            <img src="/portrait-grid.png" alt="Diverse professional mentors and mentees" className="w-full shadow-lg rounded-xl" />
          </div>
        </div>
      </section>

      {/* Meet Our Community Section */}
      <section className="bg-white py-24 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-4xl font-bold tracking-tight text-[#1e275d]">
            {t.community.title}
          </h2>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {/* Card 1 */}
            <div className="flex flex-col overflow-hidden rounded-2xl bg-[#f29f45] shadow-lg transition-transform hover:-translate-y-1">
              <div className="bg-gradient-to-t from-[#f29f45] to-[#fdebd7] pt-8">
                <img src="/portrait-1.png" alt="Aurore V." className="mx-auto h-64 w-full object-cover object-top" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-8 text-center text-[#1e275d]">
                <p className="text-base font-semibold leading-relaxed">
                  {t.community.quote1}
                </p>
                <div className="mt-8">
                  <p className="text-lg font-extrabold">Aurore V.</p>
                  <p className="text-sm font-medium">Canada · Expedia Mentor</p>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className="flex flex-col overflow-hidden rounded-2xl bg-[#f29f45] shadow-lg transition-transform hover:-translate-y-1">
              <div className="bg-gradient-to-t from-[#f29f45] to-[#fdebd7] pt-8">
                <img src="/portrait-2.png" alt="Mala D." className="mx-auto h-64 w-full object-cover object-top" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-8 text-center text-[#1e275d]">
                <p className="text-base font-semibold leading-relaxed">
                  {t.community.quote2}
                </p>
                <div className="mt-8">
                  <p className="text-lg font-extrabold">Mala D.</p>
                  <p className="text-sm font-medium">Nepal · Program Graduate</p>
                </div>
              </div>
            </div>

            {/* Card 3 */}
            <div className="flex flex-col overflow-hidden rounded-2xl bg-[#f29f45] shadow-lg transition-transform hover:-translate-y-1">
              <div className="bg-gradient-to-t from-[#f29f45] to-[#fdebd7] pt-8">
                <img src="/portrait-3.png" alt="Daniella D." className="mx-auto h-64 w-full object-cover object-top" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-8 text-center text-[#1e275d]">
                <p className="text-base font-semibold leading-relaxed">
                  {t.community.quote3}
                </p>
                <div className="mt-8">
                  <p className="text-lg font-extrabold">Daniella D.</p>
                  <p className="text-sm font-medium">USA · Program Graduate</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="max-w-3xl">
          <h2 className="text-4xl font-bold tracking-tight text-[#1e275d]">{t.features.title}</h2>
          <p className="mt-4 text-lg text-slate-600">{t.features.subtitle}</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="border-none shadow-sm transition-all hover:shadow-md bg-white">
              <CardContent className="p-8">
                <span className="flex size-12 items-center justify-center rounded-xl bg-[#e8eff5] text-[#3a93d3]">
                  <f.icon className="size-6" />
                </span>
                <h3 className="mt-6 text-xl font-bold text-[#1e275d]">{f.title}</h3>
                <p className="mt-3 text-slate-600 leading-relaxed text-sm">{f.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="bg-[#1e275d] py-24 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-4xl font-bold tracking-tight">{t.howItWorks.title}</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n} className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
                <p className="text-3xl font-extrabold text-[#f29f45]">{s.n}</p>
                <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                <p className="mt-3 text-white/80 leading-relaxed text-sm">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact Stats */}
      <section id="impact" className="mx-auto max-w-7xl px-6 py-24">
        <div className="grid gap-8 rounded-3xl bg-white p-12 shadow-sm border border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-5xl font-extrabold tracking-tight text-[#3a93d3]">{s.value}</p>
              <p className="mt-2 font-semibold text-[#1e275d] uppercase tracking-wide text-xs">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 overflow-hidden rounded-3xl bg-gradient-to-r from-[#1e275d] to-[#2c377c] text-white shadow-xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 p-12 md:p-16">
            <div>
              <h3 className="text-3xl font-bold tracking-tight md:text-4xl">{t.cta.title}</h3>
              <p className="mt-4 text-lg text-white/85">{t.cta.subtitle}</p>
            </div>
            <Link to="/register">
              <Button size="lg" className="h-14 rounded-full bg-[#f29f45] px-10 text-lg font-bold text-[#1e275d] hover:bg-[#de8d35] shadow-lg">
                {t.cta.btn} <ArrowRight className="ml-2 size-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#E8E8E8] py-16 border-t border-slate-300">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="CareerBridge Logo" className="h-12 w-auto object-contain" />
            </div>
            <p className="mt-4 text-slate-600 leading-relaxed text-sm">{t.footer.tagline}</p>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#1e275d]">{t.footer.portals}</p>
            <ul className="mt-4 space-y-3 font-medium text-slate-600 text-sm">
              <li>
                <Link to="/student/login" className="hover:text-[#3a93d3] flex items-center gap-1.5">
                  <GraduationCap className="size-3.5" /> {t.footer.studentPortal}
                </Link>
              </li>
              <li>
                <Link to="/mentor/login" className="hover:text-[#3a93d3] flex items-center gap-1.5">
                  <Users className="size-3.5" /> {t.footer.mentorPortal}
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#3a93d3] flex items-center gap-1.5">
                  <Shield className="size-3.5" /> {t.footer.adminConsole}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#1e275d]">Get Started</p>
            <ul className="mt-4 space-y-3 font-medium text-slate-600 text-sm">
              <li><Link to="/register" state={{ role: "student" }} className="hover:text-[#3a93d3]">{t.footer.applyAsStudent}</Link></li>
              <li><Link to="/mentor-landing" className="hover:text-[#3a93d3]">{t.footer.becomeMentor}</Link></li>
              <li><Link to="/contact" className="hover:text-[#3a93d3]">{t.nav.contactUs}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#1e275d]">Direct Access</p>
            <div className="mt-4 space-y-2">
              <Link to="/student/login" className="block text-xs font-semibold text-primary hover:underline">
                → Student Workspace
              </Link>
              <Link to="/mentor/login" className="block text-xs font-semibold text-primary hover:underline">
                → Mentor Workspace
              </Link>
              <Link to="/admin/login" className="block text-xs font-semibold text-primary hover:underline">
                → Admin Console
              </Link>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-16 max-w-7xl border-t border-slate-300 px-6 pt-8 text-center text-sm font-medium text-slate-500">
          {t.footer.copyright}
        </div>
      </footer>
    </div>
  );
}
