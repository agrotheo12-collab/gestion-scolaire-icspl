"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import api from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@icspl.edu.ht");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const { access_token, token_type } = response.data;

      if (!access_token) {
        throw new Error("Le serveur n'a pas retourné de jeton d'accès.");
      }

      sessionStorage.setItem("icspl_access_token", access_token);
      sessionStorage.setItem("icspl_token_type", token_type || "bearer");

      setPassword("");
      router.replace("/dashboard");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          setErrorMessage("Adresse e-mail ou mot de passe incorrect.");
        } else if (error.response?.status === 422) {
          setErrorMessage("Veuillez vérifier les informations saisies.");
        } else if (error.response) {
          setErrorMessage("Une erreur est survenue. Veuillez réessayer.");
        } else {
          setErrorMessage(
            "Impossible de contacter le serveur. Vérifiez que l'API est démarrée."
          );
        }
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Une erreur inattendue est survenue."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-[#526B24] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#B7D77A]/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-[#D0E59A]/20 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#789B2F] text-xl font-bold">
              I
            </div>
            <div>
              <p className="text-lg font-bold tracking-wide text-black">ICSPL</p>
              <p className="text-xs font-medium text-[#142B5F]">Gestion scolaire</p>
            </div>
          </div>

          <div className="relative z-10 max-w-xl">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-black">
              Institut Communautaire Saint Pierre de Limbé
            </p>
            <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
              Une gestion scolaire plus simple, plus efficace.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-black">
              Une plateforme centralisée pour gérer les élèves, les classes,
              les matières et les résultats scolaires de l&apos;ICSPL.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-sm text-slate-400">
            <span>INSTITUT COMMUNAUTAIRE SAINT PIERRE DE LIMBÉ</span>
            <span>Haïti</span>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-12">
          <div className="w-full max-w-md">
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#789B2F] text-xl font-bold text-white">
                I
              </div>
              <div>
                <p className="font-bold text-slate-900">ICSPL</p>
                <p className="text-xs text-slate-500">Gestion scolaire</p>
              </div>
            </div>

            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#627F25]">
                Espace administration
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                Bienvenue !
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Connectez-vous pour accéder à votre espace de gestion scolaire.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Adresse e-mail
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@icspl.edu.ht"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#789B2F] focus:ring-4 focus:ring-[#789B2F]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Entrez votre mot de passe"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#789B2F] focus:ring-4 focus:ring-[#789B2F]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#627F25] hover:text-[#43591A]"
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {errorMessage}
                </p>
              )}

              {successMessage && (
                <p
                  role="status"
                  className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  {successMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#789B2F] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#789B2F]/20 transition hover:bg-[#627F25] focus:outline-none focus:ring-4 focus:ring-[#789B2F]/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Connexion en cours..." : "Se connecter"}
              </button>
            </form>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              Accès réservé à l&apos;administrateur de l&apos;établissement.
            </p>

            <p className="mt-12 text-center text-xs text-slate-400">
              ©️ 2026 ICSPL — Tous droits réservés.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
