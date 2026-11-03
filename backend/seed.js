const studentsData = [
  {
    name: "Rahul Sharma",
    email: "careerbridge.student01@gmail.com",
    domain: "Artificial Intelligence",
    careerGoal: "AI Engineer",
    skills: "Python, Machine Learning, Deep Learning, TensorFlow, PyTorch",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Priya Nair",
    email: "careerbridge.student02@gmail.com",
    domain: "Data Science",
    careerGoal: "Data Scientist",
    skills: "Python, SQL, Pandas, NumPy, Statistics, Scikit-learn",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Aravind Kumar",
    email: "careerbridge.student03@gmail.com",
    domain: "Software Engineering",
    careerGoal: "Backend Developer",
    skills: "Java, Spring Boot, SQL, REST API, Git, Microservices",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Divya Krishnan",
    email: "careerbridge.student04@gmail.com",
    domain: "Web Development",
    careerGoal: "Full Stack Developer",
    skills: "HTML, CSS, JavaScript, React, Node.js, Express",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Sanjay Patel",
    email: "careerbridge.student05@gmail.com",
    domain: "Cybersecurity",
    careerGoal: "Cybersecurity Engineer",
    skills: "Network Security, Ethical Hacking, Linux, Python, Cryptography",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Meena Raj",
    email: "careerbridge.student06@gmail.com",
    domain: "Cloud Computing",
    careerGoal: "Cloud Engineer",
    skills: "AWS, Azure, Docker, Linux, Cloud Architecture",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Vishnu Prasad",
    email: "careerbridge.student07@gmail.com",
    domain: "DevOps",
    careerGoal: "DevOps Engineer",
    skills: "Docker, Kubernetes, Jenkins, GitHub Actions, Terraform, CI/CD",
    college: "Test University",
    department: "Computer Science",
    year: "3rd Year"
  },
  {
    name: "Aishwarya Menon",
    email: "careerbridge.student08@gmail.com",
    domain: "UI/UX Design",
    careerGoal: "UI/UX Designer",
    skills: "Figma, Wireframing, Prototyping, User Research, Interaction Design",
    college: "Test University",
    department: "Design",
    year: "3rd Year"
  },
  {
    name: "Naveen Raj",
    email: "careerbridge.student09@gmail.com",
    domain: "Internet of Things",
    careerGoal: "IoT Engineer",
    skills: "Arduino, Raspberry Pi, Sensors, MQTT, Embedded C, Python",
    college: "Test University",
    department: "Electronics",
    year: "3rd Year"
  },
  {
    name: "Keerthana Iyer",
    email: "careerbridge.student10@gmail.com",
    domain: "Mechanical Design",
    careerGoal: "Mechanical Design Engineer",
    skills: "AutoCAD, SolidWorks, CATIA, 3D Modeling, CAD/CAM",
    college: "Test University",
    department: "Mechanical Engineering",
    year: "3rd Year"
  }
];

