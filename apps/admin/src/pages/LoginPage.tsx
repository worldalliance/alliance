import { R } from "@alliance/common/result";
// eslint-disable-next-line api-client/named-hooks-only -- one-off request whose result no query cache holds
import {
  appHealthCheck,
  passwordlessLoginAsAdmin,
  SignInDto,
} from "@alliance/shared/client";
import { offersPasswordlessLogin } from "@alliance/sharedweb/lib/config";
import React, { useEffect, useState } from "react";
import { useAuth } from "../lib/AuthContext";

const LoginPage: React.FC = () => {
  const { login, loading } = useAuth();
  const [formData, setFormData] = useState<SignInDto>({
    email: "",
    password: "",
    mode: "cookie",
  });
  const [error, setError] = useState<string | null>(null);
  const [continuing, setContinuing] = useState(false);
  const [checkingServer, setCheckingServer] = useState<boolean>(true);

  useEffect(() => {
    const verifyServerRunning = async () => {
      setCheckingServer(true);
      try {
        await appHealthCheck();
        setError(null);
      } catch {
        setError("Unable to connect to server. Please try again later.");
      } finally {
        setCheckingServer(false);
      }
    };

    verifyServerRunning();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await login(formData.email, formData.password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const continueAsAdmin = async () => {
    if (continuing) return;
    setError(null);
    setContinuing(true);
    const loggedIn = await R.fromPromise(
      passwordlessLoginAsAdmin({ throwOnError: true }),
    );
    if (loggedIn.ok) {
      window.location.assign("/");
      return;
    }
    setError("Couldn't log in. Try again.");
    setContinuing(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-2">
      <div className="flex flex-col flex-grow items-center justify-center">
        <div className="w-full max-w-md px-8">
          {error && (
            <div className="bg-danger-soft mb-6 rounded-md p-4">
              <div className="flex justify-between items-center">
                <span className="text-danger">{error}</span>
              </div>
            </div>
          )}

          <div className="p-8 bg-surface rounded-md border border-line-strong">
            {checkingServer ? (
              <div className="text-center py-6">
                <p className="text-fg-muted">Checking server status...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {offersPasswordlessLogin() && (
                  <button
                    className="w-full flex justify-center text-center py-2 bg-fg text-surface rounded-md font-medium aria-disabled:opacity-60"
                    type="button"
                    aria-disabled={continuing}
                    onClick={() => void continueAsAdmin()}
                  >
                    {continuing ? "Logging in…" : "Continue as admin"}
                  </button>
                )}
                <div>
                  <input
                    className="w-full rounded-md border border-line-strong p-3"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    required
                    name="email"
                    autoComplete="email"
                  />
                </div>
                <div>
                  <input
                    className="w-full rounded-md border border-line-strong p-3"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="password"
                    autoComplete="current-password"
                    required
                    name="password"
                  />
                </div>

                <div className="pt-2">
                  <button
                    className="w-full flex justify-center text-center py-2 bg-fg text-surface rounded-md font-medium"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Logging in..." : "Log in"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
