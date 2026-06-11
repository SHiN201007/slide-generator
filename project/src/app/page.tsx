"use client";

import { useState, useCallback, useEffect } from "react";
import type { SlideFile, AspectRatio } from "@/types";
import DropZone from "@/components/DropZone";
import SlideQueue from "@/components/SlideQueue";
import SlidePreview from "@/components/SlidePreview";
import ExportPanel from "@/components/ExportPanel";

async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error(`ファイルの読み込みに失敗: ${file.name}`));
    reader.readAsText(file, "utf-8");
  });
}

export default function Home() {
  const [slides, setSlides] = useState<SlideFile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ratio, setRatio] = useState<AspectRatio>("16:9");
  const [fileName, setFileName] = useState("slides");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const selectedSlide = slides.find((s) => s.id === selectedId) ?? null;

  // ファイル追加（重複ファイル名は除外、名前順でソート）
  const handleFilesAdded = useCallback(
    (files: File[]) => {
      const existingNames = new Set(slides.map((s) => s.name));
      const newSlides: SlideFile[] = files
        .filter((f) => !existingNames.has(f.name))
        .sort((a, b) => a.name.localeCompare(b.name, "ja"))
        .map((file) => ({
          id: crypto.randomUUID(),
          name: file.name,
          file,
        }));

      if (newSlides.length === 0) return;

      setSlides((prev) => [...prev, ...newSlides]);
      // 未選択なら最初に追加したスライドを自動選択
      setSelectedId((cur) => cur ?? newSlides[0].id);
    },
    [slides]
  );

  // スライド削除
  const handleRemoveSlide = useCallback(
    (id: string) => {
      const idx = slides.findIndex((s) => s.id === id);
      const next = slides.filter((s) => s.id !== id);
      setSlides(next);
      setSelectedId((cur) => {
        if (cur !== id) return cur;
        return next[idx]?.id ?? next[idx - 1]?.id ?? null;
      });
    },
    [slides]
  );

  // 全削除
  const handleClearAll = useCallback(() => {
    setSlides([]);
    setSelectedId(null);
  }, []);

  // キーボード矢印キーでスライド切り替え
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // テキスト入力中は無視
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const isPrev = e.key === "ArrowLeft" || e.key === "ArrowUp";
      const isNext = e.key === "ArrowRight" || e.key === "ArrowDown";
      if (!isPrev && !isNext) return;
      e.preventDefault();

      setSelectedId((cur) => {
        if (slides.length === 0) return cur;
        const idx = slides.findIndex((s) => s.id === cur);
        if (isPrev) {
          const prev = idx <= 0 ? slides.length - 1 : idx - 1;
          return slides[prev].id;
        } else {
          const next = idx === -1 || idx >= slides.length - 1 ? 0 : idx + 1;
          return slides[next].id;
        }
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slides]);

  // PDF エクスポート
  const handleExport = async () => {
    if (slides.length === 0) return;

    setIsExporting(true);
    setExportError(null);

    try {
      const slidesWithContent = await Promise.all(
        slides.map(async (slide) => ({
          name: slide.name,
          content: await readFileAsText(slide.file),
        }))
      );

      const response = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides: slidesWithContent, ratio }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: "サーバーエラー" }));
        throw new Error(err.error ?? "エクスポートに失敗しました");
      }

      const blob = await response.blob();
      // ファイル名（空なら "slides" にフォールバック）
      const baseName = fileName.trim() || "slides";
      const suggestedName = baseName.endsWith(".pdf") ? baseName : `${baseName}.pdf`;

      // File System Access API が使えるブラウザ（Chrome/Edge）はネイティブ保存ダイアログを表示
      if ("showSaveFilePicker" in window) {
        const handle = await (window as Window & typeof globalThis & {
          showSaveFilePicker: (opts?: object) => Promise<FileSystemFileHandle>;
        }).showSaveFilePicker({
          suggestedName,
          types: [{ description: "PDF Document", accept: { "application/pdf": [".pdf"] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
      } else {
        // フォールバック: <a download> でダウンロード
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = suggestedName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      // AbortError はユーザーがダイアログをキャンセルした場合なので無視
      if (error instanceof Error && error.name === "AbortError") return;
      setExportError(
        error instanceof Error ? error.message : "不明なエラーが発生しました"
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* ヘッダー */}
      <header className="flex-shrink-0 flex items-center gap-3 px-6 py-3 border-b border-gray-800 bg-gray-900">
        <span className="text-base font-bold tracking-tight text-white">
          Slide Generator
        </span>
        <span className="text-xs text-gray-600 hidden sm:block">
          HTMLスライド → PDF 変換ツール
        </span>
      </header>

      {/* メインレイアウト */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* 左パネル: ドロップゾーン + スライドキュー */}
        <aside className="w-64 flex-shrink-0 flex flex-col border-r border-gray-800 bg-gray-900 overflow-hidden">
          <div className="p-3 border-b border-gray-800">
            <DropZone onFilesAdded={handleFilesAdded} />
          </div>
          <SlideQueue
            slides={slides}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onRemove={handleRemoveSlide}
            onReorder={setSlides}
            onClearAll={handleClearAll}
          />
        </aside>

        {/* 中央: スライドプレビュー */}
        <main className="flex-1 flex flex-col min-w-0 bg-gray-950 overflow-hidden">
          <SlidePreview slide={selectedSlide} ratio={ratio} />
        </main>

        {/* 右パネル: エクスポート設定 */}
        <aside className="w-60 flex-shrink-0 border-l border-gray-800 bg-gray-900 overflow-y-auto">
          <ExportPanel
            ratio={ratio}
            onRatioChange={setRatio}
            fileName={fileName}
            onFileNameChange={setFileName}
            slideCount={slides.length}
            isExporting={isExporting}
            exportError={exportError}
            onExport={handleExport}
          />
        </aside>
      </div>
    </div>
  );
}
