"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface DropZoneProps {
  onFilesAdded: (files: File[]) => void;
}

export default function DropZone({ onFilesAdded }: DropZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFilesAdded(acceptedFiles);
      }
    },
    [onFilesAdded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/html": [".html"] },
    multiple: true,
  });

  return (
    <div
      {...getRootProps()}
      className={`
        relative flex flex-col items-center justify-center gap-2 rounded-lg
        border-2 border-dashed p-5 cursor-pointer select-none transition-all duration-200
        ${
          isDragActive
            ? "border-blue-400 bg-blue-950/40 scale-[1.02]"
            : "border-gray-600 hover:border-gray-400 hover:bg-gray-800/40"
        }
      `}
    >
      <input {...getInputProps()} />
      <div className="text-3xl">{isDragActive ? "📂" : "📄"}</div>
      <p className="text-sm font-medium text-gray-300 text-center">
        {isDragActive ? "ここにドロップ" : "HTMLをドラッグ＆ドロップ"}
      </p>
      <p className="text-xs text-gray-500 text-center">
        またはクリックしてファイルを選択
      </p>
    </div>
  );
}
