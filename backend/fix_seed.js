const mysql = require('mysql2/promise');

const studentsData = [
  { email: "careerbridge.student01@gmail.com", skills: "Python, Machine Learning, Deep Learning, TensorFlow, PyTorch" },
  { email: "careerbridge.student02@gmail.com", skills: "Python, SQL, Pandas, NumPy, Statistics, Scikit-learn" },
  { email: "careerbridge.student03@gmail.com", skills: "Java, Spring Boot, SQL, REST API, Git, Microservices" },
  { email: "careerbridge.student04@gmail.com", skills: "HTML, CSS, JavaScript, React, Node.js, Express" },
  { email: "careerbridge.student05@gmail.com", skills: "Network Security, Ethical Hacking, Linux, Python, Cryptography" },
  { email: "careerbridge.student06@gmail.com", skills: "AWS, Azure, Docker, Linux, Cloud Architecture" },
  { email: "careerbridge.student07@gmail.com", skills: "Docker, Kubernetes, Jenkins, GitHub Actions, Terraform, CI/CD" },
  { email: "careerbridge.student08@gmail.com", skills: "Figma, Wireframing, Prototyping, User Research, Interaction Design" },
  { email: "careerbridge.student09@gmail.com", skills: "Arduino, Raspberry Pi, Sensors, MQTT, Embedded C, Python" },
  { email: "careerbridge.student10@gmail.com", skills: "AutoCAD, SolidWorks, CATIA, 3D Modeling, CAD/CAM" }
];

const mentorsData = [
  { email: "careerbridge.mentor01@gmail.com", skills: "Python, Machine Learning, Deep Learning, TensorFlow, PyTorch, NLP, Computer Vision", goals: "AI Engineer, ML Engineer, Data Scientist" },
  { email: "careerbridge.mentor02@gmail.com", skills: "Java, Spring Boot, React, Node.js, SQL, REST API, Microservices, Git", goals: "Software Engineer, Backend Developer, Full Stack Developer" },
  { email: "careerbridge.mentor03@gmail.com", skills: "Python, SQL, Pandas, NumPy, Statistics, Machine Learning, Power BI, Tableau", goals: "Data Scientist, Data Analyst, ML Engineer" },
  { email: "careerbridge.mentor04@gmail.com", skills: "Ethical Hacking, Network Security, Penetration Testing, Linux, Python, SIEM, Cryptography", goals: "Cybersecurity Engineer, Ethical Hacker, Security Analyst" },
  { email: "careerbridge.mentor05@gmail.com", skills: "AWS, Azure, Docker, Kubernetes, Terraform, Jenkins, Linux, CI/CD", goals: "Cloud Engineer, DevOps Engineer, Cloud Architect" },
  { email: "careerbridge.mentor06@gmail.com", skills: "Figma, UI Design, UX Design, Wireframing, Prototyping, User Research, Design Systems", goals: "UI/UX Designer, Product Designer, UX Researcher" },
  { email: "careerbridge.mentor07@gmail.com", skills: "Arduino, Raspberry Pi, Embedded C, Python, MQTT, Sensors, IoT Security", goals: "IoT Engineer, Embedded Engineer" },
  { email: "careerbridge.mentor08@gmail.com", skills: "AutoCAD, SolidWorks, CATIA, Creo, CAD/CAM, 3D Modeling, FEA", goals: "Mechanical Design Engineer, Product Design Engineer" },
  { email: "careerbridge.mentor09@gmail.com", skills: "HTML, CSS, JavaScript, React, Node.js, Express, TypeScript, REST API", goals: "Full Stack Developer, Frontend Developer, Web Developer" },
  { email: "careerbridge.mentor10@gmail.com", skills: "Python, SQL, PostgreSQL, Apache Spark, Kafka, ETL, Data Warehousing, Airflow", goals: "Data Engineer, Big Data Engineer, Data Platform Engineer" }
];

async function run() {
  const pool = mysql.createPool({ host: 'localhost', user: 'root', password: '1234', database: 'careerbridge' });

  for (const s of studentsData) {
    const [users] = await pool.query("SELECT id FROM users WHERE email = ?", [s.email]);
    if (users.length > 0) {
      const [profiles] = await pool.query("SELECT id FROM student_profiles WHERE user_id = ?", [users[0].id]);
      if (profiles.length > 0) {
        const pId = profiles[0].id;
        const skillsArray = s.skills.split(",").map(sk => sk.trim());
        for (const skill of skillsArray) {
          await pool.query("INSERT IGNORE INTO student_primary_skills (student_profile_id, skill) VALUES (?, ?)", [pId, skill]);
        }
      }
    }
  }
  console.log("Student skills fixed");

  for (const m of mentorsData) {
    const [users] = await pool.query("SELECT id FROM users WHERE email = ?", [m.email]);
    if (users.length > 0) {
      const [profiles] = await pool.query("SELECT id FROM mentor_profiles WHERE user_id = ?", [users[0].id]);
      if (profiles.length > 0) {
        const pId = profiles[0].id;
        const skillsArray = m.skills.split(",").map(sk => sk.trim());
        for (const skill of skillsArray) {
          await pool.query("INSERT IGNORE INTO mentor_skills (mentor_profile_id, skill) VALUES (?, ?)", [pId, skill]);
        }
        const goalsArray = m.goals.split(",").map(g => g.trim());
        for (const goal of goalsArray) {
          await pool.query("INSERT IGNORE INTO mentor_supported_goals (mentor_profile_id, goal) VALUES (?, ?)", [pId, goal]);
        }
      }
    }
  }
  console.log("Mentor skills and goals fixed");
  
  pool.end();
}

run();
