import { Student, Mentor, students as mockStudents, mentors as mockMentors } from "./mockData";

export interface ContactForm {
  id: string;
  subject: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  companyOrSchool: string;
  title: string;
  comments: string;
  howDidYouHear: string;
  submittedAt: string;
}

const STUDENTS_KEY = "cb_students";
const MENTORS_KEY = "cb_mentors";
const CONTACTS_KEY = "cb_contacts";

// Helper to initialize local storage with mock data if not present
const initializeDb = () => {
  if (typeof window === 'undefined') return;
  if (!localStorage.getItem(CONTACTS_KEY)) {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify([]));
  }
};

export const getStudents = (): (Student & { rawData?: any })[] => {
  return [];
};

export const getMentors = (): (Mentor & { rawData?: any })[] => {
  return [];
};

export const getContacts = (): ContactForm[] => {
  if (typeof window === 'undefined') return [];
  initializeDb();
  return JSON.parse(localStorage.getItem(CONTACTS_KEY) || "[]");
};

export const addStudent = async (student: Student & { rawData?: any }) => {
  if (typeof window === 'undefined') return;
  
  const authResponse = await fetch("http://localhost:8081/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: student.name,
      email: student.email,
      password: student.rawData?.password || "Default@123",
      role: "STUDENT",
      phone: student.phone
    })
  });
  
  if (!authResponse.ok) {
    const errorData = await authResponse.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to register account");
  }
  const authData = await authResponse.json();
  
  const profileResponse = await fetch("http://localhost:8081/api/student-profiles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: authData.id,
      phone: student.phone,
      country: student.country,
      linkedinUrl: student.linkedinUrl,
      college: student.college,
      degree: student.degree,
      department: student.department,
      currentYear: student.year,
      expectedGraduationYear: student.expectedGraduationYear,
      primaryCareerDomain: student.domain,
      secondaryCareerDomain: student.secondaryDomain,
      primaryCareerGoal: student.careerGoal,
      primarySkills: student.skills,
      secondaryCareerSkills: student.secondarySkills,
      skillLevel: student.skillLevel,
      mentorshipNeeds: student.mentorshipNeeds
    })
  });
  
  if (!profileResponse.ok) {
    const errorData = await profileResponse.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to create student profile");
  }
};

export const addMentor = async (mentor: Mentor & { rawData?: any }) => {
  if (typeof window === 'undefined') return;
  
  const authResponse = await fetch("http://localhost:8081/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: mentor.name,
      email: mentor.email,
      password: mentor.rawData?.password || "Default@123",
      role: "MENTOR",
      phone: mentor.phone
    })
  });

  if (!authResponse.ok) {
    const errorData = await authResponse.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to register mentor account");
  }
  const authData = await authResponse.json();

  const profileResponse = await fetch("http://localhost:8081/api/mentor-profiles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: authData.id,
      phone: mentor.phone,
      country: mentor.country,
      city: mentor.city,
      jobTitle: mentor.title,
      company: mentor.company,
      industry: mentor.industry,
      functionalArea: mentor.functionalArea,
      primaryDomain: mentor.domain,
      secondaryDomain: mentor.secondaryDomain,
      experience: mentor.experience,
      skills: mentor.skills,
      secondarySkills: mentor.secondarySkills,
      expertiseLevel: mentor.expertiseLevel,
      supportedCareerGoals: mentor.supportedCareerGoals,
      mentorshipTypes: mentor.mentorshipTypes,
      languages: mentor.languages,
      preferredStudentLevels: mentor.preferredStudentLevels,
      mentoringFormats: mentor.mentoringFormats,
      detailedAvailability: mentor.detailedAvailability,
      studentCapacity: mentor.studentCapacity,
      currentMenteeCount: mentor.currentMenteeCount,
      averageRating: (mentor as any).averageRating,
      ratingCount: (mentor as any).ratingCount,
      motivation: mentor.motivation,
      mentorshipExpectations: mentor.mentorshipExpectations,
      portfolio: mentor.portfolio,
      resumeUrl: mentor.resumeUrl,
      availability: mentor.availability,
      bio: mentor.bio
    })
  });

  if (!profileResponse.ok) {
    const errorData = await profileResponse.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to create mentor profile");
  }
};

