import { useState, useEffect } from "react";
import { X } from "lucide-react";

// Simple global toast manager
let toastListeners = [];
let toastId = 0;

export function showToast({ emoji = "⭐", title, message, duration = 4000, type = "success" }) {
  const id = ++toastId;
  toastListeners.forEach(fn => fn({ id, emoji, title, message, duration, type }));
  return id;
}

const TYPE_STYLES = {
  success: "bg-white border-green-200 shadow-green-100",
  points:  "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 shadow-amber-100",
  tier:    "bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200 shadow-purple-100",
  info:    "bg-white border-blue-200 shadow-blue-100",
  error:   "bg-white border-red-200 shadow-red-100",
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const listener = (toast) => {
      setToasts(prev => [...prev, toast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toast.id));
      }, toast.duration);
    };
    toastListeners.push(listener);
    return () => { toastListeners = toastListeners.filter(l => l !== listener); };
  }, []);

  const dismiss = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-lg pointer-events-auto animate-in slide-in-from-top-4 duration-300 ${TYPE_STYLES[toast.type] || TYPE_STYLES.success}`}
        >
          <span className="text-2xl flex-shrink-0">{toast.emoji}</span>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 text-sm leading-tight">{toast.title}</p>
            {toast.message && <p className="text-xs text-gray-600 mt-0.5">{toast.message}</p>}
          </div>
          <button onClick={() => dismiss(toast.id)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
