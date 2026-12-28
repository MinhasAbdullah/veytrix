import { useState, type FormEvent } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../hooks/useAuth";

const input =
  "w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors([]);

    if (password !== confirm) {
      setErrors(["Passwords do not match."]);
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/api/auth/register/", { email, password });
      await login(email, password); // sign in right after registering
      navigate("/");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as Record<string, string[] | string>;
        setErrors(
          Object.values(data).flatMap((msg) => (Array.isArray(msg) ? msg : [String(msg)])),
        );
      } else {
        setErrors(["Something went wrong. Try again."]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-gray-200 rounded-xl p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold text-gray-900">Create your Veytrix account</h1>

        {errors.length > 0 && (
          <ul className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2 space-y-1">
            {errors.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}

        <div>
          <label htmlFor="r-email" className="block text-sm text-gray-600 mb-1">Email</label>
          <input id="r-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="r-pass" className="block text-sm text-gray-600 mb-1">Password</label>
          <input id="r-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          <p className="text-xs text-gray-500 mt-1">At least 8 characters, not too common, not only numbers.</p>
        </div>
        <div>
          <label htmlFor="r-conf" className="block text-sm text-gray-600 mb-1">Confirm password</label>
          <input id="r-conf" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>

        <p className="text-sm text-gray-600 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}