export const addContact = (contact: ContactForm) => {
  if (typeof window === 'undefined') return;
  const contacts = getContacts();
  contacts.push(contact);
  localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
};

export const updateStudent = (student: Student) => {
  if (typeof window === 'undefined') return;
  const students = getStudents();
  const index = students.findIndex((s) => s.id === student.id);
  if (index !== -1) {
    students[index] = { ...students[index], ...student };
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
  }
};

export const updateMentor = async (mentor: Mentor & { rawData?: any }) => {
  if (typeof window === 'undefined') return;

  const numericId = String(mentor.id).replace(/[^0-9]/g, '');
  if (!numericId) {
    throw new Error("Invalid mentor ID");
  }

  // Retrieve current user session from localStorage if available
  let authUserId: string | number | undefined = mentor.userId;
  let authUserRole = "MENTOR";
  try {
    const rawSession = localStorage.getItem("careerbridge.session");
    if (rawSession) {
      const session = JSON.parse(rawSession);
      if (session?.id) authUserId = session.id;
      if (session?.role) authUserRole = session.role.toUpperCase();
    }
  } catch {
    /* ignore session parsing error */
  }

  const response = await fetch(`http://localhost:8081/api/mentor/${numericId}/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(authUserId ? { "x-user-id": String(authUserId) } : {}),
      "x-user-role": authUserRole,
    },
    body: JSON.stringify({
      name: mentor.name,
      jobTitle: mentor.title || (mentor as any).jobTitle,
      company: mentor.company,
      primaryDomain: mentor.domain || (mentor as any).primaryDomain,
      secondaryDomain: mentor.secondaryDomain,
      experience: mentor.experience,
      bio: mentor.bio,
      availability: mentor.availability,
      city: mentor.city,
      country: mentor.country,
      phone: mentor.phone,
      industry: mentor.industry,
      functionalArea: mentor.functionalArea,
      skills: mentor.skills,
      secondarySkills: mentor.secondarySkills,
      expertiseLevel: mentor.expertiseLevel,
      studentCapacity: mentor.studentCapacity,
      motivation: mentor.motivation,
      mentorshipExpectations: mentor.mentorshipExpectations,
      portfolio: mentor.portfolio,
      resumeUrl: mentor.resumeUrl,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Failed to update mentor profile: ${response.statusText}`);
  }

  const result = await response.json();

  // ONLY update local state after the backend confirms success
  const mentors = getMentors();
  const index = mentors.findIndex((m) => m.id === mentor.id);
  if (index !== -1) {
    mentors[index] = { ...mentors[index], ...mentor };
    localStorage.setItem(MENTORS_KEY, JSON.stringify(mentors));
  }

  return result;
};

export const updateUserPassword = (email: string, newPassword: string) => {
  if (typeof window === 'undefined') return;
  const students = getStudents();
  const studentIndex = students.findIndex((s) => s.email === email);
  if (studentIndex !== -1) {
    students[studentIndex].rawData = { ...students[studentIndex].rawData, password: newPassword };
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
    return;
  }
  const mentors = getMentors();
  const mentorIndex = mentors.findIndex((m) => m.rawData?.email === email || m.name.toLowerCase().replace(' ', '.') + '@gmail.com' === email);
  if (mentorIndex !== -1) {
    mentors[mentorIndex].rawData = { ...mentors[mentorIndex].rawData, password: newPassword };
    localStorage.setItem(MENTORS_KEY, JSON.stringify(mentors));
  }
};

// Only for dev/demo purposes: reset DB
export const resetDb = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STUDENTS_KEY);
  localStorage.removeItem(MENTORS_KEY);
  localStorage.removeItem(CONTACTS_KEY);
  initializeDb();
};
