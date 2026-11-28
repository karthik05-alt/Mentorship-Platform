export type Language = "en" | "fr" | "es";

export interface Translation {
  langName: string;
  nav: {
    studentPortal: string;
    mentorPortal: string;
    adminLogin: string;
    about: string;
    getInvolved: string;
    contactUs: string;
    donate: string;
  };
  hero: {
    title: string;
    subtitle: string;
    applyBtn: string;
    mentorBtn: string;
    followUs: string;
  };
  worldwide: {
    title: string;
    p1: string;
    p2: string;
    p3: string;
  };
  community: {
    title: string;
    quote1: string;
    quote2: string;
    quote3: string;
  };
  features: {
    title: string;
    subtitle: string;
    matchingTitle: string;
    matchingBody: string;
    interviewsTitle: string;
    interviewsBody: string;
    journeyTitle: string;
    journeyBody: string;
    trackingTitle: string;
    trackingBody: string;
    resourcesTitle: string;
    resourcesBody: string;
    adminTitle: string;
    adminBody: string;
  };
  howItWorks: {
    title: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    step4Title: string;
    step4Body: string;
  };
  stats: {
    studentsMentored: string;
    industryMentors: string;
    avgRating: string;
    medianResponse: string;
  };
  cta: {
    title: string;
    subtitle: string;
    btn: string;
  };
  footer: {
    tagline: string;
    portals: string;
    studentPortal: string;
    mentorPortal: string;
    adminConsole: string;
    applyAsStudent: string;
    becomeMentor: string;
    copyright: string;
  };
}

