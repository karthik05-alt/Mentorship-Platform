const { chromium } = require('playwright');
const fs = require('fs');

const students = [
  {
    name: "Rahul Sharma", email: "rahul.ai.student01@gmail.com", password: "Password123!", phone: "9000010001",
    linkedin: "https://linkedin.com/in/rahul-sharma", country: "India",
    college: "Bengaluru University", degree: "Undergraduate / UG", department: "Computer Science",
    currentYear: "3rd Year", gradYear: "2027", goal: "AI Engineer", domain: "Artificial Intelligence",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Machine Learning",
    skills: ["Python", "Machine Learning", "SQL", "Pandas"], customSkills: ["NumPy", "Scikit-learn"],
    level: "Intermediate", customSecSkills: ["Deep Learning", "TensorFlow", "PyTorch"],
    help: ["Career Guidance", "Technical Skills", "Interview Preparation"]
  },
  {
    name: "Priya Nair", email: "priya.web.student02@gmail.com", password: "Password123!", phone: "9000010002",
    linkedin: "https://linkedin.com/in/priya-nair", country: "India",
    college: "Chennai College", degree: "Undergraduate / UG", department: "Computer Science",
    currentYear: "3rd Year", gradYear: "2027", goal: "Full Stack Developer", domain: "Software Engineering",
    hasSecondary: "Yes", secDomain: "Web Development", customSecDomain: "",
    skills: ["Java", "Spring Boot", "JavaScript", "HTML", "CSS", "SQL", "Git"], customSkills: [],
    level: "Intermediate", secSkills: ["React", "Node.js"], customSecSkills: ["REST API"],
    help: ["Technical Skills", "Resume Improvement", "Interview Preparation"]
  },
  {
    name: "Aravind Kumar", email: "aravind.data.student03@gmail.com", password: "Password123!", phone: "9000010003",
    linkedin: "https://linkedin.com/in/aravind-kumar", country: "India",
    college: "Hyderabad Institute", degree: "Undergraduate / UG", department: "Information Technology",
    currentYear: "4th Year", gradYear: "2027", goal: "Data Scientist", domain: "Data Science",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Data Analytics",
    skills: ["Python", "SQL", "Pandas", "Machine Learning"], customSkills: ["NumPy", "Statistics", "Data Visualization"],
    level: "Intermediate", secSkills: [], customSecSkills: ["Power BI", "Tableau", "Excel"],
    help: ["Career Guidance", "Technical Skills", "Resume Improvement"]
  },
  {
    name: "Sneha Verma", email: "sneha.cyber.student04@gmail.com", password: "Password123!", phone: "9000010004",
    linkedin: "https://linkedin.com/in/sneha-verma", country: "India",
    college: "Pune University", degree: "Undergraduate / UG", department: "Computer Science",
    currentYear: "3rd Year", gradYear: "2027", goal: "Cybersecurity Analyst", domain: "Cybersecurity",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Networking",
    skills: ["Python", "Linux"], customSkills: ["Cybersecurity", "Network Security", "Ethical Hacking", "Web Security"],
    level: "Intermediate", secSkills: [], customSecSkills: ["Penetration Testing", "SIEM", "Cryptography"],
    help: ["Technical Skills", "Career Guidance", "Interview Preparation"]
  },
  {
    name: "Vishal Raj", email: "vishal.cloud.student05@gmail.com", password: "Password123!", phone: "9000010005",
    linkedin: "https://linkedin.com/in/vishal-raj", country: "India",
    college: "Coimbatore College", degree: "Undergraduate / UG", department: "Computer Science",
    currentYear: "4th Year", gradYear: "2027", goal: "Cloud Engineer", domain: "Cloud Computing",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "DevOps",
    skills: ["AWS", "Linux", "Docker", "Git", "Python"], customSkills: ["Cloud Computing"],
    level: "Intermediate", secSkills: [], customSecSkills: ["Kubernetes", "Jenkins", "CI/CD"],
    help: ["Technical Skills", "Career Guidance", "Interview Preparation"]
  },
  {
    name: "Divya Krishnan", email: "divya.uiux.student06@gmail.com", password: "Password123!", phone: "9000010006",
    linkedin: "https://linkedin.com/in/divya-krishnan", country: "India",
    college: "Kochi Design School", degree: "Undergraduate / UG", department: "Other", customDepartment: "Computer Science and Design",
    currentYear: "3rd Year", gradYear: "2027", goal: "UI/UX Designer", domain: "UI/UX Design",
    hasSecondary: "Yes", secDomain: "Web Development", customSecDomain: "",
    skills: [], customSkills: ["Figma", "UI Design", "UX Design", "Wireframing", "Prototyping", "User Research"],
    level: "Intermediate", secSkills: ["HTML", "CSS"], customSecSkills: ["Design Systems"],
    help: ["Career Guidance", "Technical Skills", "Resume Improvement"]
  },
  {
    name: "Aditya Singh", email: "aditya.mobile.student07@gmail.com", password: "Password123!", phone: "9000010007",
    linkedin: "https://linkedin.com/in/aditya-singh", country: "India",
    college: "Delhi Tech", degree: "Undergraduate / UG", department: "Information Technology",
    currentYear: "3rd Year", gradYear: "2027", goal: "Other", customGoal: "Mobile App Developer", domain: "Other", customDomain: "Mobile App Development",
    hasSecondary: "Yes", secDomain: "Software Engineering", customSecDomain: "",
    skills: ["Java", "Git", "JavaScript"], customSkills: ["Kotlin", "Android", "Firebase"],
    level: "Intermediate", secSkills: ["React", "REST API"], customSecSkills: ["Flutter", "Dart"],
    help: ["Technical Skills", "Interview Preparation", "Career Guidance"]
  },
  {
    name: "Nithya Mohan", email: "nithya.iot.student08@gmail.com", password: "Password123!", phone: "9000010008",
    linkedin: "https://linkedin.com/in/nithya-mohan", country: "India",
    college: "Coimbatore Engineering", degree: "Undergraduate / UG", department: "Other", customDepartment: "Electronics and Communication Engineering",
    currentYear: "3rd Year", gradYear: "2027", goal: "Other", customGoal: "IoT Engineer", domain: "Other", customDomain: "Internet of Things",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Embedded Systems",
    skills: ["Python", "C"], customSkills: ["IoT", "Arduino", "Raspberry Pi", "Sensors", "MQTT"],
    level: "Intermediate", secSkills: [], customSecSkills: ["Embedded C", "Microcontrollers", "Electronics"],
    help: ["Technical Skills", "Career Guidance", "Interview Preparation"]
  },
  {
    name: "Rohit Patel", email: "rohit.mechanical.student09@gmail.com", password: "Password123!", phone: "9000010009",
    linkedin: "https://linkedin.com/in/rohit-patel", country: "India",
    college: "Ahmedabad University", degree: "Undergraduate / UG", department: "Mechanical Engineering",
    currentYear: "4th Year", gradYear: "2027", goal: "Other", customGoal: "Mechanical Design Engineer", domain: "Other", customDomain: "Mechanical Design",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Manufacturing",
    skills: [], customSkills: ["AutoCAD", "SolidWorks", "CATIA", "3D Modeling", "CAD", "Mechanical Design"],
    level: "Intermediate", secSkills: [], customSecSkills: ["CNC", "CAM", "MATLAB"],
    help: ["Career Guidance", "Technical Skills", "Resume Improvement"]
  },
  {
    name: "Anjali Reddy", email: "anjali.civil.student10@gmail.com", password: "Password123!", phone: "9000010010",
    linkedin: "https://linkedin.com/in/anjali-reddy", country: "India",
    college: "Hyderabad Civil", degree: "Undergraduate / UG", department: "Civil Engineering",
    currentYear: "4th Year", gradYear: "2027", goal: "Other", customGoal: "Structural Engineer", domain: "Other", customDomain: "Civil Engineering",
    hasSecondary: "Yes", secDomain: "Other", customSecDomain: "Structural Engineering",
    skills: [], customSkills: ["AutoCAD", "Civil 3D", "Structural Analysis", "Construction", "Surveying", "BIM"],
    level: "Intermediate", secSkills: [], customSecSkills: ["STAAD.Pro", "Revit", "Structural Design"],
    help: ["Career Guidance", "Technical Skills", "Interview Preparation"]
  }
];

