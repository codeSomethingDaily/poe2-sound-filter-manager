"use client";

import type React from "react";
import { useState, useCallback } from "react";

interface DragDropWrapperProps {
  onFileDrop?: (files: FileList) => void;
  className?: string;
  children: React.ReactNode;
  highlightClassName?: string;
}

export default function DragDropWrapper({
  onFileDrop,
  className = "",
  children,
  highlightClassName = "border-blue-500 bg-blue-50 scale-105 shadow-lg",
}: DragDropWrapperProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set to false if we're leaving the drop zone entirely
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        onFileDrop?.(files);
      }
    },
    [onFileDrop]
  );

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        relative transition-all duration-200 ease-in-out
        ${isDragOver ? highlightClassName : ""}
        ${className}
      `}
    >
      {children}

      {/* Animated border effect */}
      {isDragOver && (
        <div className="absolute inset-0 border-2 border-blue-400 rounded-lg animate-pulse pointer-events-none" />
      )}
    </div>
  );
}
