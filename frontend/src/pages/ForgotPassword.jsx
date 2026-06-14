import { useState } from "react";
import { Link } from "react-router-dom";
import GlassCard from "../components/GlassCard";
import GlowButton from "../components/GlowButton";

export default function ForgotPassword() {
  const [customerId, setCustomerId] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="ai-page-bg min-h-screen px-6 py-10 text-slate-100">
      <div className="mx-auto flex min-h-[85vh] max-w-xl items-center justify-center">
        <GlassCard className="w-full p-8 md:p-10" hover={false}>
          <p className="text-xs tracking-wide text-slate-400">BIDGENIE AI ACCESS</p>
          <h1 className="mt-2 text-3xl font-semibold">Reset Password</h1>
          <p className="mt-2 text-sm text-slate-400">
            Enter your Customer ID and we will help you regain access.
          </p>

          {submitted ? (
            <div className="mt-6 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 p-4">
              <p className="text-sm text-slate-200">
                Password reset is not available yet. Please contact support or create a new account.
              </p>
              <Link
                to="/register"
                className="mt-3 inline-block text-sm text-[#7C3AED] hover:text-white transition"
              >
                Create New Account
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder=" "
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  required
                  className="floating-input w-full rounded-xl border border-white/10 bg-[#0F172A]/80 px-4 pb-3 pt-6 text-slate-100 outline-none transition-all duration-300 focus:border-[#7C3AED]"
                />
                <label className="floating-label">Customer ID</label>
              </div>
              <GlowButton type="submit" className="w-full">Request Reset</GlowButton>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between text-sm text-slate-300">
            <Link to="/login" className="transition-all duration-300 hover:text-white">Back to Login</Link>
            <Link to="/register" className="transition-all duration-300 hover:text-white">Register</Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}