const mentorsData = [
  {
    name: "Ananya Rao",
    email: "careerbridge.mentor01@gmail.com",
    company: "TechNova AI",
    jobTitle: "Senior Machine Learning Engineer",
    experience: "8 years",
    domain: "Artificial Intelligence",
    skills: "Python, Machine Learning, Deep Learning, TensorFlow, PyTorch, NLP, Computer Vision",
    supportedCareerGoals: "AI Engineer, ML Engineer, Data Scientist"
  },
  {
    name: "Arjun Menon",
    email: "careerbridge.mentor02@gmail.com",
    company: "CodeSphere Technologies",
    jobTitle: "Senior Software Engineer",
    experience: "9 years",
    domain: "Software Engineering",
    skills: "Java, Spring Boot, React, Node.js, SQL, REST API, Microservices, Git",
    supportedCareerGoals: "Software Engineer, Backend Developer, Full Stack Developer"
  },
  {
    name: "Meera Iyer",
    email: "careerbridge.mentor03@gmail.com",
    company: "DataVista Analytics",
    jobTitle: "Data Science Lead",
    experience: "10 years",
    domain: "Data Science",
    skills: "Python, SQL, Pandas, NumPy, Statistics, Machine Learning, Power BI, Tableau",
    supportedCareerGoals: "Data Scientist, Data Analyst, ML Engineer"
  },
  {
    name: "Suresh Kumar",
    email: "careerbridge.mentor04@gmail.com",
    company: "SecureNet Systems",
    jobTitle: "Cybersecurity Engineer",
    experience: "7 years",
    domain: "Cybersecurity",
    skills: "Ethical Hacking, Network Security, Penetration Testing, Linux, Python, SIEM, Cryptography",
    supportedCareerGoals: "Cybersecurity Engineer, Ethical Hacker, Security Analyst"
  },
  {
    name: "Karthik Srinivasan",
    email: "careerbridge.mentor05@gmail.com",
    company: "CloudWorks Technologies",
    jobTitle: "Cloud DevOps Engineer",
    experience: "9 years",
    domain: "Cloud Computing",
    skills: "AWS, Azure, Docker, Kubernetes, Terraform, Jenkins, Linux, CI/CD",
    supportedCareerGoals: "Cloud Engineer, DevOps Engineer, Cloud Architect"
  },
  {
    name: "Sneha Krishnan",
    email: "careerbridge.mentor06@gmail.com",
    company: "PixelCraft Studio",
    jobTitle: "Senior UI/UX Designer",
    experience: "8 years",
    domain: "UI/UX Design",
    skills: "Figma, UI Design, UX Design, Wireframing, Prototyping, User Research, Design Systems",
    supportedCareerGoals: "UI/UX Designer, Product Designer, UX Researcher"
  },
  {
    name: "Ravi Chandran",
    email: "careerbridge.mentor07@gmail.com",
    company: "Embedded Innovations",
    jobTitle: "Senior IoT Engineer",
    experience: "8 years",
    domain: "Internet of Things",
    skills: "Arduino, Raspberry Pi, Embedded C, Python, MQTT, Sensors, IoT Security",
    supportedCareerGoals: "IoT Engineer, Embedded Engineer"
  },
  {
    name: "Lakshmi Devi",
    email: "careerbridge.mentor08@gmail.com",
    company: "AutoTech Engineering",
    jobTitle: "Mechanical Design Lead",
    experience: "11 years",
    domain: "Mechanical Design",
    skills: "AutoCAD, SolidWorks, CATIA, Creo, CAD/CAM, 3D Modeling, FEA",
    supportedCareerGoals: "Mechanical Design Engineer, Product Design Engineer"
  },
  {
    name: "Hari Prasad",
    email: "careerbridge.mentor09@gmail.com",
    company: "WebWorks Labs",
    jobTitle: "Full Stack Development Lead",
    experience: "8 years",
    domain: "Web Development",
    skills: "HTML, CSS, JavaScript, React, Node.js, Express, TypeScript, REST API",
    supportedCareerGoals: "Full Stack Developer, Frontend Developer, Web Developer"
  },
  {
    name: "Swetha Ramesh",
    email: "careerbridge.mentor10@gmail.com",
    company: "Future Data Labs",
    jobTitle: "Senior Data Engineer",
    experience: "9 years",
    domain: "Data Engineering",
    skills: "Python, SQL, PostgreSQL, Apache Spark, Kafka, ETL, Data Warehousing, Airflow",
    supportedCareerGoals: "Data Engineer, Big Data Engineer, Data Platform Engineer"
  }
];

let duplicates = 0;
let studentsInserted = 0;
let mentorsInserted = 0;
let skipped = 0;

async function registerUser(name, email, role, phone) {
  const res = await fetch("http://localhost:8081/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password: "Default@123", role, phone })
  });
  if (res.status === 409) {
    return null; // Duplicate
  }
  if (!res.ok) throw new Error("Failed to register");
  return await res.json();
}

async function run() {
  console.log("Starting seed process...");

  for (const s of studentsData) {
    let email = s.email;
    let authData = null;
    let attempt = 0;

    while (!authData) {
      authData = await registerUser(s.name, email, "STUDENT", "1234567890");
      if (!authData) {
        duplicates++;
        attempt++;
        email = s.email.replace("@gmail.com", `_${attempt}@gmail.com`);
      }
    }

    const profileRes = await fetch("http://localhost:8081/api/student-profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: authData.id,
        phone: "1234567890",
        college: s.college,
        department: s.department,
        currentYear: s.year,
        primaryCareerDomain: s.domain,
        primaryCareerGoal: s.careerGoal,
        primarySkills: s.skills
      })
    });
    
    if (profileRes.ok) {
      console.log("Inserted student:", s.name, email);
      studentsInserted++;
    } else {
      console.error("Failed to insert profile for", s.name);
    }
  }

  for (const m of mentorsData) {
    let email = m.email;
    let authData = null;
    let attempt = 0;

    while (!authData) {
      authData = await registerUser(m.name, email, "MENTOR", "0987654321");
      if (!authData) {
        duplicates++;
        attempt++;
        email = m.email.replace("@gmail.com", `_${attempt}@gmail.com`);
      }
    }

    const profileRes = await fetch("http://localhost:8081/api/mentor-profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: authData.id,
        phone: "0987654321",
        company: m.company,
        jobTitle: m.jobTitle,
        experience: m.experience,
        primaryDomain: m.domain,
        skills: m.skills,
        supportedCareerGoals: m.supportedCareerGoals,
        averageRating: 3.5, // Default required by prompt
        ratingCount: 0
      })
    });
    
    if (profileRes.ok) {
      console.log("Inserted mentor:", m.name, email);
      mentorsInserted++;
    } else {
      console.error("Failed to insert profile for", m.name);
    }
  }

  console.log(`\nSeed Complete. Students inserted: ${studentsInserted}, Mentors inserted: ${mentorsInserted}, Duplicates handled: ${duplicates}, Skipped: ${skipped}`);
}

run().catch(console.error);
