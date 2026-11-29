export const SECTIONS = [
  { value: "trimestre_1", label: "1er trimestre" },
  { value: "trimestre_2", label: "2e trimestre" },
  { value: "trimestre_3", label: "3e trimestre" },
  { value: "essai_cm2", label: "Essai CM2" },
] as const;
export type SectionValue = (typeof SECTIONS)[number]["value"];
export const KINDS = [
  { value: "evaluation", label: "Évaluation" },
  { value: "epreuve", label: "Épreuve" },
] as const;
export const LEVELS = ["CI", "CP", "CE1", "CE2", "CM1", "CM2"] as const;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export type EvaluationResource = {
  id: string; title: string; description: string | null; section: SectionValue;
  kind: "evaluation" | "epreuve"; level: string | null; discipline: string | null;
  file_type: "pdf" | "docx"; status: string; created_at: string;
};
