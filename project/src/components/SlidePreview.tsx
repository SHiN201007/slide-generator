"use client";

import { useEffect, useRef, useState } from "react";
import type { SlideFile, AspectRatio } from "@/types";
import { RATIO_ASPECT } from "@/types";

const SLIDE_W = 1920;
const SLIDE_H = 1080;

interface SlidePreviewProps {
  slide: SlideFile | null;
  ratio: AspectRatio;
}

export default function SlidePreview({ slide, ratio }: SlidePreviewProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [scale, setScale] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const wrapperRef = useRef<HTMLDivElement>(null);

  // スライド変更 → blob URL を更新
  useEffect(() => {
    if (!slide) {
      setBlobUrl(null);
      setScale(0);
      return;
    }
    const url = URL.createObjectURL(slide.file);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [slide]);

  // コンテナサイズ or ratio 変更 → スケール・オフセットを再計算
  useEffect(() => {
    if (!blobUrl) return;
    const el = wrapperRef.current;
    if (!el) return;

    const measure = () => {
      const W = el.clientWidth;
      if (W <= 0) return;

      const aspect = RATIO_ASPECT[ratio];
      const H = W / aspect;

      // 1920×1080 のスライドをコンテナに収めるスケール（letterbox）
      const s = Math.min(W / SLIDE_W, H / SLIDE_H);

      // センタリングオフセット
      const ox = (W - s * SLIDE_W) / 2;
      const oy = (H - s * SLIDE_H) / 2;

      setScale(s);
      setOffset({ x: ox, y: oy });
    };

    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [blobUrl, ratio]);

  if (!slide || !blobUrl) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-600 select-none">
        <div className="text-6xl opacity-40">🖼️</div>
        <p className="text-sm">左のリストからスライドを選択</p>
      </div>
    );
  }

  const aspect = RATIO_ASPECT[ratio];
  const paddingTop = `${(1 / aspect) * 100}%`;

  return (
    <div className="flex-1 flex flex-col p-6 gap-3 min-h-0 overflow-hidden">
      {/* ファイル名 */}
      <p className="flex-shrink-0 text-xs text-gray-500 truncate font-mono">
        {slide.name}
      </p>

      {/*
       * コンテナは選択中のページサイズ比率で描画
       * スライド（1920×1080）は letterbox でフィット＆センタリング
       */}
      <div
        ref={wrapperRef}
        className="relative w-full flex-shrink-0 rounded-xl overflow-hidden
                   shadow-2xl ring-1 ring-gray-700 bg-gray-900"
        style={{ paddingTop }}
      >
        {scale === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-xs">
            読み込み中...
          </div>
        )}

        {scale > 0 && (
          <iframe
            key={blobUrl}
            src={blobUrl}
            title={slide.name}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: `${SLIDE_W}px`,
              height: `${SLIDE_H}px`,
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: "top left",
              border: "none",
              display: "block",
              pointerEvents: "none",
            }}
          />
        )}
      </div>

      {/* キャプション */}
      <div className="flex-shrink-0 flex items-center justify-center gap-4 text-xs text-gray-600">
        <span>
          {SLIDE_W} × {SLIDE_H}px
          {scale > 0 && ` — ${(scale * 100).toFixed(1)}%`}
        </span>
        <span className="flex items-center gap-1">
          {["←", "→", "↑", "↓"].map((k) => (
            <kbd key={k} className="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 font-mono text-[10px]">
              {k}
            </kbd>
          ))}
          <span className="text-gray-700">で切り替え</span>
        </span>
      </div>
    </div>
  );
}
