export interface SlideFile {
  id: string;
  name: string;
  file: File;
}

export type AspectRatio = "16:9" | "4:3" | "a4-portrait" | "a4-landscape";

export const RATIO_LABELS: Record<AspectRatio, string> = {
  "16:9": "16:9 — ワイドスクリーン",
  "4:3": "4:3 — スタンダード",
  "a4-portrait": "A4 縦 (210×297mm)",
  "a4-landscape": "A4 横 (297×210mm)",
};

export const RATIO_DIMENSIONS: Record<AspectRatio, { width: string; height: string }> = {
  "16:9": { width: "338.67mm", height: "190.5mm" },
  "4:3": { width: "254mm", height: "190.5mm" },
  "a4-portrait": { width: "210mm", height: "297mm" },
  "a4-landscape": { width: "297mm", height: "210mm" },
};

/** プレビュー用の幅/高さ比率（数値） */
export const RATIO_ASPECT: Record<AspectRatio, number> = {
  "16:9": 338.67 / 190.5,   // ≈ 1.778
  "4:3": 254 / 190.5,        // ≈ 1.333
  "a4-portrait": 210 / 297,  // ≈ 0.707
  "a4-landscape": 297 / 210, // ≈ 1.414
};
