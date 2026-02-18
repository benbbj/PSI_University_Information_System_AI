import { useState } from "react";
import "../styles/LoginPage.css";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContextx";

export const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const success = await login(email, password);
    if (success) {
      navigate("/");
    } else {
      setError("Invalid email or password");
    }
  };

  return (
    <div className="pageWrapper">
      <div className="login-container">
        <div className="main-content">
          <div className="login-box">
            <h2>Login to UIS</h2>
            <form onSubmit={handleSubmit}>
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@student.tuke.sk"
              />

              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />

              {error && <p className="error-text">{error}</p>}
              <button type="submit">Sign In</button>
            </form>

            <p>
              Forgot your password? <a href="#">Reset it here</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
