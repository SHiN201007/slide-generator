"use client";

import type { AspectRatio } from "@/types";
import { RATIO_LABELS } from "@/types";

const RATIO_OPTIONS: AspectRatio[] = ["16:9", "4:3", "a4-portrait", "a4-landscape"];

interface ExportPanelProps {
  ratio: AspectRatio;
  onRatioChange: (ratio: AspectRatio) => void;
  fileName: string;
  onFileNameChange: (name: string) => void;
  slideCount: number;
  isExporting: boolean;
  exportError: string | null;
  onExport: () => void;
}

export default function ExportPanel({
  ratio,
  onRatioChange,
  fileName,
  onFileNameChange,
  slideCount,
  isExporting,
  exportError,
  onExport,
}: ExportPanelProps) {
  return (
    <div className="flex flex-col h-full p-5 gap-6">
      <div>
        <h2 className="text-sm font-semibold text-gray-200 mb-1">エクスポート設定</h2>
        <p className="text-xs text-gray-500">PDFのページサイズを選択してください</p>
      </div>

      {/* ページサイズ選択 */}
      <div className="flex flex-col gap-2">
        <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">
          ページサイズ
        </span>
        {RATIO_OPTIONS.map((r) => (
          <button
            key={r}
            onClick={() => onRatioChange(r)}
            className={`
              text-left px-3 py-2.5 rounded-lg text-sm transition-all duration-150
              ${
                ratio === r
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
              }
            `}
          >
            <span className="font-medium">{RATIO_LABELS[r]}</span>
          </button>
        ))}
      </div>

      {/* ファイル名 */}
      <div className="flex flex-col gap-2">
        <label className="text-xs text-gray-400 font-medium uppercase tracking-wider">
          ファイル名
        </label>
        <div className="flex items-center gap-1 rounded-lg bg-gray-800 ring-1 ring-gray-700
                        focus-within:ring-blue-500 transition-all">
          <input
            type="text"
            value={fileName}
            onChange={(e) => onFileNameChange(e.target.value)}
            className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm text-gray-200
                       placeholder-gray-600 outline-none"
            placeholder="slides"
            spellCheck={false}
          />
          <span className="flex-shrink-0 pr-3 text-xs text-gray-600">.pdf</span>
        </div>
      </div>

      {/* スライド枚数 */}
      <div className="flex items-center justify-between text-sm border-t border-gray-800 pt-4">
        <span className="text-gray-500">スライド枚数</span>
        <span className={`font-semibold ${slideCount > 0 ? "text-white" : "text-gray-600"}`}>
          {slideCount} 枚
        </span>
      </div>

      {/* エラー表示 */}
      {exportError && (
        <div className="rounded-lg bg-red-950/60 border border-red-800 p-3">
          <p className="text-xs text-red-400 leading-relaxed">{exportError}</p>
        </div>
      )}

      {/* 出力ボタン */}
      <div className="mt-auto">
        <button
          onClick={onExport}
          disabled={slideCount === 0 || isExporting}
          className={`
            w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200
            ${
              slideCount === 0 || isExporting
                ? "bg-gray-800 text-gray-600 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/40 hover:shadow-blue-900/60 active:scale-95"
            }
          `}
        >
          {isExporting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
              </svg>
              PDF生成中...
            </span>
          ) : (
            "PDFに出力"
          )}
        </button>

        {slideCount > 0 && !isExporting && (
          <p className="text-xs text-gray-600 text-center mt-2">
            {slideCount}枚のスライドを1つのPDFに結合
          </p>
        )}
      </div>
    </div>
  );
}
