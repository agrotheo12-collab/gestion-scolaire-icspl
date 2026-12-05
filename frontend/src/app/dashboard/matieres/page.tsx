"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import api from "@/lib/api";

interface Matiere {
  id: number;
  nom: string;
  coefficient: string | number;
}

interface FormulaireMatiere {
  nom: string;
  coefficient: string;
}

function messageErreur(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => item.msg).join(", ");
    }

    return "Une erreur est survenue lors de la communication avec le serveur.";
  }

  return "Une erreur inattendue est survenue.";
}

export default function MatieresPage() {
  const router = useRouter();

  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [modalOuvert, setModalOuvert] = useState(false);
  const [matiereEnEdition, setMatiereEnEdition] = useState<Matiere | null>(null);
  const [formulaire, setFormulaire] = useState<FormulaireMatiere>({
    nom: "",
    coefficient: "1",
  });
  const [enregistrement, setEnregistrement] = useState(false);
  const [suppressionId, setSuppressionId] = useState<number | null>(null);

  const deconnecter = useCallback(() => {
    sessionStorage.removeItem("icspl_access_token");
    sessionStorage.removeItem("icspl_token_type");
    router.replace("/");
  }, [router]);

  const chargerMatieres = useCallback(async () => {
    try {
      setErreur("");
      const response = await api.get<Matiere[]>("/matieres");
      setMatieres(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        deconnecter();
        return;
      }
      setErreur(messageErreur(error));
    } finally {
      setChargement(false);
    }
  }, [deconnecter]);

  useEffect(() => {
    const token = sessionStorage.getItem("icspl_access_token");

    if (!token) {
      router.replace("/");
      return;
    }

    void Promise.resolve().then(chargerMatieres);
  }, [chargerMatieres, router]);

  const matieresFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();

    if (!terme) return matieres;

    return matieres.filter((matiere) =>
      matiere.nom.toLowerCase().includes(terme)
    );
  }, [matieres, recherche]);

  function ouvrirAjout() {
    setMatiereEnEdition(null);
    setFormulaire({ nom: "", coefficient: "1" });
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  function ouvrirModification(matiere: Matiere) {
    setMatiereEnEdition(matiere);
    setFormulaire({
      nom: matiere.nom,
      coefficient: String(matiere.coefficient),
    });
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  async function enregistrerMatiere(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nom = formulaire.nom.trim();
    const coefficient = Number(formulaire.coefficient);

    if (nom.length < 2) {
      setErreur("Le nom de la matière doit contenir au moins 2 caractères.");
      return;
    }

    if (
      !Number.isFinite(coefficient) ||
      coefficient <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formulaire.coefficient.trim())
    ) {
      setErreur(
        "Le coefficient doit être un nombre positif avec au maximum 2 décimales."
      );
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");
      setMessage("");

      const donnees = { nom, coefficient };

      if (matiereEnEdition) {
        await api.put(`/matieres/${matiereEnEdition.id}`, donnees);
        setMessage("La matière a été modifiée avec succès.");
      } else {
        await api.post("/matieres", donnees);
        setMessage("La matière a été ajoutée avec succès.");
      }

      setModalOuvert(false);
      setMatiereEnEdition(null);
      setFormulaire({ nom: "", coefficient: "1" });
      await chargerMatieres();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        deconnecter();
        return;
      }
      setErreur(messageErreur(error));
    } finally {
      setEnregistrement(false);
    }
  }

  async function supprimerMatiere(matiere: Matiere) {
    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer la matière « ${matiere.nom} » ?`
    );

    if (!confirmation) return;

    try {
      setSuppressionId(matiere.id);
      setErreur("");
      setMessage("");

      await api.delete(`/matieres/${matiere.id}`);

      setMessage("La matière a été supprimée avec succès.");
      await chargerMatieres();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        deconnecter();
        return;
      }
      setErreur(messageErreur(error));
    } finally {
      setSuppressionId(null);
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#263B18] text-white md:flex">
        <div className="border-b border-white/10 px-6 py-6">
          <h1 className="text-2xl font-bold">ICSPL</h1>
          <p className="mt-1 text-sm text-green-100">Gestion scolaire</p>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <Link
            href="/dashboard"
            className="block rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            ▦ Tableau de bord
          </Link>
          <Link
            href="/dashboard/eleves"
            className="block rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            👨‍🎓 Élèves
          </Link>
          <Link
            href="/dashboard/classes"
            className="block rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            🏫 Classes
          </Link>
          <Link
            href="/dashboard/matieres"
            className="block rounded-lg bg-white/15 px-4 py-3 text-sm font-semibold"
          >
            📚 Matières
          </Link>
          <Link
            href="/dashboard/notes"
            className="block rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            📊 Notes et résultats
          </Link>
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="text-xs text-green-100">Institut Communautaire</p>
          <p className="text-xs text-green-100">Saint Pierre de Limbé</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex flex-col justify-between gap-3 border-b bg-white px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-sm text-gray-500">Espace administration</p>
            <h2 className="text-xl font-bold text-gray-800">
              Gestion des matières
            </h2>
          </div>

          <button
            type="button"
            onClick={deconnecter}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Déconnexion
          </button>
        </header>

        <section className="p-5 sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Liste des matières
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Consultez et gérez les matières et leurs coefficients.
              </p>
            </div>

            <button
              type="button"
              onClick={ouvrirAjout}
              className="rounded-lg bg-[#385B25] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2b471c]"
            >
              + Ajouter une matière
            </button>
          </div>

          {message && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {erreur && !modalOuvert && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erreur}
            </div>
          )}

          <div className="mb-5 rounded-xl border bg-white p-4 shadow-sm">
            <label
              htmlFor="recherche"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Rechercher une matière
            </label>
            <input
              id="recherche"
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Nom de la matière..."
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
            />
          </div>

          <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="border-b px-5 py-4">
              <p className="text-sm text-gray-600">
                Nombre de matières :{" "}
                <span className="font-bold text-gray-900">
                  {matieres.length}
                </span>
              </p>
            </div>

            {chargement ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Chargement des matières...
              </div>
            ) : matieresFiltrees.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-semibold text-gray-700">
                  Aucune matière trouvée
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {recherche
                    ? "Essayez une autre recherche."
                    : "Ajoutez votre première matière."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                    <tr>
                      <th className="px-5 py-4">ID</th>
                      <th className="px-5 py-4">Nom de la matière</th>
                      <th className="px-5 py-4">Coefficient</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {matieresFiltrees.map((matiere) => (
                      <tr key={matiere.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4 font-medium text-gray-600">
                          {matiere.id}
                        </td>
                        <td className="px-5 py-4 font-semibold text-gray-800">
                          {matiere.nom}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {Number(matiere.coefficient).toFixed(2)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => ouvrirModification(matiere)}
                              className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => supprimerMatiere(matiere)}
                              disabled={suppressionId === matiere.id}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              {suppressionId === matiere.id
                                ? "Suppression..."
                                : "Supprimer"}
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
        </section>
      </main>

      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-5">
              <h3 className="text-lg font-bold text-gray-800">
                {matiereEnEdition ? "Modifier la matière" : "Ajouter une matière"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOuvert(false)}
                className="text-2xl text-gray-400 hover:text-gray-700"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form onSubmit={enregistrerMatiere} className="space-y-5 p-6">
              {erreur && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {erreur}
                </div>
              )}

              <div>
                <label
                  htmlFor="nom"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Nom de la matière
                </label>
                <input
                  id="nom"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={formulaire.nom}
                  onChange={(event) =>
                    setFormulaire({
                      ...formulaire,
                      nom: event.target.value,
                    })
                  }
                  placeholder="Ex. : Mathématiques"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="coefficient"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Coefficient
                </label>
                <input
                  id="coefficient"
                  type="number"
                  required
                  min="0.01"
                  max="999.99"
                  step="0.01"
                  value={formulaire.coefficient}
                  onChange={(event) =>
                    setFormulaire({
                      ...formulaire,
                      coefficient: event.target.value,
                    })
                  }
                  placeholder="Ex. : 2"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Le coefficient doit être supérieur à zéro.
                </p>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setModalOuvert(false)}
                  disabled={enregistrement}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={enregistrement}
                  className="rounded-lg bg-[#385B25] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2b471c] disabled:opacity-50"
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : matiereEnEdition
                      ? "Enregistrer les modifications"
                      : "Ajouter la matière"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
