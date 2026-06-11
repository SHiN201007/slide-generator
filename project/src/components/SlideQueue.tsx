"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { SlideFile } from "@/types";

interface SortableItemProps {
  slide: SlideFile;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

function SortableItem({ slide, index, isSelected, onSelect, onRemove }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: slide.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging ? 50 : undefined,
      }}
      className={`
        group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer
        transition-colors duration-100
        ${isSelected ? "bg-blue-600 text-white" : "hover:bg-gray-700/60 text-gray-300"}
      `}
      onClick={onSelect}
    >
      {/* Drag handle */}
      <button
        className={`
          flex-shrink-0 text-sm leading-none cursor-grab active:cursor-grabbing
          ${isSelected ? "text-blue-200" : "text-gray-600 group-hover:text-gray-400"}
        `}
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        aria-label="ドラッグして並び替え"
      >
        ⠿
      </button>

      {/* Index badge */}
      <span
        className={`
          flex-shrink-0 text-xs w-5 h-5 flex items-center justify-center rounded
          font-mono font-medium
          ${isSelected ? "bg-blue-500 text-white" : "bg-gray-700 text-gray-400"}
        `}
      >
        {index + 1}
      </span>

      {/* File name */}
      <span className="flex-1 min-w-0 text-xs truncate">
        {slide.name.replace(/\.html$/i, "")}
      </span>

      {/* Remove button */}
      <button
        className={`
          flex-shrink-0 text-xs w-5 h-5 flex items-center justify-center rounded
          opacity-0 group-hover:opacity-100 transition-opacity
          ${isSelected ? "text-blue-200 hover:text-white hover:bg-blue-500" : "text-gray-500 hover:text-red-400 hover:bg-gray-700"}
        `}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        aria-label="削除"
      >
        ✕
      </button>
    </div>
  );
}

interface SlideQueueProps {
  slides: SlideFile[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onReorder: (slides: SlideFile[]) => void;
  onClearAll: () => void;
}

export default function SlideQueue({
  slides,
  selectedId,
  onSelect,
  onRemove,
  onReorder,
  onClearAll,
}: SlideQueueProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = slides.findIndex((s) => s.id === active.id);
      const newIndex = slides.findIndex((s) => s.id === over.id);
      onReorder(arrayMove(slides, oldIndex, newIndex));
    }
  }

  if (slides.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-center">
        <p className="text-xs text-gray-600 leading-relaxed">
          HTMLファイルをドロップすると<br />ここに表示されます
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800">
        <span className="text-xs text-gray-500 font-medium">
          {slides.length} スライド
        </span>
        <button
          onClick={onClearAll}
          className="text-xs text-gray-600 hover:text-red-400 transition-colors"
        >
          すべて削除
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={slides.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            {slides.map((slide, index) => (
              <SortableItem
                key={slide.id}
                slide={slide}
                index={index}
                isSelected={slide.id === selectedId}
                onSelect={() => onSelect(slide.id)}
                onRemove={() => onRemove(slide.id)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
