
async function run() {
  const students = [
    { 
      name: "Liam Data", email: "liam.data@example.com", password: "Default@123", 
      domain: "Data Science", goal: "Data Scientist", skills: ["Python", "SQL", "Pandas"], needs: ["Interview Preparation"] 
    },
    { 
      name: "Olivia Market", email: "olivia.market@example.com", password: "Default@123", 
      domain: "Digital Marketing", goal: "Marketing Manager", skills: ["SEO", "Google Analytics", "Content Strategy"], needs: ["Career Guidance"] 
    },
    { 
      name: "Noah Design", email: "noah.design@example.com", password: "Default@123", 
      domain: "UI/UX Design", goal: "Product Designer", skills: ["Figma", "Sketch", "Adobe XD"], needs: ["Portfolio Review"] 
    },
    { 
      name: "Emma Product", email: "emma.product@example.com", password: "Default@123", 
      domain: "Product Management", goal: "Product Manager", skills: ["Agile", "Jira", "Roadmap Planning"], needs: ["Leadership Skills"] 
    },
    { 
      name: "Oliver Cloud", email: "oliver.cloud@example.com", password: "Default@123", 
      domain: "Cloud Computing", goal: "DevOps Engineer", skills: ["AWS", "Docker", "Kubernetes"], needs: ["Technical Skills"] 
    }
  ];

  const mentors = [
    { 
      name: "Sophia Stat", email: "sophia.stat@example.com", password: "Default@123", 
      domain: "Data Science", title: "Principal Data Scientist", skills: ["Machine Learning", "Python", "R"], goals: ["Data Scientist"] 
    },
    { 
      name: "James Brand", email: "james.brand@example.com", password: "Default@123", 
      domain: "Digital Marketing", title: "VP of Marketing", skills: ["Growth Hacking", "SEO", "SEM"], goals: ["Marketing Manager"] 
    },
    { 
      name: "Isabella Pixel", email: "isabella.pixel@example.com", password: "Default@123", 
      domain: "UI/UX Design", title: "Lead Designer", skills: ["UI/UX", "Prototyping", "Figma"], goals: ["Product Designer"] 
    },
    { 
      name: "William Strategy", email: "william.strategy@example.com", password: "Default@123", 
      domain: "Product Management", title: "Director of Product", skills: ["Product Strategy", "Agile", "Leadership"], goals: ["Product Manager"] 
    },
    { 
      name: "Mia Server", email: "mia.server@example.com", password: "Default@123", 
      domain: "Cloud Computing", title: "Cloud Architect", skills: ["AWS", "Azure", "Kubernetes"], goals: ["DevOps Engineer"] 
    }
  ];

  console.log("Creating 5 diverse students...");
  for (const s of students) {
    const res = await fetch("http://localhost:8081/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: s.name, email: s.email, password: s.password, role: "STUDENT", phone: "123-123-1234" })
    });
    if (!res.ok) { console.error("Failed to register", s.email); continue; }
    const auth = await res.json();
    
    await fetch("http://localhost:8081/api/student-profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: auth.id, phone: "123-123-1234", college: "Global University", degree: "Masters", currentYear: "Final Year",
        primaryCareerGoal: s.goal, primaryCareerDomain: s.domain, primarySkills: s.skills, mentorshipNeeds: s.needs
      })
    });
  }

  console.log("Creating 5 diverse mentors...");
  for (const m of mentors) {
    const res = await fetch("http://localhost:8081/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: m.name, email: m.email, password: m.password, role: "MENTOR", phone: "321-321-4321" })
    });
    if (!res.ok) { console.error("Failed to register", m.email); continue; }
    const auth = await res.json();
    
    await fetch("http://localhost:8081/api/mentor-profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: auth.id, phone: "321-321-4321", company: "Innovative Corp", jobTitle: m.title, primaryDomain: m.domain,
        experience: "8+", skills: m.skills, supportedCareerGoals: m.goals
      })
    });
  }
  console.log("Done");
}

run().catch(console.error);
