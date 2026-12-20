
import { useState } from "react";
import {
  Boxes,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  UserRound,
  Phone,
  UserPlus,
  LogIn
} from "lucide-react";
import "./Login.css";

const API = "http://localhost:5000/api";

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [loading, setLoading] = useState(false);

  const switchMode = () => {
    setIsRegister(!isRegister);
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setConfirmPassword("");
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      if (isRegister) {
        if (password.length < 12) {
          throw new Error("Password must contain at least 12 characters.");
        }

        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        const response = await fetch(`${API}/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Registration failed.");
        }

        setIsRegister(false);
        setPassword("");
        setConfirmPassword("");
        setName("");
        setPhone("");

        setMessageType("success");
        setMessage(data.message || "Account created successfully. Please sign in.");
        return;
      }

      const response = await fetch(`${API}/users/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      if (!data.token || !(data.user || data.safeUser)) {
        throw new Error("Invalid server response.");
      }

      onLogin(data);

    } catch (error) {
      setMessageType("error");
      setMessage(error.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        <div className="login-brand">
          <div className="login-brand-icon">
            <Boxes size={30} />
          </div>

          <h1>StockFlow</h1>
          <p>SMART INVENTORY MANAGEMENT</p>
        </div>

        <div className="login-card">

          <div className="login-heading">
            <span>{isRegister ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</span>

            <h2>
              {isRegister ? "Create an account" : "Sign in to your account"}
            </h2>

            <p>
              {isRegister
                ? "Register as a customer to start using StockFlow."
                : "Enter your credentials to access your workspace."}
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            {isRegister && (
              <>
                <label>Full Name</label>

                <div className="login-input">
                  <UserRound size={19} />

                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>

                <label>Phone Number</label>

                <div className="login-input">
                  <Phone size={19} />

                  <input
                    type="tel"
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <label>Email Address</label>

            <div className="login-input">
              <Mail size={19} />

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>

            <div className="login-input">
              <LockKeyhole size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder={isRegister ? "Minimum 12 characters" : "Enter your password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={isRegister ? 12 : undefined}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {isRegister && (
              <>
                <label>Confirm Password</label>

                <div className="login-input">
                  <LockKeyhole size={19} />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            {message && (
              <p className={`login-message ${messageType}`}>
                {message}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading
                ? (isRegister ? "Creating Account..." : "Signing In...")
                : (isRegister ? "Create Account" : "Sign In")}

              {!loading && (
                isRegister
                  ? <UserPlus size={18} />
                  : <ArrowRight size={18} />
              )}
            </button>

          </form>

          <div className="register-switch">
            {isRegister ? "Already have an account?" : "New to StockFlow?"}

            <button type="button" onClick={switchMode}>
              {isRegister ? (
                <><LogIn size={15} /> Sign In</>
              ) : (
                <><UserPlus size={15} /> Create Account</>
              )}
            </button>
          </div>

          <div className="login-footer">
            <span className="login-status-dot" />
            Secure Inventory Workspace
          </div>
        </div>

        <p className="login-copyright">
          © 2026 StockFlow. Inventory Management System.
        </p>

      </div>
    </div>
  );
}

export default Login;
