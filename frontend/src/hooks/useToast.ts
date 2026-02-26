import { useState, useCallback } from "react";

interface ToastOptions {
  title: string;
  description?: string;
  type?: "success" | "error" | "warning" | "info";
  duration?: number;
}

interface Toast extends ToastOptions {
  id: string;
}

// Simple toast implementation - can be replaced with a proper toast library
export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((options: ToastOptions) => {
    const id = Math.random().toString(36).substring(7);
    const newToast: Toast = {
      id,
      duration: 3000,
      type: "info",
      ...options,
    };

    // For now, log to console - replace with actual toast UI component
    const emoji = {
      success: "✅",
      error: "❌",
      warning: "⚠️",
      info: "ℹ️",
    }[newToast.type || "info"];

    console.log(`${emoji} ${newToast.title}${newToast.description ? `: ${newToast.description}` : ""}`);

    // Show browser alert as fallback (can be replaced with proper toast UI)
    if (typeof window !== "undefined") {
      // Using a non-blocking approach - you can integrate with a toast library
      setToasts((prev) => [...prev, newToast]);

      // Auto-remove after duration
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, newToast.duration);
    }

    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toast, toasts, dismiss };
};

export type { ToastOptions, Toast };
