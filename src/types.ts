/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ReceiptItem {
  name: string;
  price: number;
  quantity?: number;
}

export interface CustomCategory {
  id: string;
  name: string;
  color: string; // Name of Tailwind class or style key (e.g., "emerald", "blue")
  icon: string; // Lucide icon identifier (e.g., "Utensils", "Car")
  userId: string;
  createdAt: string;
}

export interface Expense {
  id: string; // Unique UUID or string timestamp
  vendor: string; // Store / Shop name
  date: string; // YYYY-MM-DD
  amount: number; // Numeric amount
  currency: string; // e.g., "USD", "EUR"
  category: string; // Category name (can be custom or standard)
  categoryId?: string; // Reference to CustomCategory.id if personalized
  items?: ReceiptItem[]; // Detailed items if scanned
  notes?: string; // OCR comments or user notes
  isScanned: boolean; // Flag if created via AI scan or manually
  imageUrl?: string; // High-res link of voucher uploaded to Firebase Storage
  userId?: string; // Firestore Owner uid
  createdAt: string; // Timestamp ISO 8601
  updatedAt?: string; // Timestamp ISO 8601
}

export type ExpenseCategory =
  | "Alimentos"
  | "Transporte"
  | "Facturas"
  | "Entretenimiento"
  | "Ropa"
  | "Salud"
  | "Hogar"
  | "Educación"
  | "Regalos"
  | "Viajes"
  | "Otros";

export const CATEGORY_COLORS: Record<string, { bg: string; text: string; hex: string }> = {
  Alimentos: { bg: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100", text: "text-emerald-700", hex: "#10b981" },
  Transporte: { bg: "bg-blue-50 text-blue-700 hover:bg-blue-100", text: "text-blue-700", hex: "#3b82f6" },
  Facturas: { bg: "bg-amber-50 text-amber-700 hover:bg-amber-100", text: "text-amber-700", hex: "#f59e0b" },
  Entretenimiento: { bg: "bg-pink-50 text-pink-700 hover:bg-pink-100", text: "text-pink-700", hex: "#ec4899" },
  Ropa: { bg: "bg-purple-50 text-purple-700 hover:bg-purple-100", text: "text-purple-700", hex: "#a855f7" },
  Salud: { bg: "bg-rose-50 text-rose-700 hover:bg-rose-100", text: "text-rose-700", hex: "#f43f5e" },
  Hogar: { bg: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100", text: "text-indigo-700", hex: "#6366f1" },
  Educación: { bg: "bg-sky-50 text-sky-700 hover:bg-sky-105", text: "text-sky-700", hex: "#0ea5e9" },
  Regalos: { bg: "bg-teal-50 text-teal-700 hover:bg-teal-100", text: "text-teal-700", hex: "#14b8a6" },
  Viajes: { bg: "bg-orange-50 text-orange-700 hover:bg-orange-100", text: "text-orange-700", hex: "#f97316" },
  Otros: { bg: "bg-slate-50 text-slate-600 hover:bg-slate-100", text: "text-slate-600", hex: "#64748b" },
};

export const CATEGORY_ICONS: Record<string, string> = {
  Alimentos: "Utensils",
  Transporte: "Car",
  Facturas: "Receipt",
  Entretenimiento: "Tv",
  Ropa: "Shirt",
  Salud: "Activity",
  Hogar: "Home",
  Educación: "GraduationCap",
  Regalos: "Gift",
  Viajes: "Plane",
  Otros: "HelpCircle",
};

