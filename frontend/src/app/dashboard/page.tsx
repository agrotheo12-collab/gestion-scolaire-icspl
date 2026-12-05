"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import axios from "axios";

interface DashboardStats {
  total_eleves: number;
  total_classes: number;
  total_matieres: number;
  total_notes: number;
}

const statCards = [
  {
    key: "total_eleves",
    label: "Élèves inscrits",
    description: "Effectif total des élèves",
    icon: "👨‍🎓",
    href: "/dashboard/eleves",
  },
  {
    key: "total_classes",
    label: "Classes",
    description: "Classes de l'établissement",
    icon: "🏫",
    href: "/dashboard/classes",
  },
  {
    key: "total_matieres",
    label: "Matières",
    description: "Matières enseignées",
    icon: "📚",
    href: "/dashboard/matieres",
  },
  {
    key: "total_notes",
    label: "Notes enregistrées",
    description: "Résultats scolaires saisis",
    icon: "📊",
    href: "/dashboard/notes",
  },
] as const;

export default function DashboardPage() {
  const router = useRouter();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const token = sessionStorage.getItem("icspl_access_token");

      if (!token) {
        router.replace("/");
        return;
      }

      try {
        const response = await api.get<DashboardStats>("/stats");
        setStats(response.data);
      } catch (error: unknown) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          sessionStorage.removeItem("icspl_access_token");
          sessionStorage.removeItem("icspl_token_type");
          router.replace("/");
          return;
        }

        setErrorMessage(
          "Impossible de charger les statistiques. Veuillez réessayer."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  function handleLogout() {
    sessionStorage.removeItem("icspl_access_token");
    sessionStorage.removeItem("icspl_token_type");
    router.replace("/");
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col bg-[#263B18] text-white md:flex">
          <div className="border-b border-white/10 px-6 py-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#789B2F] text-xl font-bold">
                I
              </div>
              <div>
                <p className="font-bold tracking-wide">ICSPL</p>
                <p className="text-xs text-green-100/70">Gestion scolaire</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-2 px-4 py-7">
            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-green-100/50">
              Administration
            </p>

            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl bg-[#789B2F] px-4 py-3 text-sm font-semibold"
            >
              <span>▦</span>
              Tableau de bord
            </Link>

            <Link
              href="/dashboard/eleves"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10"
            >
              <span>👨‍🎓</span>
              Élèves
            </Link>

            <Link
              href="/dashboard/classes"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10"
            >
              <span>🏫</span>
              Classes
            </Link>

            <Link
              href="/dashboard/matieres"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10"
            >
              <span>📚</span>
              Matières
            </Link>

            <Link
              href="/dashboard/notes"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10"
            >
              <span>📊</span>
              Notes et résultats
            </Link>
          </nav>

          <div className="border-t border-white/10 p-5">
            <p className="text-xs text-green-100/50">
              Institut Communautaire
            </p>
            <p className="mt-1 text-sm font-medium">Saint Pierre de Limbé</p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 sm:px-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#627F25]">
                Espace administration
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                Tableau de bord
              </h1>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              Déconnexion
            </button>
          </header>

          <div className="p-6 sm:p-9">
            <div className="mb-8">
              <h2 className="text-xl font-bold text-slate-900">
                Bienvenue dans votre espace de gestion
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Voici un aperçu de la situation scolaire de votre établissement.
              </p>
            </div>

            {loading && (
              <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                Chargement des statistiques...
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {stats && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => (
                  <Link
                    key={card.key}
                    href={card.href}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">
                        {card.label}
                      </span>
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#789B2F]/10 text-xl">
                        {card.icon}
                      </span>
                    </div>
                    <p className="mt-5 text-3xl font-bold text-slate-900">
                      {stats[card.key]}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {card.description}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-9 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Gestion de l&apos;établissement
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Utilisez le menu de navigation pour gérer les élèves, les
                classes, les matières et les résultats scolaires de l&apos;ICSPL.
              </p>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              ©️ 2026 ICSPL — Tous droits réservés.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