export const landingTranslations: Record<Language, Translation> = {
  en: {
    langName: "English",
    nav: {
      studentPortal: "Student Portal",
      mentorPortal: "Mentor Portal",
      adminLogin: "Admin Login",
      about: "About",
      getInvolved: "Get Involved",
      contactUs: "Contact Us",
      donate: "Donate"
    },
    hero: {
      title: "Scaling human connection for the workforce of the future",
      subtitle: "Connect with dedicated industry mentors, build career confidence, and transition successfully into your professional journey.",
      applyBtn: "Apply for Mentorship",
      mentorBtn: "Become a Mentor",
      followUs: "Follow Us"
    },
    worldwide: {
      title: "Career Mentorship for First-Generation, Low-Income, and Refugee Students Worldwide",
      p1: "Every year, more than 45 million young people graduate from degree-seeking programs. Yet too many remain unemployed. They have talent and education, but lack the networks, confidence, and career-readiness skills needed to secure their first professional job.",
      p2: "CareerBridge Initiative bridges this gap by matching first-generation, low-income, and refugee students with dedicated mentors who provide personalized, one-to-one career coaching during the critical transition from education to employment.",
      p3: "Our virtual mentorship model ensures that students anywhere in the world can access structured guidance, build essential job readiness skills, and expand their professional network, creating the foundation for long-term career success."
    },
    community: {
      title: "Meet Our Community",
      quote1: `"Guiding my mentees to find their paths, helping them build confidence, and caring about their experiences has been incredibly rewarding. I hope I've helped them as much as they've inspired me!"`,
      quote2: `"Mentorship has been an incredibly rewarding part of my journey. My mentors' guidance has been invaluable in shaping my career, and I strive to pass that same value on to others."`,
      quote3: `"My mentor's guidance has been invaluable, equipping me with essential skills that have been instrumental in securing my internship at Stone Alliance Group."`
    },
    features: {
      title: "Everything a mentorship program needs",
      subtitle: "Built for students, mentors and program administrators — one clean workspace each.",
      matchingTitle: "Intelligent Mentor Matching",
      matchingBody: "Weighted scoring across domain, skills, goals, experience and availability surfaces the mentors who actually fit.",
      interviewsTitle: "Live Mock Interviews",
      interviewsBody: "Book technical, HR, behavioral or mixed rounds and receive a structured multi-factor evaluation.",
      journeyTitle: "Mentorship Journey",
      journeyBody: "A structured milestone track from onboarding to certificate, with live progress at every stage.",
      trackingTitle: "Response Time Tracking",
      trackingBody: "Communication health is monitored, keeping mentors and students actively engaged.",
      resourcesTitle: "Curated Resource Library",
      resourcesBody: "Interview, resume, LinkedIn, coding, and career development playbooks.",
      adminTitle: "Admin Oversight",
      adminBody: "Program analytics, mentor management and mentorship health in one unified console."
    },
    howItWorks: {
      title: "How it works",
      step1Title: "Create your profile",
      step1Body: "Share your domain, skills and career goal in under five minutes.",
      step2Title: "Get matched",
      step2Body: "Review ranked mentors with a transparent score breakdown.",
      step3Title: "Meet and practise",
      step3Body: "Run sessions and live mock interviews with real feedback.",
      step4Title: "Graduate job-ready",
      step4Body: "Complete the journey and earn your mentorship certificate."
    },
    stats: {
      studentsMentored: "Students mentored",
      industryMentors: "Industry mentors",
      avgRating: "Average mentor rating",
      medianResponse: "Median response time"
    },
    cta: {
      title: "Ready to meet your mentor?",
      subtitle: "Join the CareerBridge cohort today and accelerate your career path.",
      btn: "Get Started"
    },
    footer: {
      tagline: "Scaling human connection for the workforce of the future.",
      portals: "Access Portals",
      studentPortal: "Student Workspace",
      mentorPortal: "Mentor Workspace",
      adminConsole: "Admin Console",
      applyAsStudent: "Apply as Student",
      becomeMentor: "Become a Mentor",
      copyright: "© 2026 CareerBridge Initiative. All rights reserved."
    }
  },

  fr: {
    langName: "Français",
    nav: {
      studentPortal: "Portail Étudiant",
      mentorPortal: "Portail Mentor",
      adminLogin: "Connexion Admin",
      about: "À propos",
      getInvolved: "S’engager",
      contactUs: "Nous contacter",
      donate: "Faire un don"
    },
    hero: {
      title: "Développer les liens humains pour la main-d’œuvre de demain",
      subtitle: "Connectez-vous avec des mentors dévoués du secteur, développez votre confiance et réussissez votre insertion professionnelle.",
      applyBtn: "Postuler au mentorat",
      mentorBtn: "Devenir mentor",
      followUs: "Suivez-nous"
    },
    worldwide: {
      title: "Mentorat professionnel pour les étudiants de première génération, à faible revenu et réfugiés",
      p1: "Chaque année, plus de 45 millions de jeunes obtiennent un diplôme. Pourtant, un trop grand nombre reste sans emploi. Ils ont le talent et l'éducation, mais manquent de réseau et de préparation pour décrocher leur premier emploi.",
      p2: "L'Initiative CareerBridge comble ce fossé en mettant en relation des étudiants méritants avec des mentors industriels bénévoles pour un accompagnement individualisé vers l'emploi.",
      p3: "Notre modèle virtuel garantit que les étudiants du monde entier peuvent accéder à des conseils structurés, renforcer leurs compétences professionnelles et élargir leur réseau."
    },
    community: {
      title: "Rencontrez notre communauté",
      quote1: `"Guider mes mentorés pour trouver leur voie, les aider à prendre confiance et être à l'écoute de leurs expériences a été incroyablement enrichissant !"`,
      quote2: `"Le mentorat a été une étape clé de mon parcours. Les conseils de mes mentors ont façonné ma carrière et je m'efforce de transmettre la même valeur."`,
      quote3: `"L'accompagnement de mon mentor a été inestimable, me préparant avec les compétences clés nécessaires pour décrocher mon stage chez Stone Alliance Group."`
    },
    features: {
      title: "Tout ce dont un programme de mentorat a besoin",
      subtitle: "Conçu pour les étudiants, les mentors et les administrateurs — un espace dédié pour chacun.",
      matchingTitle: "Jumelage intelligent de mentors",
      matchingBody: "Un score pondéré selon le domaine, les compétences et les objectifs pour identifier le mentor idéal.",
      interviewsTitle: "Entretiens blancs en direct",
      interviewsBody: "Réservez des simulations techniques, RH ou comportementales et recevez une évaluation structurée.",
      journeyTitle: "Parcours de mentorat",
      journeyBody: "Un parcours par jalons, de l'inscription à la certification avec suivi en direct de vos progrès.",
      trackingTitle: "Suivi du temps de réponse",
      trackingBody: "La réactivité des échanges est mesurée pour garantir un accompagnement actif.",
      resourcesTitle: "Bibliothèque de ressources",
      resourcesBody: "Guides pratiques d'entretien, de CV, de LinkedIn et de développement professionnel.",
      adminTitle: "Supervision administrative",
      adminBody: "Analyses de programme, gestion des mentors et état du mentorat sur une console unifiée."
    },
    howItWorks: {
      title: "Comment ça marche",
      step1Title: "Créez votre profil",
      step1Body: "Indiquez votre domaine, vos compétences et votre objectif de carrière en moins de 5 minutes.",
      step2Title: "Trouvez votre mentor",
      step2Body: "Consultez les mentors recommandés avec une décomposition transparente du score.",
      step3Title: "Rencontrez et pratiquez",
      step3Body: "Effectuez des sessions individuelles et des simulations d'entretiens avec des retours concrets.",
      step4Title: "Prêt pour l'emploi",
      step4Body: "Terminez votre parcours et obtenez votre certificat de mentorat CareerBridge."
    },
    stats: {
      studentsMentored: "Étudiants accompagnés",
      industryMentors: "Mentors en entreprise",
      avgRating: "Note moyenne des mentors",
      medianResponse: "Temps moyen de réponse"
    },
    cta: {
      title: "Prêt à rencontrer votre mentor ?",
      subtitle: "Rejoignez la cohorte CareerBridge dès aujourd'hui et propulsez votre carrière.",
      btn: "Commencer"
    },
    footer: {
      tagline: "Développer les liens humains pour la main-d’œuvre de demain.",
      portals: "Portails d'accès",
      studentPortal: "Espace Étudiant",
      mentorPortal: "Espace Mentor",
      adminConsole: "Console Admin",
      applyAsStudent: "Candidater comme étudiant",
      becomeMentor: "Devenir mentor bénévole",
      copyright: "© 2026 CareerBridge Initiative. Tous droits réservés."
    }
  },

  es: {
    langName: "Español",
    nav: {
      studentPortal: "Portal de Estudiantes",
      mentorPortal: "Portal de Mentores",
      adminLogin: "Iniciar Sesión Admin",
      about: "Acerca de",
      getInvolved: "Involúcrate",
      contactUs: "Contáctanos",
      donate: "Donar"
    },
    hero: {
      title: "Escalando la conexión humana para la fuerza laboral del futuro",
      subtitle: "Conéctate con mentores dedicados de la industria, desarrolla confianza profesional y realiza una transición exitosa hacia tu carrera.",
      applyBtn: "Solicitar mentoría",
      mentorBtn: "Convertirse en mentor",
      followUs: "Síguenos"
    },
    worldwide: {
      title: "Mentoría profesional para estudiantes de primera generación, de bajos ingresos y refugiados",
      p1: "Cada año, más de 45 millones de jóvenes se gradúan de programas universitarios. Sin embargo, demasiados permanecen desempleados. Tienen talento y educación, pero carecen de las redes y la preparación necesarias para conseguir su primer empleo.",
      p2: "La Iniciativa CareerBridge cierra esta brecha emparejando a estudiantes dedicados con mentores profesionales que brindan orientación personalizada durante esta transición crucial hacia el empleo.",
      p3: "Nuestro modelo de mentoría virtual garantiza que estudiantes de cualquier parte del mundo puedan acceder a orientación estructurada, desarrollar habilidades esenciales y expandir su red profesional."
    },
    community: {
      title: "Conoce a nuestra comunidad",
      quote1: `"Guiar a mis aprendices a encontrar su camino, ayudarlos a ganar confianza y preocuparme por sus experiencias ha sido increíblemente gratificante. ¡Espero haberlos ayudado tanto como ellos me han inspirado!"`,
      quote2: `"La mentoría ha sido una parte muy enriquecedora de mi trayectoria. La orientación de mis mentores fue invaluable para forjar mi carrera profesional."`,
      quote3: `"La guía de mi mentor fue invaluable, capacitándome con las habilidades esenciales que fueron decisivas para asegurar mi pasantía en Stone Alliance Group."`
    },
    features: {
      title: "Todo lo que necesita un programa de mentoría",
      subtitle: "Diseñado para estudiantes, mentores y administradores: un espacio de trabajo limpio para cada uno.",
      matchingTitle: "Emparejamiento inteligente de mentores",
      matchingBody: "Puntuación ponderada por área, habilidades, objetivos y disponibilidad para conectar con el mentor ideal.",
      interviewsTitle: "Entrevistas simuladas en vivo",
      interviewsBody: "Reserva rondas técnicas, de RRHH o conductuales y recibe una evaluación estructurada completa.",
      journeyTitle: "Viaje de mentoría",
      journeyBody: "Un recorrido guiado por etapas desde el registro hasta el certificado profesional final.",
      trackingTitle: "Seguimiento del tiempo de respuesta",
      trackingBody: "Se mide la salud de la comunicación para garantizar una participación activa de ambas partes.",
      resourcesTitle: "Biblioteca de recursos",
      resourcesBody: "Guías prácticas de entrevistas, currículums, LinkedIn, codificación y desarrollo profesional.",
      adminTitle: "Supervisión administrativa",
      adminBody: "Análisis del programa, gestión de mentores y salud de la mentoría en una consola unificada."
    },
    howItWorks: {
      title: "Cómo funciona",
      step1Title: "Crea tu perfil",
      step1Body: "Comparte tu área, habilidades y objetivo profesional en menos de cinco minutos.",
      step2Title: "Emparejamiento",
      step2Body: "Revisa mentores clasificados con un desglose transparente de puntuaciones de compatibilidad.",
      step3Title: "Reuniones y práctica",
      step3Body: "Lleva a cabo sesiones y simulaciones de entrevistas con retroalimentación práctica.",
      step4Title: "Listo para trabajar",
      step4Body: "Completa el recorrido y obtén tu certificado oficial de mentoría CareerBridge."
    },
    stats: {
      studentsMentored: "Estudiantes asesorados",
      industryMentors: "Mentores profesionales",
      avgRating: "Calificación promedio",
      medianResponse: "Tiempo medio de respuesta"
    },
    cta: {
      title: "¿Listo para conocer a tu mentor?",
      subtitle: "Únete a la promoción de CareerBridge hoy mismo y acelera tu trayectoria laboral.",
      btn: "Comenzar ahora"
    },
    footer: {
      tagline: "Escalando la conexión humana para la fuerza laboral del futuro.",
      portals: "Portales de Acceso",
      studentPortal: "Espacio Estudiantil",
      mentorPortal: "Espacio de Mentores",
      adminConsole: "Consola de Administración",
      applyAsStudent: "Postularse como estudiante",
      becomeMentor: "Convertirse en mentor",
      copyright: "© 2026 CareerBridge Initiative. Todos los derechos reservados."
    }
  }
};
