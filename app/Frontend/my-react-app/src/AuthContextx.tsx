// src/AuthContextx.tsx
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

interface User {
  username: string;
  email: string;
  role: string;
  teacherId?: string;
  studentId?: string;
}

interface AuthContextType {
  isLoggedIn: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // 🧠 On app start, check for token
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    fetch("http://localhost:8080/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.error && data.email) {
          setUser({
            username: data.username || data.email.split("@")[0],
            email: data.email,
            role: data.role,
            teacherId: data.teacherId,
            studentId: data.studentId,
          });
          setIsLoggedIn(true);
        } else {
          localStorage.removeItem("token");
        }
      })
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  // ✅ Login function
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch("http://localhost:8080/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.accessToken) {
        localStorage.setItem("token", data.accessToken);
        
        // Fetch full user data including teacherId/studentId
        const meRes = await fetch("http://localhost:8080/auth/me", {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        const meData = await meRes.json();
        
        setUser({ 
          username: data.username, 
          email: data.email, 
          role: data.role,
          teacherId: meData.teacherId,
          studentId: meData.studentId,
        });
        setIsLoggedIn(true);
        return true;
      } else {
        console.error("Login failed:", data.error);
        return false;
      }
    } catch (err) {
      console.error("Network error:", err);
      return false;
    }
  };

  // ✅ Logout
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setIsLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
