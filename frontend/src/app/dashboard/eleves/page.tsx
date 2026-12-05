"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import api from "@/lib/api";

interface Eleve {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  date_naissance: string;
  sexe: "M" | "F";
  classe_id: number;
}

interface Classe {
  id: number;
  nom: string;
  annee_scolaire: string;
}

interface FormulaireEleve {
  nom: string;
  prenom: string;
  date_naissance: string;
  sexe: "M" | "F";
  classe_id: string;
}

const formulaireVide: FormulaireEleve = {
  nom: "",
  prenom: "",
  date_naissance: "",
  sexe: "M",
  classe_id: "",
};

function messageErreur(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      return detail.map((item: { msg?: string }) => item.msg).join(", ");
    }

    if (!error.response) {
      return "Impossible de contacter le serveur. Vérifiez que le backend fonctionne.";
    }
  }

  return "Une erreur inattendue est survenue.";
}

export default function ElevesPage() {
  const router = useRouter();

  const [eleves, setEleves] = useState<Eleve[]>([]);
  const [classes, setClasses] = useState<Classe[]>([]);
  const [recherche, setRecherche] = useState("");
  const [filtreClasse, setFiltreClasse] = useState("");
  const [formulaire, setFormulaire] = useState<FormulaireEleve>(formulaireVide);
  const [eleveModifie, setEleveModifie] = useState<number | null>(null);
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  const gererErreurAuthentification = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        sessionStorage.removeItem("icspl_access_token");
        sessionStorage.removeItem("icspl_token_type");
        router.replace("/");
        return true;
      }

      return false;
    },
    [router]
  );

  const chargerDonnees = useCallback(
    async (terme: string, classeId: string) => {
      setChargement(true);
      setErreur("");

      try {
        const [reponseEleves, reponseClasses] = await Promise.all([
          api.get<Eleve[]>("/eleves", {
            params: {
              ...(terme.trim() ? { recherche: terme.trim() } : {}),
              ...(classeId ? { classe_id: Number(classeId) } : {}),
            },
          }),
          api.get<Classe[]>("/classes"),
        ]);

        setEleves(reponseEleves.data);
        setClasses(reponseClasses.data);
      } catch (error: unknown) {
        if (!gererErreurAuthentification(error)) {
          setErreur(messageErreur(error));
        }
      } finally {
        setChargement(false);
      }
    },
    [gererErreurAuthentification]
  );

  useEffect(() => {
    if (!sessionStorage.getItem("icspl_access_token")) {
      router.replace("/");
      return;
    }

    void Promise.resolve().then(() => chargerDonnees("", ""));
  }, [router, chargerDonnees]);

  function ouvrirCreation() {
    setEleveModifie(null);
    setFormulaire(formulaireVide);
    setErreur("");
    setSucces("");
    setFormulaireOuvert(true);
  }

  function ouvrirModification(eleve: Eleve) {
    setEleveModifie(eleve.id);
    setFormulaire({
      nom: eleve.nom,
      prenom: eleve.prenom,
      date_naissance: eleve.date_naissance,
      sexe: eleve.sexe,
      classe_id: String(eleve.classe_id),
    });
    setErreur("");
    setSucces("");
    setFormulaireOuvert(true);
  }

  function fermerFormulaire() {
    setFormulaireOuvert(false);
    setEleveModifie(null);
    setFormulaire(formulaireVide);
    setErreur("");
  }

  async function enregistrerEleve(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnregistrement(true);
    setErreur("");
    setSucces("");

    const donnees = {
      nom: formulaire.nom.trim(),
      prenom: formulaire.prenom.trim(),
      date_naissance: formulaire.date_naissance,
      sexe: formulaire.sexe,
      classe_id: Number(formulaire.classe_id),
    };

    try {
      if (eleveModifie !== null) {
        await api.put(`/eleves/${eleveModifie}`, donnees);
        setSucces("Les informations de l'élève ont été modifiées.");
      } else {
        await api.post("/eleves", donnees);
        setSucces("L'élève a été enregistré avec succès.");
      }

      fermerFormulaire();
      await chargerDonnees(recherche, filtreClasse);
    } catch (error: unknown) {
      if (!gererErreurAuthentification(error)) {
        setErreur(messageErreur(error));
      }
    } finally {
      setEnregistrement(false);
    }
  }

  async function supprimerEleve(eleve: Eleve) {
    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer ${eleve.prenom} ${eleve.nom} ?`
    );

    if (!confirmation) return;

    setErreur("");
    setSucces("");

    try {
      await api.delete(`/eleves/${eleve.id}`);
      setSucces("L'élève a été supprimé.");
      await chargerDonnees(recherche, filtreClasse);
    } catch (error: unknown) {
      if (!gererErreurAuthentification(error)) {
        setErreur(messageErreur(error));
      }
    }
  }

  function obtenirNomClasse(classeId: number) {
    return classes.find((classe) => classe.id === classeId)?.nom ?? "Inconnue";
  }

  function deconnexion() {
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

            <Link href="/dashboard" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10">
              <span>▦</span>
              Tableau de bord
            </Link>

            <Link href="/dashboard/eleves" className="flex items-center gap-3 rounded-xl bg-[#789B2F] px-4 py-3 text-sm font-semibold">
              <span>👨‍🎓</span>
              Élèves
            </Link>

            <Link href="/dashboard/classes" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10">
              <span>🏫</span>
              Classes
            </Link>

            <Link href="/dashboard/matieres" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10">
              <span>📚</span>
              Matières
            </Link>

            <Link href="/dashboard/notes" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-green-50/80 transition hover:bg-white/10">
              <span>📊</span>
              Notes et résultats
            </Link>
          </nav>

          <div className="border-t border-white/10 p-5">
            <p className="text-xs text-green-100/50">Institut Communautaire</p>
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
                Gestion des élèves
              </h1>
            </div>

            <button
              type="button"
              onClick={deconnexion}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              Déconnexion
            </button>
          </header>

          <div className="p-5 sm:p-9">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Liste des élèves
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Consultez et gérez les dossiers des élèves de l&apos;établissement.
                </p>
              </div>

              <button
                type="button"
                onClick={ouvrirCreation}
                className="rounded-xl bg-[#627F25] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4D651D]"
              >
                + Ajouter un élève
              </button>
            </div>

            {erreur && (
              <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {erreur}
              </div>
            )}

            {succes && (
              <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                {succes}
              </div>
            )}

            <div className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[1fr_230px_auto]">
              <input
                type="search"
                value={recherche}
                onChange={(event) => setRecherche(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    chargerDonnees(recherche, filtreClasse);
                  }
                }}
                placeholder="Rechercher par nom, prénom ou matricule..."
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#789B2F] focus:ring-2 focus:ring-[#789B2F]/15"
              />

              <select
                value={filtreClasse}
                onChange={(event) => {
                  setFiltreClasse(event.target.value);
                  chargerDonnees(recherche, event.target.value);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
              >
                <option value="">Toutes les classes</option>
                {classes.map((classe) => (
                  <option key={classe.id} value={classe.id}>
                    {classe.nom}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => chargerDonnees(recherche, filtreClasse)}
                className="rounded-lg bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                Rechercher
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h3 className="font-bold text-slate-800">Dossiers scolaires</h3>
                <span className="text-xs text-slate-500">
                  {eleves.length} élève(s)
                </span>
              </div>

              {chargement ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Chargement des élèves...
                </p>
              ) : eleves.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-3xl">👨‍🎓</p>
                  <p className="mt-3 font-semibold text-slate-700">
                    Aucun élève trouvé
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Modifiez votre recherche ou ajoutez un nouvel élève.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Matricule</th>
                        <th className="px-5 py-4">Nom et prénom</th>
                        <th className="px-5 py-4">Date de naissance</th>
                        <th className="px-5 py-4">Sexe</th>
                        <th className="px-5 py-4">Classe</th>
                        <th className="px-5 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {eleves.map((eleve) => (
                        <tr key={eleve.id} className="transition hover:bg-slate-50">
                          <td className="px-5 py-4 font-semibold text-[#627F25]">
                            {eleve.matricule}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {eleve.nom}
                            </p>
                            <p className="text-xs text-slate-500">
                              {eleve.prenom}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {eleve.date_naissance}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {eleve.sexe === "F" ? "Féminin" : "Masculin"}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {obtenirNomClasse(eleve.classe_id)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => ouvrirModification(eleve)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                              >
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => supprimerEleve(eleve)}
                                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              ©️ 2026 ICSPL — Tous droits réservés.
            </p>
          </div>
        </section>
      </div>

      {formulaireOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {eleveModifie !== null ? "Modifier un élève" : "Nouvel élève"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Renseignez les informations du dossier scolaire.
                </p>
              </div>
              <button
                type="button"
                onClick={fermerFormulaire}
                className="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form onSubmit={enregistrerEleve} className="space-y-5 p-6">
              {erreur && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {erreur}
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="nom" className="mb-2 block text-sm font-medium text-slate-700">
                    Nom de famille
                  </label>
                  <input
                    id="nom"
                    required
                    minLength={2}
                    maxLength={100}
                    value={formulaire.nom}
                    onChange={(event) => setFormulaire({ ...formulaire, nom: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
                  />
                </div>

                <div>
                  <label htmlFor="prenom" className="mb-2 block text-sm font-medium text-slate-700">
                    Prénom
                  </label>
                  <input
                    id="prenom"
                    required
                    minLength={2}
                    maxLength={100}
                    value={formulaire.prenom}
                    onChange={(event) => setFormulaire({ ...formulaire, prenom: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
                  />
                </div>

                <div>
                  <label htmlFor="date_naissance" className="mb-2 block text-sm font-medium text-slate-700">
                    Date de naissance
                  </label>
                  <input
                    id="date_naissance"
                    type="date"
                    required
                    value={formulaire.date_naissance}
                    onChange={(event) => setFormulaire({ ...formulaire, date_naissance: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
                  />
                </div>

                <div>
                  <label htmlFor="sexe" className="mb-2 block text-sm font-medium text-slate-700">
                    Sexe
                  </label>
                  <select
                    id="sexe"
                    required
                    value={formulaire.sexe}
                    onChange={(event) => setFormulaire({ ...formulaire, sexe: event.target.value as "M" | "F" })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
                  >
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="classe_id" className="mb-2 block text-sm font-medium text-slate-700">
                    Classe
                  </label>
                  <select
                    id="classe_id"
                    required
                    value={formulaire.classe_id}
                    onChange={(event) => setFormulaire({ ...formulaire, classe_id: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#789B2F]"
                  >
                    <option value="">Sélectionner une classe</option>
                    {classes.map((classe) => (
                      <option key={classe.id} value={classe.id}>
                        {classe.nom} — {classe.annee_scolaire}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {eleveModifie === null && (
                <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
                  Le matricule sera généré automatiquement lors de l&apos;enregistrement.
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={fermerFormulaire}
                  className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={enregistrement || classes.length === 0}
                  className="rounded-lg bg-[#627F25] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#4D651D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : eleveModifie !== null
                      ? "Enregistrer les modifications"
                      : "Enregistrer l'élève"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