const mentors = [
  {
    firstName: "Ananya", lastName: "Rao", email: "ananya.ai.mentor01@gmail.com", password: "Test@12345", phone: "9000020001",
    country: "India", city: "Bengaluru", linkedin: "https://linkedin.com/in/ananya",
    jobTitle: "Senior Machine Learning Engineer", company: "TechNova Solutions", yearsExp: "6-10 years",
    industry: "Artificial Intelligence", functionalArea: "AI / Machine Learning",
    domain: "Artificial Intelligence", secDomain: "Other", customSecDomain: "Machine Learning", hasSecDomain: "yes",
    skills: ["Python", "Machine Learning", "Deep Learning", "SQL", "Scikit-learn"], customSkills: ["TensorFlow", "PyTorch", "NLP", "Computer Vision", "Git"],
    level: "Expert",
    goals: ["AI Engineer", "Machine Learning Engineer", "Data Scientist"], customGoals: ["Computer Vision Engineer"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi"],
    about: "I am an AI engineer.", why: "To help others.", expect: "Dedication."
  },
  {
    firstName: "Arjun", lastName: "Menon", email: "arjun.software.mentor02@gmail.com", password: "Test@12345", phone: "9000020002",
    country: "India", city: "Chennai", linkedin: "https://linkedin.com/in/arjun",
    jobTitle: "Senior Software Engineer", company: "CodeSphere Technologies", yearsExp: "6-10 years",
    industry: "Software", functionalArea: "Full Stack Development",
    domain: "Software Engineering", secDomain: "Web Development", hasSecDomain: "yes",
    skills: ["Java", "Spring Boot", "JavaScript", "React", "Node.js", "SQL", "REST API", "Microservices", "Git", "GitHub"], customSkills: [],
    level: "Expert",
    goals: ["Software Engineer", "Full Stack Developer", "Backend Developer", "Web Developer"], customGoals: [],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Tamil", "French"],
    about: "Software eng.", why: "Give back.", expect: "Hard work."
  },
  {
    firstName: "Meera", lastName: "Iyer", email: "meera.data.mentor03@gmail.com", password: "Test@12345", phone: "9000020003",
    country: "India", city: "Hyderabad", linkedin: "https://linkedin.com/in/meera",
    jobTitle: "Data Science Lead", company: "DataVista Analytics", yearsExp: "6-10 years",
    industry: "Data Science", functionalArea: "Data Science",
    domain: "Data Science", secDomain: "Other", customSecDomain: "Data Analytics", hasSecDomain: "yes",
    skills: ["Python", "SQL", "Pandas", "NumPy", "Machine Learning"], customSkills: ["Statistics", "Power BI", "Tableau", "Scikit-learn", "Data Visualization"],
    level: "Expert",
    goals: ["Data Scientist", "Data Analyst", "Machine Learning Engineer", "Data Engineer"], customGoals: [],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "4", langs: ["English", "Hindi", "Tamil"],
    about: "Data lead.", why: "Help grow.", expect: "Ask questions."
  },
  {
    firstName: "Suresh", lastName: "Kumar", email: "suresh.cyber.mentor04@gmail.com", password: "Test@12345", phone: "9000020004",
    country: "India", city: "Pune", linkedin: "https://linkedin.com/in/suresh",
    jobTitle: "Cybersecurity Engineer", company: "SecureNet Systems", yearsExp: "6-10 years",
    industry: "Cybersecurity", functionalArea: "Cybersecurity",
    domain: "Cybersecurity", secDomain: "Networking", hasSecDomain: "yes",
    skills: ["Network Security", "Ethical Hacking", "Penetration Testing", "Linux", "Python", "Cryptography", "Security Analysis"], customSkills: ["SIEM", "Web Security", "Cybersecurity"],
    level: "Advanced",
    goals: ["Cybersecurity Analyst", "Cybersecurity Engineer", "Ethical Hacker", "Security Engineer", "Network Engineer"], customGoals: [],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi"],
    about: "Cyber.", why: "Protect.", expect: "Learn."
  },
  {
    firstName: "Karthik", lastName: "Srinivasan", email: "karthik.cloud.mentor05@gmail.com", password: "Test@12345", phone: "9000020005",
    country: "India", city: "Coimbatore", linkedin: "https://linkedin.com/in/karthik",
    jobTitle: "Cloud DevOps Engineer", company: "CloudWorks Technologies", yearsExp: "6-10 years",
    industry: "Cloud Computing", functionalArea: "Other", customFunctionalArea: "Cloud / DevOps",
    domain: "Cloud Computing", secDomain: "DevOps", hasSecDomain: "yes",
    skills: ["AWS", "Microsoft Azure", "Docker", "Kubernetes", "Terraform", "Jenkins", "CI/CD", "Linux", "Git", "Python"], customSkills: [],
    level: "Expert",
    goals: ["Cloud Engineer", "Cloud Architect", "DevOps Engineer", "Site Reliability Engineer"], customGoals: [],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "4", langs: ["English", "Tamil", "French"],
    about: "Cloud.", why: "Scale.", expect: "Deploy."
  },
  {
    firstName: "Neha", lastName: "Kapoor", email: "neha.uiux.mentor06@gmail.com", password: "Test@12345", phone: "9000020006",
    country: "India", city: "Mumbai", linkedin: "https://linkedin.com/in/neha",
    jobTitle: "Senior UI/UX Designer", company: "DesignCraft Studio", yearsExp: "6-10 years",
    industry: "Other", customIndustry: "Design Technology", functionalArea: "UI/UX Design",
    domain: "UI/UX Design", secDomain: "Web Development", hasSecDomain: "yes",
    skills: ["Figma", "UI Design", "UX Design", "HTML", "CSS"], customSkills: ["Wireframing", "Prototyping", "User Research", "Interaction Design", "Design Systems", "Usability Testing"],
    level: "Expert",
    goals: ["UI/UX Designer", "UX Researcher"], customGoals: ["Product Designer"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi"],
    about: "Design.", why: "Create.", expect: "Art."
  },
  {
    firstName: "Vikram", lastName: "Joshi", email: "vikram.mobile.mentor07@gmail.com", password: "Test@12345", phone: "9000020007",
    country: "India", city: "Bengaluru", linkedin: "https://linkedin.com/in/vikram",
    jobTitle: "Senior Mobile Application Developer", company: "AppWorks Technologies", yearsExp: "6-10 years",
    industry: "Software", functionalArea: "Mobile Development",
    domain: "Mobile Development", secDomain: "Software Engineering", hasSecDomain: "yes",
    skills: ["Java"], customSkills: ["Android", "Kotlin", "Flutter", "Dart", "Firebase", "React Native", "REST API", "Git", "Mobile UI"],
    level: "Expert",
    goals: ["Mobile App Developer", "Software Engineer"], customGoals: ["Android Developer", "Flutter Developer"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi"],
    about: "Apps.", why: "Build.", expect: "Code."
  },
  {
    firstName: "Naveen", lastName: "Prakash", email: "naveen.iot.mentor08@gmail.com", password: "Test@12345", phone: "9000020008",
    country: "India", city: "Chennai", linkedin: "https://linkedin.com/in/naveen",
    jobTitle: "IoT Solutions Engineer", company: "SmartTech Systems", yearsExp: "6-10 years",
    industry: "Other", customIndustry: "Internet of Things", functionalArea: "Other", customFunctionalArea: "IoT / Embedded Systems",
    domain: "Internet of Things (IoT)", secDomain: "Other", customSecDomain: "Embedded Systems", hasSecDomain: "yes",
    skills: ["Python", "C", "IoT", "Arduino", "Raspberry Pi"], customSkills: ["Embedded C", "MQTT", "Sensors", "Microcontrollers", "IoT Security"],
    level: "Advanced",
    goals: ["IoT Engineer", "Embedded Systems Engineer"], customGoals: ["IoT Solutions Architect"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Tamil"],
    about: "IoT.", why: "Connect.", expect: "Hardware."
  },
  {
    firstName: "Ramesh", lastName: "Patel", email: "ramesh.mechanical.mentor09@gmail.com", password: "Test@12345", phone: "9000020009",
    country: "India", city: "Ahmedabad", linkedin: "https://linkedin.com/in/ramesh",
    jobTitle: "Senior Mechanical Design Engineer", company: "MechDesign Solutions", yearsExp: "11-15 years",
    industry: "Engineering", functionalArea: "Mechanical Design",
    domain: "Mechanical Design", secDomain: "Other", customSecDomain: "Manufacturing", hasSecDomain: "yes",
    skills: ["AutoCAD", "SolidWorks", "CATIA", "MATLAB", "3D Modeling"], customSkills: ["Creo", "CAD/CAM", "CNC", "Product Design", "Manufacturing"],
    level: "Expert",
    goals: ["Mechanical Design Engineer"], customGoals: ["Product Design Engineer", "CAD Engineer", "Manufacturing Engineer"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi"],
    about: "Mech.", why: "Design.", expect: "Precision."
  },
  {
    firstName: "Kavya", lastName: "Reddy", email: "kavya.civil.mentor10@gmail.com", password: "Test@12345", phone: "9000020010",
    country: "India", city: "Hyderabad", linkedin: "https://linkedin.com/in/kavya",
    jobTitle: "Senior Structural Engineer", company: "BuildCore Engineering", yearsExp: "11-15 years",
    industry: "Engineering", functionalArea: "Other", customFunctionalArea: "Structural Engineering",
    domain: "Civil Engineering", secDomain: "Other", customSecDomain: "Structural Engineering", hasSecDomain: "yes",
    skills: ["AutoCAD"], customSkills: ["Civil 3D", "STAAD.Pro", "Revit", "BIM", "Structural Analysis", "Structural Design", "Construction", "Surveying", "Project Management"],
    level: "Expert",
    goals: ["Civil Engineer"], customGoals: ["Structural Engineer", "Structural Design Engineer", "Construction Engineer"],
    formats: ["Video Call", "Chat / Messaging"], avail: ["Weekday Evening", "Weekend Evening"],
    students: "3", langs: ["English", "Hindi", "Telugu"],
    about: "Civil.", why: "Build.", expect: "Structure."
  }
];

async function fillStudent(page, s) {
  await page.goto('http://localhost:8080/application-form');
  await page.waitForSelector('text=Student Application', { timeout: 10000 });
  await page.waitForTimeout(2000); // Wait for hydration/HMR
  
  await page.getByPlaceholder('John Doe').fill(s.name);
  await page.getByPlaceholder('john@gmail.com').fill(s.email);
  await page.getByPlaceholder('••••••••').fill(s.password);
  await page.getByPlaceholder('9876543210').fill(s.phone);
  await page.getByPlaceholder('https://linkedin.com/in/...').fill(s.linkedin);
  await page.getByPlaceholder('University Name').fill(s.college);

  const selectCombobox = async (placeholder, value) => {
     try {
       await page.click(`text="${placeholder}"`, { timeout: 5000 });
       await page.waitForTimeout(500);
       await page.click(`[role="option"]:has-text("${value}")`, { timeout: 5000 });
     } catch (e) {
       console.log("Could not select", value, "for", placeholder, e.message);
     }
  };

  await selectCombobox("Select country...", s.country);
  await selectCombobox("Bachelors...", s.degree);
  await selectCombobox("Computer Science...", s.department);
  if (s.customDepartment) await page.getByPlaceholder('Enter department').fill(s.customDepartment);
  
  await selectCombobox("3rd Year...", s.currentYear);
  await selectCombobox("2027...", s.gradYear);
  await selectCombobox("Select goal...", s.goal);
  if (s.customGoal) await page.getByPlaceholder('Enter career goal').fill(s.customGoal);
  
  await selectCombobox("Select domain...", s.domain);
  if (s.customDomain) await page.getByPlaceholder('Enter domain').fill(s.customDomain);
  
  if (s.hasSecondary === "Yes") {
     await page.locator('label').filter({ hasText: /^Yes$/ }).click();
     await selectCombobox("Select secondary domain...", s.secDomain);
     if (s.customSecDomain) {
         await page.getByPlaceholder('Enter secondary domain').fill(s.customSecDomain);
     } else if (s.secSkills) {
         for (const sk of s.secSkills) {
             await page.locator(`label:has-text("${sk}")`).first().click().catch(() => {});
         }
     }
     for (const csk of (s.customSecSkills || [])) { }
  } else {
     await page.locator('label').filter({ hasText: /^No$/ }).click();
  }
  
  for (const sk of (s.skills || [])) {
     const checkbox = page.locator(`label:has-text("${sk}")`).first();
     if (await checkbox.isVisible()) await checkbox.click();
  }
  for (const csk of (s.customSkills || [])) {
     await page.getByPlaceholder('Add custom skill...').fill(csk);
     await page.getByRole('button', { name: 'Add' }).first().click();
  }
  
  await page.locator(`label`).filter({ hasText: s.level }).first().click();
  
  for (const h of s.help) {
     await page.locator(`label:has-text("${h}")`).first().click().catch(() => {});
  }
  
  await page.getByRole('button', { name: 'Submit Application' }).click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `submit-student.png` });
}

async function fillMentor(page, m) {
  await page.goto('http://localhost:8080/mentor-form');
  await page.waitForSelector('text=CareerBridge Mentor Application', { timeout: 10000 });
  await page.waitForTimeout(2000); // Wait for hydration/HMR
  
  const fillInputByLabel = async (labelText, value) => {
    try {
        await page.locator(`label:has-text("${labelText}")`).locator('xpath=..').locator('input:not([type="radio"]):not([type="checkbox"]):not([type="file"]):not([readonly])').first().fill(value);
    } catch(e) { console.log("Failed to fill", labelText, e.message); }
  };
  
  await fillInputByLabel('First Name *', m.firstName);
  await fillInputByLabel('Last Name *', m.lastName);
  await fillInputByLabel('Email *', m.email);
  await fillInputByLabel('Password *', m.password);
  await fillInputByLabel('City (Optional)', m.city);
  await fillInputByLabel('Phone Number *', m.phone);
  await fillInputByLabel('LinkedIn URL *', m.linkedin);
  await fillInputByLabel('Current Job Title *', m.jobTitle);
  await fillInputByLabel('Current Company / Organization *', m.company);

  const selectCombobox = async (labelText, value) => {
     try {
       await page.locator(`label:has-text("${labelText}")`).locator('xpath=..').locator('button').first().click({ timeout: 5000 });
       await page.waitForTimeout(500);
       await page.click(`[role="option"]:has-text("${value}")`, { timeout: 5000 });
     } catch (e) { console.log("Failed select", labelText, value, e.message); }
  };

  await selectCombobox('Country / Location *', m.country);
  await selectCombobox('Years of Professional Experience *', m.yearsExp);
  await selectCombobox('Industry *', m.industry);
  if (m.customIndustry) await page.getByPlaceholder('Enter industry manually').fill(m.customIndustry);
  
  await selectCombobox('Functional Area *', m.functionalArea);
  if (m.customFunctionalArea) await page.getByPlaceholder('Enter functional area manually').fill(m.customFunctionalArea);
  
  await selectCombobox('Primary Career Domain *', m.domain);
  
  if (m.hasSecDomain === "yes") {
    await page.locator('label').filter({ hasText: /^Yes$/ }).first().click();
    await selectCombobox('Secondary Career Domain *', m.secDomain);
    if(m.customSecDomain) {
      await page.getByPlaceholder('Enter secondary domain manually').fill(m.customSecDomain);
    }
  }

  for(const sk of m.skills) {
     const cb = page.locator(`label`).filter({ hasText: new RegExp(`^${sk}$`) }).first();
     if(await cb.isVisible()) await cb.click();
  }
  for(const csk of m.customSkills) {
     await page.getByPlaceholder('Add custom skill').first().fill(csk);
     await page.getByRole('button', { name: 'Add' }).first().click();
  }
  
  await page.locator('label').filter({ hasText: m.level }).first().click();
  
  for(const cg of m.goals) {
     const cb = page.locator(`label`).filter({ hasText: new RegExp(`^${cg}$`) }).first();
     if(await cb.isVisible()) await cb.click();
  }
  for(const cg of m.customGoals) {
     await page.getByPlaceholder('Add custom career goal').first().fill(cg);
     await page.getByRole('button', { name: 'Add' }).first().click();
  }
  
  for(const f of m.formats) {
     const cb = page.locator(`label`).filter({ hasText: new RegExp(`^${f}$`) }).first();
     if(await cb.isVisible()) await cb.click();
  }
  
  for(const a of m.avail) {
     const cb = page.locator(`label`).filter({ hasText: new RegExp(`^${a}$`) }).first();
     if(await cb.isVisible()) await cb.click();
  }
  
  await selectCombobox('How many students can you mentor at a time?', m.students);
  
  await page.locator('textarea').nth(0).fill(m.about);
  await page.locator('textarea').nth(1).fill(m.why);
  await page.locator('textarea').nth(2).fill(m.expect);

  await page.getByRole('button', { name: 'Submit Application' }).click();
  await page.waitForTimeout(2000);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  for (const s of students) {
    console.log("Filling student", s.name);
    await fillStudent(page, s);
  }
  console.log("Students done.");
  
  for (const m of mentors.slice(0, 5)) {
    console.log("Filling mentor", m.firstName);
    await fillMentor(page, m);
  }
  console.log("Mentors done.");
  
  await browser.close();
})();
