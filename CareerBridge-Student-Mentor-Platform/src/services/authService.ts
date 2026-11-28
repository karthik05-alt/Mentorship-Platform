import type { Role } from "@/data/mockData";

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  role: Role;
}

export const login = async (
  email: string,
  password: string,
  role: Role
): Promise<AuthUser> => {
  const response = await fetch("http://localhost:8081/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password, role: role.toUpperCase() })
  });

  if (!response.ok) {
    let errorMsg = "Invalid email or password.";
    try {
      const data = await response.json();
      if (data?.message) {
        errorMsg = data.message;
      }
    } catch {
      /* ignore json parse error */
    }
    throw new Error(errorMsg);
  }

  const authData = await response.json();

  if (authData.role.toLowerCase() !== role.toLowerCase()) {
    let roleMsg = "Access denied.";
    if (role.toLowerCase() === "student") {
      roleMsg = "This account is not authorized to access the Student Portal.";
    } else if (role.toLowerCase() === "mentor") {
      roleMsg = "This account is not authorized to access the Mentor Portal.";
    } else if (role.toLowerCase() === "admin") {
      roleMsg = "This account is not authorized to access the Admin Console.";
    }
    throw new Error(roleMsg);
  }

  return {
    id: authData.id,
    name: authData.name,
    email: authData.email,
    role: authData.role.toLowerCase() as Role
  };
};

export const register = async (
  name: string,
  email: string,
  role: Role
): Promise<AuthUser> => {
  return {
    id: `new-${Date.now()}`,
    name,
    email,
    role,
  };
};

export const forgotPassword = async (email: string): Promise<{ message: string }> => {
  const response = await fetch("http://localhost:8081/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Failed to process password reset request.");
  }
  return { message: data.message || "If an account exists, a reset link has been sent." };
};

export const resetPassword = async (token: string, newPassword: string): Promise<{ message: string }> => {
  const response = await fetch("http://localhost:8081/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: token.trim(), newPassword })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Failed to reset password.");
  }
  return { message: data.message || "Password has been successfully reset." };
};