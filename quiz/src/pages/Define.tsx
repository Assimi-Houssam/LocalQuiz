import { useState } from "react";

type Motif =
  | ""
  | "Nouvelle recrue"
  | "recyclage"
  | "Soutraitant"
  | "anapec"
  | "interimaire";

interface DefineData {
  name: string;
  company: string;
  cin: string;
  motif: Motif;
}

interface Props {
  onStart: (data: DefineData) => void;
}

export default function Define({ onStart }: Props) {
  const [form, setForm] = useState<DefineData>({
    name: "",
    company: "",
    cin: "",
    motif: "",
  });

  const motifOptions: Motif[] = [
    "",
    "recyclage",
    "Nouvelle recrue",
  ];

  const motifOptionsExtern: Motif[] = ["", "anapec", "interimaire", "Soutraitant"];

  const update = (k: keyof DefineData, v: string) => {
    setForm((s) => {
      // if company changes, reset motif
      if (k === "company" && v !== s.company) {
        return { ...s, [k]: v, motif: "" };
      }
      return { ...s, [k]: v };
    });
  };

  const canStart =
    form.name.trim() !== "" &&
    form.cin.trim() !== "" &&
    form.motif !== "" &&
    form.company.trim() !== "";

  return (
    <div className="max-w-xl mx-auto p-6">
      <h2 className="text-xl font-semibold mb-4">
        Start Quiz — Participant Info
      </h2>

      <label className="block mb-2">
        <div className="text-sm mb-1">nom & prenom</div>
        <input
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          required
          className="w-full border px-3 py-2 rounded"
          placeholder="Full name"
        />
      </label>

      <label className="block mb-4">
        <div className="text-sm mb-1">societe</div>
        <select
          value={
            form.company === "extern" ||
            (form.company !== "sonasid" && form.company !== "")
              ? "extern"
              : form.company
          }
          onChange={(e) => {
            if (e.target.value === "extern") {
              update("company", "extern");
            } else {
              update("company", e.target.value);
            }
          }}
          className="w-full border px-3 py-2 rounded"
        >
          <option value="">-- select company --</option>
          <option value="sonasid">sonasid</option>
          <option value="extern">externe</option>
        </select>
        {(form.company === "extern" ||
          (form.company !== "" && form.company !== "sonasid")) && (
          <input
            value={form.company === "extern" ? "" : form.company}
            onChange={(e) => update("company", e.target.value)}
            className="w-full border px-3 py-2 rounded mt-2"
            placeholder="Enter company name"
            required
          />
        )}
      </label>

      <label className="block mb-2">
        <div className="text-sm mb-1">CIN / matricule</div>
        <input
          value={form.cin}
          onChange={(e) => update("cin", e.target.value)}
          className="w-full border px-3 py-2 rounded"
          placeholder="CIN / ID / matricule"
        />
      </label>

      <label className="block mb-4">
        <div className="text-sm mb-1">Motif</div>
        <select
          value={form.motif}
          onChange={(e) => update("motif", e.target.value)}
          className="w-full border px-3 py-2 rounded"
        >
          {(form.company === "sonasid" ? motifOptions : motifOptionsExtern).map(
            (m) => (
              <option key={m} value={m}>
                {m === "" ? "-- select motif --" : m}
              </option>
            )
          )}
        </select>
      </label>

      <div className="flex justify-center mt-8">
        <button
          disabled={!canStart}
          onClick={() => onStart(form)}
          className={`px-4 py-2 rounded text-white ${
            canStart ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400"
          }`}
        >
          Start Quiz
        </button>
      </div>
    </div>
  );
}
