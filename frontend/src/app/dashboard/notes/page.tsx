"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import api from "@/lib/api";

interface Eleve {
  id: number;
  nom: string;
  prenom: string;
  matricule: string;
  classe_id: number;
}

interface Matiere {
  id: number;
  nom: string;
  coefficient: string | number;
}

interface Note {
  id: number;
  eleve_id: number;
  matiere_id: number;
  valeur: string | number;
  date: string;
}

interface FormulaireNote {
  eleve_id: string;
  matiere_id: string;
  valeur: string;
  date: string;
}

interface LigneReleve {
  matiere_id: number;
  matiere: string;
  coefficient: string | number;
  note: string | number;
}

interface Releve {
  eleve: Eleve;
  notes: LigneReleve[];
  total_coefficients: string | number;
  moyenne_ponderee: string | number;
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

function dateAujourdhui(): string {
  const date = new Date();
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, "0");
  const jour = String(date.getDate()).padStart(2, "0");

  return `${annee}-${mois}-${jour}`;
}

function afficherDate(date: string): string {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR");
}

export default function NotesPage() {
  const router = useRouter();

  const [notes, setNotes] = useState<Note[]>([]);
  const [eleves, setEleves] = useState<Eleve[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);

  const [recherche, setRecherche] = useState("");
  const [filtreEleve, setFiltreEleve] = useState("");

  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [modalOuvert, setModalOuvert] = useState(false);
  const [noteEnEdition, setNoteEnEdition] = useState<Note | null>(null);
  const [formulaire, setFormulaire] = useState<FormulaireNote>({
    eleve_id: "",
    matiere_id: "",
    valeur: "",
    date: "",
  });

  const [enregistrement, setEnregistrement] = useState(false);
  const [suppressionId, setSuppressionId] = useState<number | null>(null);

  const [releveOuvert, setReleveOuvert] = useState(false);
  const [releve, setReleve] = useState<Releve | null>(null);
  const [chargementReleve, setChargementReleve] = useState(false);

  const deconnecter = useCallback(() => {
    sessionStorage.removeItem("icspl_access_token");
    sessionStorage.removeItem("icspl_token_type");
    router.replace("/");
  }, [router]);

  const chargerDonnees = useCallback(async () => {
    try {
      setErreur("");

      const [responseNotes, responseEleves, responseMatieres] =
        await Promise.all([
          api.get<Note[]>("/notes"),
          api.get<Eleve[]>("/eleves"),
          api.get<Matiere[]>("/matieres"),
        ]);

      setNotes(responseNotes.data);
      setEleves(responseEleves.data);
      setMatieres(responseMatieres.data);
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

    void Promise.resolve().then(chargerDonnees);
  }, [chargerDonnees, router]);

  const elevesParId = useMemo(
    () => new Map(eleves.map((eleve) => [eleve.id, eleve])),
    [eleves]
  );

  const matieresParId = useMemo(
    () => new Map(matieres.map((matiere) => [matiere.id, matiere])),
    [matieres]
  );

  const notesFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();

    return notes.filter((note) => {
      const eleve = elevesParId.get(note.eleve_id);
      const matiere = matieresParId.get(note.matiere_id);

      const correspondRecherche =
        !terme ||
        `${eleve?.nom ?? ""} ${eleve?.prenom ?? ""}`
          .toLowerCase()
          .includes(terme) ||
        (eleve?.matricule ?? "").toLowerCase().includes(terme) ||
        (matiere?.nom ?? "").toLowerCase().includes(terme);

      const correspondEleve =
        !filtreEleve || note.eleve_id === Number(filtreEleve);

      return correspondRecherche && correspondEleve;
    });
  }, [notes, recherche, filtreEleve, elevesParId, matieresParId]);

  function ouvrirAjout() {
    setNoteEnEdition(null);
    setFormulaire({
      eleve_id: "",
      matiere_id: "",
      valeur: "",
      date: dateAujourdhui(),
    });
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  function ouvrirModification(note: Note) {
    setNoteEnEdition(note);
    setFormulaire({
      eleve_id: String(note.eleve_id),
      matiere_id: String(note.matiere_id),
      valeur: String(note.valeur),
      date: note.date,
    });
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  async function enregistrerNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const valeur = Number(formulaire.valeur);

    if (
      !Number.isFinite(valeur) ||
      valeur < 0 ||
      valeur > 100 ||
      !/^\d+(\.\d{1,2})?$/.test(formulaire.valeur.trim())
    ) {
      setErreur("La note doit être comprise entre 0 et 100 avec au maximum 2 décimales.");
      return;
    }

    if (!noteEnEdition && (!formulaire.eleve_id || !formulaire.matiere_id)) {
      setErreur("Veuillez sélectionner un élève et une matière.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");
      setMessage("");

      if (noteEnEdition) {
        await api.put(`/notes/${noteEnEdition.id}`, {
          valeur,
          date: formulaire.date || null,
        });

        setMessage("La note a été modifiée avec succès.");
      } else {
        await api.post("/notes", {
          eleve_id: Number(formulaire.eleve_id),
          matiere_id: Number(formulaire.matiere_id),
          valeur,
          ...(formulaire.date ? { date: formulaire.date } : {}),
        });

        setMessage("La note a été enregistrée avec succès.");
      }

      setModalOuvert(false);
      setNoteEnEdition(null);
      await chargerDonnees();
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

  async function supprimerNote(note: Note) {
    const eleve = elevesParId.get(note.eleve_id);
    const matiere = matieresParId.get(note.matiere_id);

    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer la note de ${eleve?.prenom ?? ""} ${eleve?.nom ?? ""} en ${matiere?.nom ?? "cette matière"} ?`
    );

    if (!confirmation) return;

    try {
      setSuppressionId(note.id);
      setErreur("");
      setMessage("");

      await api.delete(`/notes/${note.id}`);

      setMessage("La note a été supprimée avec succès.");
      await chargerDonnees();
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

  async function consulterReleve(eleve: Eleve) {
    try {
      setChargementReleve(true);
      setReleve(null);
      setErreur("");
      setReleveOuvert(true);

      const response = await api.get<Releve>(
        `/eleves/${eleve.id}/releve`
      );

      setReleve(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        deconnecter();
        return;
      }

      setErreur(messageErreur(error));
    } finally {
      setChargementReleve(false);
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
            className="block rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            📚 Matières
          </Link>
          <Link
            href="/dashboard/notes"
            className="block rounded-lg bg-white/15 px-4 py-3 text-sm font-semibold"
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
              Gestion des notes et résultats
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
                Liste des notes
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Enregistrez les notes et consultez les résultats des élèves.
              </p>
            </div>

            <button
              type="button"
              onClick={ouvrirAjout}
              className="rounded-lg bg-[#385B25] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2b471c]"
            >
              + Enregistrer une note
            </button>
          </div>

          {message && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {erreur && !modalOuvert && !releveOuvert && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erreur}
            </div>
          )}

          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Nombre de notes</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {notes.length}
              </p>
            </div>
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Élèves inscrits</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {eleves.length}
              </p>
            </div>
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Matières disponibles</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {matieres.length}
              </p>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 rounded-xl border bg-white p-4 shadow-sm md:grid-cols-2">
            <div>
              <label
                htmlFor="recherche"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Rechercher une note
              </label>
              <input
                id="recherche"
                type="search"
                value={recherche}
                onChange={(event) => setRecherche(event.target.value)}
                placeholder="Nom, prénom, matricule ou matière..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
              />
            </div>

            <div>
              <label
                htmlFor="filtreEleve"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Filtrer par élève
              </label>
              <select
                id="filtreEleve"
                value={filtreEleve}
                onChange={(event) => setFiltreEleve(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
              >
                <option value="">Tous les élèves</option>
                {eleves.map((eleve) => (
                  <option key={eleve.id} value={eleve.id}>
                    {eleve.prenom} {eleve.nom} — {eleve.matricule}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="border-b px-5 py-4">
              <p className="text-sm text-gray-600">
                Notes affichées :{" "}
                <span className="font-bold text-gray-900">
                  {notesFiltrees.length}
                </span>
                {" "} / {notes.length}
              </p>
            </div>

            {chargement ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Chargement des notes...
              </div>
            ) : notesFiltrees.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-semibold text-gray-700">
                  Aucune note trouvée
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {recherche || filtreEleve
                    ? "Essayez de modifier vos critères de recherche."
                    : "Enregistrez la première note."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                    <tr>
                      <th className="px-5 py-4">Élève</th>
                      <th className="px-5 py-4">Matricule</th>
                      <th className="px-5 py-4">Matière</th>
                      <th className="px-5 py-4">Coefficient</th>
                      <th className="px-5 py-4">Note / 100</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {notesFiltrees.map((note) => {
                      const eleve = elevesParId.get(note.eleve_id);
                      const matiere = matieresParId.get(note.matiere_id);

                      return (
                        <tr key={note.id} className="hover:bg-gray-50">
                          <td className="px-5 py-4 font-semibold text-gray-800">
                            {eleve
                              ? `${eleve.prenom} ${eleve.nom}`
                              : `Élève #${note.eleve_id}`}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {eleve?.matricule ?? "—"}
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            {matiere?.nom ?? `Matière #${note.matiere_id}`}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {matiere
                              ? Number(matiere.coefficient).toFixed(2)
                              : "—"}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold text-gray-800">
                              {Number(note.valeur).toFixed(2)}
                            </span>
                            <span className="text-gray-500"> / 100</span>
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {afficherDate(note.date)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => ouvrirModification(note)}
                                className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                              >
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => supprimerNote(note)}
                                disabled={suppressionId === note.id}
                                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                {suppressionId === note.id
                                  ? "Suppression..."
                                  : "Supprimer"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-6 rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="font-bold text-gray-800">
              Consulter un relevé de notes
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Sélectionnez un élève pour consulter ses notes et sa moyenne pondérée.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
              <select
                aria-label="Sélectionner un élève pour consulter son relevé"
                id="eleveReleve"
                defaultValue=""
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
              >
                <option value="" disabled>
                  Sélectionner un élève...
                </option>
                {eleves.map((eleve) => (
                  <option key={eleve.id} value={eleve.id}>
                    {eleve.prenom} {eleve.nom} — {eleve.matricule}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  const select = document.getElementById(
                    "eleveReleve"
                  ) as HTMLSelectElement | null;

                  const eleve = eleves.find(
                    (item) => item.id === Number(select?.value)
                  );

                  if (eleve) consulterReleve(eleve);
                  else setErreur("Veuillez sélectionner un élève.");
                }}
                className="rounded-lg bg-[#385B25] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2b471c]"
              >
                Consulter le relevé
              </button>
            </div>
          </div>
        </section>
      </main>

      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-5">
              <h3 className="text-lg font-bold text-gray-800">
                {noteEnEdition ? "Modifier la note" : "Enregistrer une note"}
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

            <form onSubmit={enregistrerNote} className="space-y-5 p-6">
              {erreur && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {erreur}
                </div>
              )}

              {!noteEnEdition && (
                <>
                  <div>
                    <label
                      htmlFor="eleve_id"
                      className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                      Élève
                    </label>
                    <select
                      id="eleve_id"
                      required
                      value={formulaire.eleve_id}
                      onChange={(event) =>
                        setFormulaire({
                          ...formulaire,
                          eleve_id: event.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                    >
                      <option value="">Sélectionner un élève...</option>
                      {eleves.map((eleve) => (
                        <option key={eleve.id} value={eleve.id}>
                          {eleve.prenom} {eleve.nom} — {eleve.matricule}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="matiere_id"
                      className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                      Matière
                    </label>
                    <select
                      id="matiere_id"
                      required
                      value={formulaire.matiere_id}
                      onChange={(event) =>
                        setFormulaire({
                          ...formulaire,
                          matiere_id: event.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                    >
                      <option value="">Sélectionner une matière...</option>
                      {matieres.map((matiere) => (
                        <option key={matiere.id} value={matiere.id}>
                          {matiere.nom} — Coef. {Number(matiere.coefficient).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {noteEnEdition && (
                <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                  <p>
                    <span className="font-semibold">Élève :</span>{" "}
                    {elevesParId.get(noteEnEdition.eleve_id)?.prenom}{" "}
                    {elevesParId.get(noteEnEdition.eleve_id)?.nom}
                  </p>
                  <p className="mt-1">
                    <span className="font-semibold">Matière :</span>{" "}
                    {matieresParId.get(noteEnEdition.matiere_id)?.nom}
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    L&apos;élève et la matière ne peuvent pas être modifiés ici.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="valeur"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Note sur 100
                </label>
                <input
                  id="valeur"
                  type="number"
                  required
                  min="0"
                  max="100"
                  step="0.01"
                  value={formulaire.valeur}
                  onChange={(event) =>
                    setFormulaire({
                      ...formulaire,
                      valeur: event.target.value,
                    })
                  }
                  placeholder="Ex. : 85.50"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                />
                <p className="mt-2 text-xs text-gray-500">
                  La note doit être comprise entre 0 et 100.
                </p>
              </div>

              <div>
                <label
                  htmlFor="date"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Date de la note
                </label>
                <input
                  id="date"
                  type="date"
                  value={formulaire.date}
                  onChange={(event) =>
                    setFormulaire({
                      ...formulaire,
                      date: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#385B25] focus:ring-2 focus:ring-[#385B25]/20"
                />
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
                  disabled={enregistrement || (!noteEnEdition && (eleves.length === 0 || matieres.length === 0))}
                  className="rounded-lg bg-[#385B25] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2b471c] disabled:opacity-50"
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : noteEnEdition
                      ? "Enregistrer les modifications"
                      : "Enregistrer la note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {releveOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Relevé de notes
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Institut Communautaire Saint Pierre de Limbé
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReleveOuvert(false)}
                className="text-2xl text-gray-400 hover:text-gray-700"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              {chargementReleve ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  Chargement du relevé...
                </div>
              ) : erreur ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {erreur}
                </div>
              ) : releve ? (
                <>
                  <div className="mb-5 rounded-lg bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Élève</p>
                    <p className="mt-1 font-bold text-gray-800">
                      {releve.eleve.prenom} {releve.eleve.nom}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      Matricule : {releve.eleve.matricule}
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[450px] text-left text-sm">
                      <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                        <tr>
                          <th className="px-4 py-3">Matière</th>
                          <th className="px-4 py-3">Coefficient</th>
                          <th className="px-4 py-3 text-right">Note / 100</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {releve.notes.map((ligne) => (
                          <tr key={ligne.matiere_id}>
                            <td className="px-4 py-3 font-medium text-gray-800">
                              {ligne.matiere}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {Number(ligne.coefficient).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-gray-800">
                              {Number(ligne.note).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                        {releve.notes.length === 0 && (
                          <tr>
                            <td
                              colSpan={3}
                              className="px-4 py-6 text-center text-gray-500"
                            >
                              Aucune note enregistrée pour cet élève.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border p-4">
                      <p className="text-sm text-gray-500">
                        Total des coefficients
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-800">
                        {Number(releve.total_coefficients).toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                      <p className="text-sm text-green-700">
                        Moyenne pondérée
                      </p>
                      <p className="mt-1 text-2xl font-bold text-green-800">
                        {Number(releve.moyenne_ponderee).toFixed(2)} / 100
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex justify-end border-t px-6 py-4">
              <button
                type="button"
                onClick={() => setReleveOuvert(false)}
                className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
