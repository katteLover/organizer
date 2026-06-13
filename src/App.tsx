import React, { useState, useEffect, useRef } from "react";
import {
  TrendingUp,
  Receipt,
  Plus,
  Trash2,
  Calendar,
  DollarSign,
  Tag,
  Eye,
  Camera,
  Upload,
  Sparkles,
  Search,
  BookOpen,
  PieChart as PieIcon,
  HelpCircle,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Lock,
  Edit2,
  FolderHeart,
  Palette,
  Check,
  X,
  User,
  LogIn,
  LogOut,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Expense, CustomCategory, ExpenseCategory, CATEGORY_COLORS, CATEGORY_ICONS } from "./types";

// Firebase Imports
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  addDoc, 
  setDoc,
  updateDoc,
  deleteDoc, 
  query, 
  where, 
  orderBy,
  onSnapshot,
  getDocFromServer
} from "firebase/firestore";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import { 
  getStorage, 
  ref as storageRef, 
  uploadBytes, 
  getDownloadURL 
} from "firebase/storage";
import firebaseConfig from "./firebase-applet-config.json";

// Safe conditional Firebase initialization
const isFirebaseConfigured = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "");

const app = isFirebaseConfigured 
  ? (getApps().length === 0 ? initializeApp(firebaseConfig) : getApp())
  : null;

export const db = app ? getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined) : null;
export const auth = app ? getAuth(app) : null;
export const storage = app ? getStorage(app) : null;

// Firebase Structured Error Handler (Critical Constraint implementation)
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Detailed Context: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection check verification
if (db) {
  const testConnection = async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  };
  testConnection();
}

// Dynamic Lucide mock helper
const CategoryIconHelper = ({ name, className = "h-4 w-4" }: { name: string; className?: string }) => {
  const icons: Record<string, any> = {
    Utensils: <Receipt className={className} />, // fallback mapped
    Car: <TrendingUp className={className} />,
    Receipt: <Receipt className={className} />,
    Tv: <Receipt className={className} />,
    Shirt: <Receipt className={className} />,
    Activity: <TrendingUp className={className} />,
    Home: <Receipt className={className} />,
    GraduationCap: <Receipt className={className} />,
    Gift: <Receipt className={className} />,
    Plane: <TrendingUp className={className} />,
    HelpCircle: <HelpCircle className={className} />,
  };
  return icons[name] || <HelpCircle className={className} />;
};

// Initial realistic mock data to make of the app look spectacular immediately
const DEFAULT_EXPENSES: Expense[] = [
  {
    id: "exp-1",
    vendor: "Supermercado Metro",
    amount: 85.50,
    currency: "EUR",
    date: "2026-06-10",
    category: "Alimentos",
    isScanned: true,
    notes: "Compra semanal de víveres, carnes y verduras.",
    items: [
      { name: "Filete de pollo 1kg", price: 12.50, quantity: 1 },
      { name: "Arroz integral 5kg", price: 8.90, quantity: 1 },
      { name: "Frutas y verduras variadas", price: 34.10, quantity: 1 },
      { name: "Lácteos y quesos", price: 30.00, quantity: 1 }
    ],
    createdAt: new Date("2026-06-10T14:30:00.000Z").toISOString()
  },
  {
    id: "exp-2",
    vendor: "Gasolinera Repsol",
    amount: 45.00,
    currency: "EUR",
    date: "2026-06-08",
    category: "Transporte",
    isScanned: true,
    notes: "Abastecimiento completo del tanque de combustible.",
    createdAt: new Date("2026-06-08T09:12:00.000Z").toISOString()
  },
  {
    id: "exp-3",
    vendor: "Suscripción Netflix",
    amount: 14.99,
    currency: "EUR",
    date: "2026-06-01",
    category: "Entretenimiento",
    isScanned: false,
    notes: "Plan Premium Mensual - Renovación Automática.",
    createdAt: new Date("2026-06-01T00:00:00.000Z").toISOString()
  },
  {
    id: "exp-4",
    vendor: "Farmacia San Pablo",
    amount: 32.80,
    currency: "EUR",
    date: "2026-05-28",
    category: "Salud",
    isScanned: true,
    notes: "Medicamentos para la alergia estacional y vitaminas.",
    createdAt: new Date("2026-05-28T18:45:00.000Z").toISOString()
  },
  {
    id: "exp-5",
    vendor: "Endesa Electricidad",
    amount: 124.30,
    currency: "EUR",
    date: "2026-05-15",
    category: "Facturas",
    isScanned: false,
    notes: "Factura bimensual de consumo eléctrico (Marzo/Abril).",
    createdAt: new Date("2026-05-15T11:20:00.000Z").toISOString()
  },
  {
    id: "exp-6",
    vendor: "IKEA Hogar",
    amount: 189.00,
    currency: "EUR",
    date: "2026-05-20",
    category: "Hogar",
    isScanned: false,
    notes: "Nueva silla de escritorio ergonómica para teletrabajo.",
    createdAt: new Date("2026-05-20T16:15:00.000Z").toISOString()
  }
];

// Master lists of custom dynamic categories parameters
const DEFAULT_CATEGORIES: CustomCategory[] = [
  { id: "cat-1", name: "Alimentos", color: "emerald", icon: "Utensils", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-2", name: "Transporte", color: "blue", icon: "Car", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-3", name: "Facturas", color: "amber", icon: "Receipt", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-4", name: "Entretenimiento", color: "pink", icon: "Tv", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-5", name: "Ropa", color: "purple", icon: "Shirt", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-6", name: "Salud", color: "rose", icon: "Activity", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-7", name: "Hogar", color: "indigo", icon: "Home", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-8", name: "Educación", color: "sky", icon: "GraduationCap", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-9", name: "Regalos", color: "teal", icon: "Gift", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-10", name: "Viajes", color: "orange", icon: "Plane", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
  { id: "cat-11", name: "Otros", color: "slate", icon: "HelpCircle", userId: "default", createdAt: "2026-06-01T00:00:00.000Z" },
];

const AVAILABLE_COLORS = [
  { name: "emerald", label: "Esmeralda", bg: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100", border: "border-emerald-250", text: "text-emerald-700", hex: "#10b981" },
  { name: "blue", label: "Azul Marino", bg: "bg-blue-50 text-blue-700 hover:bg-blue-100", border: "border-blue-255", text: "text-blue-700", hex: "#3b82f6" },
  { name: "amber", label: "Ámbar", bg: "bg-amber-50 text-amber-700 hover:bg-amber-100", border: "border-amber-250", text: "text-amber-700", hex: "#f59e0b" },
  { name: "pink", label: "Rosa Intenso", bg: "bg-pink-50 text-pink-700 hover:bg-pink-100", border: "border-pink-250", text: "text-pink-700", hex: "#ec4899" },
  { name: "purple", label: "Púrpura", bg: "bg-purple-50 text-purple-700 hover:bg-purple-100", border: "border-purple-250", text: "text-purple-700", hex: "#a855f7" },
  { name: "rose", label: "Carmesí", bg: "bg-rose-50 text-rose-700 hover:bg-rose-100", border: "border-rose-250", text: "text-rose-700", hex: "#f43f5e" },
  { name: "indigo", label: "Índigo", bg: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100", border: "border-indigo-250", text: "text-indigo-700", hex: "#6366f1" },
  { name: "sky", label: "Cielo", bg: "bg-sky-50 text-sky-700 hover:bg-sky-100", border: "border-sky-250", text: "text-sky-700", hex: "#0ea5e9" },
  { name: "teal", label: "Menta", bg: "bg-teal-50 text-teal-700 hover:bg-teal-100", border: "border-teal-250", text: "text-teal-700", hex: "#14b8a6" },
  { name: "orange", label: "Naranja", bg: "bg-orange-50 text-orange-700 hover:bg-orange-100", border: "border-orange-255", text: "text-orange-700", hex: "#f97316" },
  { name: "slate", label: "Pizarra", bg: "bg-slate-50 text-slate-600 hover:bg-slate-100", border: "border-slate-200", text: "text-slate-600", hex: "#64748b" },
];

const AVAILABLE_ICONS = [
  { name: "Utensils", label: "Comida / Restaurantes" },
  { name: "Car", label: "Vehículo / Transporte" },
  { name: "Receipt", label: "Suscripciones / Facturas" },
  { name: "Tv", label: "Entretenimiento / Ocio" },
  { name: "Shirt", label: "Ropa / Estilo" },
  { name: "Activity", label: "Salud / Bienestar" },
  { name: "Home", label: "Hogar / Mantenimiento" },
  { name: "GraduationCap", label: "Formación / Educación" },
  { name: "Gift", label: "Regalos / Detalles" },
  { name: "Plane", label: "Aventuras / Viajes" },
  { name: "HelpCircle", label: "Varios / Otros" },
];

// Helper to lookup visual styles dynamically supporting custom user categories
const getCategoryStyles = (catName: string, customList: CustomCategory[]) => {
  const found = customList.find(c => c.name.toLowerCase() === catName.toLowerCase());
  if (found) {
    const matched = AVAILABLE_COLORS.find(col => col.name === found.color);
    if (matched) return matched;
  }
  return CATEGORY_COLORS[catName] || { bg: "bg-slate-50 text-slate-600 hover:bg-slate-100", text: "text-slate-600", hex: "#64748b" };
};

const getCategoryIconName = (catName: string, customList: CustomCategory[]) => {
  const found = customList.find(c => c.name.toLowerCase() === catName.toLowerCase());
  return found ? found.icon : (CATEGORY_ICONS[catName] || "HelpCircle");
};

function ObsoleteApp() {
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const local = localStorage.getItem("gastos_mensuales");
    return local ? JSON.parse(local) : DEFAULT_EXPENSES;
  });

  // Current tab state
  const [activeTab, setActiveTab] = useState<"dashboard" | "scanner" | "history" | "tutorial">("dashboard");

  // Filters for history tab
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Todas");
  const [currencyFilter, setCurrencyFilter] = useState<string>("Todas");

  // Form states for manual creation
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [newVendor, setNewVendor] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newCurrency, setNewCurrency] = useState("EUR");
  const [newDate, setNewDate] = useState(() => {
    // Current date format YYYY-MM-DD
    return new Date().toISOString().substring(0, 10);
  });
  const [newCategory, setNewCategory] = useState<ExpenseCategory>("Alimentos");
  const [newNotes, setNewNotes] = useState("");

  // Detailed modal representation
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Scanner upload states
  const [uploadProgress, setUploadProgress] = useState<"idle" | "reading" | "analyzing" | "completed" | "error">("idle");
  const [scanResult, setScanResult] = useState<any>(null);
  const [uploadedImageBase64, setUploadedImageBase64] = useState<string | null>(null);
  const [scanErrorMessage, setScanErrorMessage] = useState("");
  const [isDemoScan, setIsDemoScan] = useState(false);

  // Camera capture states (simulated inside container if no device)
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Persistence side-effect
  useEffect(() => {
    localStorage.setItem("gastos_mensuales", JSON.stringify(expenses));
  }, [expenses]);

  // Handle standard manual category addition
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendor || !newAmount) return;

    const expense: Expense = {
      id: "exp-" + Date.now(),
      vendor: newVendor,
      amount: parseFloat(newAmount),
      currency: newCurrency,
      date: newDate,
      category: newCategory,
      isScanned: false,
      notes: newNotes,
      createdAt: new Date().toISOString()
    };

    setExpenses((prev) => [expense, ...prev]);
    setIsAddingExpense(false);
    // Reset inputs
    setNewVendor("");
    setNewAmount("");
    setNewNotes("");
  };

  const handleDeleteExpense = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm("¿Estás seguro de que deseas eliminar este gasto?")) {
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
      if (selectedExpense && selectedExpense.id === id) {
        setSelectedExpense(null);
      }
    }
  };

  // Drag and Drop Scanner handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFileForScan(file);
    }
  };

  const processFileForScan = (file: File) => {
    setUploadProgress("reading");
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setUploadedImageBase64(base64);
      setUploadProgress("analyzing");
      await uploadToScannerApi(base64, file.type);
    };
    reader.onerror = () => {
      setUploadProgress("error");
      setScanErrorMessage("No se pudo leer el archivo de la imagen.");
    };
    reader.readAsDataURL(file);
  };

  // Upload Base64 to Express backend
  const uploadToScannerApi = async (base64Data: string, mimeType: string) => {
    try {
      const response = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ base64Image: base64Data, mimeType }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || resData.error || "Ocurrió un error en el escaneo.");
      }

      if (resData.success && resData.data) {
        setScanResult(resData.data);
        setUploadProgress("completed");
      } else {
        throw new Error("Respuesta inválida del servidor");
      }
    } catch (err: any) {
      console.error(err);
      setUploadProgress("error");
      setScanErrorMessage(
        err.message || "Falla al conectar con el motor de IA. Por favor, asegúrate de configurar tu GEMINI_API_KEY."
      );
    }
  };

  // Interactive Demo scanner (with simulated receipt image for quick testing)
  const triggerDemoScan = () => {
    setIsDemoScan(true);
    setUploadProgress("reading");
    setUploadedImageBase64("https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=400"); // descriptive unsplash placeholder

    setTimeout(() => {
      setUploadProgress("analyzing");
      setTimeout(() => {
        // Mock successful receipt extracted response from Gemini
        const mockGeminiRes = {
          vendor: "Cafetería Starbucks",
          date: "2026-06-11",
          amount: 8.75,
          currency: "EUR",
          category: "Alimentos" as ExpenseCategory,
          items: [
            { name: "Café Latte Grande", price: 4.85, quantity: 1 },
            { name: "Muffin de Arándanos", price: 3.90, quantity: 1 }
          ],
          notes: "Desayuno ejecutivo cerca de la oficina."
        };
        setScanResult(mockGeminiRes);
        setUploadProgress("completed");
      }, 1500);
    }, 1000);
  };
}

export default function App() {
  // Firebase Auth states
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Core structured states with intelligent fallbacks
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const local = localStorage.getItem("gastos_mensuales");
    return local ? JSON.parse(local) : DEFAULT_EXPENSES;
  });

  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(() => {
    const local = localStorage.getItem("categorias_personalizadas");
    return local ? JSON.parse(local) : DEFAULT_CATEGORIES;
  });

  // Current tab state (now includes dynamic 'categories' management panel)
  const [activeTab, setActiveTab] = useState<"dashboard" | "scanner" | "history" | "categories" | "tutorial">("dashboard");

  // Filters for history tab
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Todas");
  const [currencyFilter, setCurrencyFilter] = useState<string>("Todas");

  // Form states for manual creation (Euros by default is forced here)
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [newVendor, setNewVendor] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newCurrency, setNewCurrency] = useState("EUR"); // Default selected forced to EUR
  const [newDate, setNewDate] = useState(() => {
    return new Date().toISOString().substring(0, 10);
  });
  const [newCategory, setNewCategory] = useState<string>("Alimentos");
  const [newNotes, setNewNotes] = useState("");

  // Category CRUD administration auxiliary states
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [catFormName, setCatFormName] = useState("");
  const [catFormColor, setCatFormColor] = useState("emerald");
  const [catFormIcon, setCatFormIcon] = useState("Utensils");
  
  // Editing category states
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatColor, setEditCatColor] = useState("emerald");
  const [editCatIcon, setEditCatIcon] = useState("Utensils");

  // Detailed modal representation
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Scanner upload states
  const [uploadProgress, setUploadProgress] = useState<"idle" | "reading" | "uploading_storage" | "analyzing" | "completed" | "error">("idle");
  const [scanResult, setScanResult] = useState<any>(null);
  const [uploadedImageBase64, setUploadedImageBase64] = useState<string | null>(null);
  const [uploadedImageFile, setUploadedImageFile] = useState<File | null>(null);
  const [scanErrorMessage, setScanErrorMessage] = useState("");
  const [isDemoScan, setIsDemoScan] = useState(false);

  // Authentication observer setting up of Firebase Auth
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  // Sync Expenses in real-time if logged in, otherwise write to LocalStorage
  useEffect(() => {
    if (!db || !user) {
      // Offline fallback: save manual adjustments to LocalStorage
      localStorage.setItem("gastos_mensuales", JSON.stringify(expenses));
      return;
    }

    const expensesCollection = collection(db, "expenses");
    const q = query(expensesCollection, where("userId", "==", user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbExpenses: Expense[] = [];
      snapshot.forEach((docSnap) => {
        dbExpenses.push({ id: docSnap.id, ...docSnap.data() } as Expense);
      });
      // Sort in-memory to prevent complex MongoDB/Firestore index configuration requirements
      const sorted = dbExpenses.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setExpenses(sorted);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "expenses");
    });

    return unsubscribe;
  }, [user]);

  // Sync Categories in real-time if logged in, otherwise write to LocalStorage
  useEffect(() => {
    if (!db || !user) {
      localStorage.setItem("categorias_personalizadas", JSON.stringify(customCategories));
      return;
    }

    const categoriesCollection = collection(db, "categories");
    const q = query(categoriesCollection, where("userId", "==", user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbCategories: CustomCategory[] = [];
      snapshot.forEach((docSnap) => {
        dbCategories.push({ id: docSnap.id, ...docSnap.data() } as CustomCategory);
      });
      
      if (dbCategories.length === 0) {
        // Bootstrapping: create default templates on Firestore for first-time login
        DEFAULT_CATEGORIES.forEach(async (cat) => {
          try {
            const docId = `cat-${cat.name.toLowerCase()}`;
            await setDoc(doc(db!, "categories", docId), {
              id: docId,
              name: cat.name,
              color: cat.color,
              icon: cat.icon,
              userId: user.uid,
              createdAt: new Date().toISOString()
            });
          } catch (e) {
            console.error("Error bootstrapping template category:", e);
          }
        });
      } else {
        setCustomCategories(dbCategories);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "categories");
    });

    return unsubscribe;
  }, [user]);

  // Handle standard manual category / expense addition
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendor || !newAmount) return;

    const amountNum = parseFloat(newAmount);
    const dateFormatted = newDate || new Date().toISOString().substring(0, 10);
    const notesStr = newNotes || "";

    const expenseData: Omit<Expense, "id"> = {
      vendor: newVendor,
      amount: amountNum,
      currency: "EUR", // Forced Default to Euros as per request
      date: dateFormatted,
      category: newCategory,
      isScanned: false,
      notes: notesStr,
      userId: user?.uid || undefined,
      createdAt: new Date().toISOString()
    };

    if (db && user) {
      try {
        const docRef = doc(collection(db, "expenses"));
        await setDoc(docRef, {
          id: docRef.id,
          ...expenseData,
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "expenses");
      }
    } else {
      // Local fallback
      const expense: Expense = {
        id: "exp-" + Date.now(),
        ...expenseData,
      };
      setExpenses((prev) => [expense, ...prev]);
    }

    setIsAddingExpense(false);
    // Reset inputs
    setNewVendor("");
    setNewAmount("");
    setNewNotes("");
  };

  const handleDeleteExpense = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm("¿Estás seguro de que deseas eliminar este gasto?")) {
      if (db && user) {
        try {
          await deleteDoc(doc(db, "expenses", id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `expenses/${id}`);
        }
      } else {
        setExpenses((prev) => prev.filter((exp) => exp.id !== id));
      }
      
      if (selectedExpense && selectedExpense.id === id) {
        setSelectedExpense(null);
      }
    }
  };

  /* Custom Categories Management operations */
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catFormName.trim()) return;

    const cleanName = catFormName.trim();
    // Prevent duplicated names
    if (customCategories.some(c => c.name.toLowerCase() === cleanName.toLowerCase())) {
      alert("Ya existe una categoría con este nombre.");
      return;
    }

    const catData = {
      name: cleanName,
      color: catFormColor,
      icon: catFormIcon,
      createdAt: new Date().toISOString()
    };

    if (db && user) {
      try {
        const customId = "cat-" + Date.now();
        await setDoc(doc(db, "categories", customId), {
          id: customId,
          ...catData,
          userId: user.uid
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "categories");
      }
    } else {
      const newCat: CustomCategory = {
        id: "cat-" + Date.now(),
        ...catData,
        userId: "local"
      };
      setCustomCategories(prev => [...prev, newCat]);
    }

    setCatFormName("");
    setIsAddingCategory(false);
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategoryId || !editCatName.trim()) return;

    const cleanName = editCatName.trim();

    if (db && user) {
      try {
        await updateDoc(doc(db, "categories", editingCategoryId), {
          name: cleanName,
          color: editCatColor,
          icon: editCatIcon
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `categories/${editingCategoryId}`);
      }
    } else {
      setCustomCategories(prev => prev.map(c => 
        c.id === editingCategoryId 
          ? { ...c, name: cleanName, color: editCatColor, icon: editCatIcon }
          : c
      ));
    }

    setEditingCategoryId(null);
  };

  const handleDeleteCategory = async (catId: string, catName: string) => {
    if (confirm(`¿Estás seguro de que deseas eliminar la categoría "${catName}"? Los gastos asociados a ella serán reasignados de forma segura a "Otros".`)) {
      if (db && user) {
        try {
          await deleteDoc(doc(db, "categories", catId));
          // Migrate existing matched expenses to "Otros"
          expenses.forEach(async (exp) => {
            if (exp.category === catName) {
              await updateDoc(doc(db!, "expenses", exp.id), {
                category: "Otros"
              });
            }
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `categories/${catId}`);
        }
      } else {
        setCustomCategories(prev => prev.filter(c => c.id !== catId));
        setExpenses(prev => prev.map(exp => 
          exp.category === catName ? { ...exp, category: "Otros" } : exp
        ));
      }
    }
  };

  // Drag and Drop Scanner handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedImageFile(file);
      processFileForScan(file);
    }
  };

  const processFileForScan = (file: File) => {
    setUploadProgress("reading");
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setUploadedImageBase64(base64);
      setUploadProgress("analyzing");
      await uploadToScannerApi(base64, file.type);
    };
    reader.onerror = () => {
      setUploadProgress("error");
      setScanErrorMessage("No se pudo leer el archivo de la imagen.");
    };
    reader.readAsDataURL(file);
  };

  // Upload Base64 to Express backend
  const uploadToScannerApi = async (base64Data: string, mimeType: string) => {
    try {
      const response = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ base64Image: base64Data, mimeType }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || resData.error || "Ocurrió un error en el escaneo.");
      }

      if (resData.success && resData.data) {
        // Enforce Euros by default on the AI extracted output object as well
        const normalized = {
          ...resData.data,
          currency: "EUR" // Ensure and override the extraction currency with user's preferred EUR
        };
        setScanResult(normalized);
        setUploadProgress("completed");
      } else {
        throw new Error("Respuesta inválida del servidor");
      }
    } catch (err: any) {
      console.error(err);
      setUploadProgress("error");
      setScanErrorMessage(
        err.message || "Falla al conectar con el motor de IA. Por favor, asegúrate de configurar tu GEMINI_API_KEY."
      );
    }
  };

  // Interactive Demo scanner (with simulated receipt image for quick testing)
  const triggerDemoScan = () => {
    setIsDemoScan(true);
    setUploadProgress("reading");
    setUploadedImageBase64("https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=400"); // descriptive placeholder

    setTimeout(() => {
      setUploadProgress("analyzing");
      setTimeout(() => {
        // Mock successful receipt extracted response from Gemini
        const mockGeminiRes = {
          vendor: "Cafetería Starbucks",
          date: "2026-06-11",
          amount: 8.75,
          currency: "EUR",
          category: "Alimentos",
          items: [
            { name: "Café Latte Grande", price: 4.85, quantity: 1 },
            { name: "Muffin de Arándanos", price: 3.90, quantity: 1 }
          ],
          notes: "Desayuno ejecutivo cerca de la oficina."
        };
        setScanResult(mockGeminiRes);
        setUploadProgress("completed");
      }, 1500);
    }, 1000);
  };

  // Approve scan and add to active expenses list (Handles Firebase Storage upload if authenticating)
  const approveScanResult = async () => {
    if (!scanResult) return;

    let finalImageUrl = uploadedImageBase64 || undefined;

    // 1. If real Firebase Auth is configured and we scanned a REAL file, upload it as requested to Storage
    if (storage && user && uploadedImageFile && !isDemoScan) {
      try {
        setUploadProgress("uploading_storage");
        const fileRef = storageRef(storage, `vouchers/${user.uid}/${Date.now()}_${uploadedImageFile.name}`);
        const snapshot = await uploadBytes(fileRef, uploadedImageFile);
        finalImageUrl = await getDownloadURL(snapshot.ref);
      } catch (storageError) {
        console.error("Firebase Storage Upload failed, saving base64 locally status:", storageError);
      }
    }

    const expenseData: Omit<Expense, "id"> = {
      vendor: scanResult.vendor,
      amount: scanResult.amount,
      currency: "EUR", // Forced Default to Euros as per request
      date: scanResult.date || new Date().toISOString().substring(0, 10),
      category: scanResult.category || "Alimentos",
      isScanned: true,
      items: scanResult.items || [],
      notes: scanResult.notes || "Escaneado por Inteligencia Artificial de forma impecable",
      imageUrl: finalImageUrl,
      userId: user?.uid || undefined,
      createdAt: new Date().toISOString()
    };

    if (db && user) {
      try {
        const docRef = doc(collection(db, "expenses"));
        await setDoc(docRef, {
          id: docRef.id,
          ...expenseData
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "expenses");
      }
    } else {
      // Local fallbacks
      const newExpense: Expense = {
        id: "exp-" + Date.now(),
        ...expenseData,
      };
      setExpenses((prev) => [newExpense, ...prev]);
    }

    setActiveTab("dashboard");
    // Reset scanner
    setScanResult(null);
    setUploadedImageBase64(null);
    setUploadedImageFile(null);
    setUploadProgress("idle");
    setIsDemoScan(false);
  };

  // Google Sign In action helper
  const handleGoogleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Authentication popup error:", err);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Signout error:", err);
    }
  };

  // Helper date conversions for analysis (Group by Month)
  const getCurrentMonthExpenses = () => {
    return expenses.filter((exp) => {
      return exp.date.startsWith("2026-06");
    });
  };

  const getPreviousMonthExpenses = () => {
    return expenses.filter((exp) => {
      return exp.date.startsWith("2026-05"); // May 2026
    });
  };

  const currentMonthExpenses = getCurrentMonthExpenses();
  const previousMonthExpenses = getPreviousMonthExpenses();

  const currentTotal = currentMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const previousTotal = previousMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  // Compute MoM Change
  const momChangePercent =
    previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0;

  // Group by Category dynamically supporting custom user categories
  const categoryTotals = currentMonthExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  // Compute total vouchers scanned
  const aiScannedCount = expenses.filter((e) => e.isScanned).length;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-sans flex flex-col antialiased">
      {/* Visual Header */}
      <header className="bg-white border-b border-neutral-200/80 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2.5 rounded-xl shadow-lg shadow-indigo-100/60">
              <Receipt className="h-5 w-5" id="header_icon" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
                Gastos Inteligentes <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-semibold">Bento IA</span>
              </h1>
              <p className="text-xs text-neutral-500">Control visual, intuitivo y estructurado de tus egresos en Euros (€)</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 justify-center">
            {/* Real Firebase Auth Interface Widget */}
            {!isFirebaseConfigured ? (
              <span className="bg-amber-50 text-amber-700 text-[10px] sm:text-xs px-2.5 py-1 rounded-xl font-medium border border-amber-200 flex items-center gap-1">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Firebase Offline (Modo Local)
              </span>
            ) : authLoading ? (
              <span className="text-xs text-neutral-400">Cargando sesión...</span>
            ) : user ? (
              <div className="flex items-center gap-2 bg-neutral-150 py-1 px-2.5 rounded-full border border-neutral-200">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || "Usuario"} className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                    {user.displayName?.charAt(0) || <User className="h-3 w-3" />}
                  </div>
                )}
                <span className="text-xs font-semibold text-neutral-700 max-w-[100px] truncate">{user.displayName || user.email}</span>
                <button
                  onClick={handleSignOut}
                  title="Cerrar sesión"
                  className="p-1 hover:bg-neutral-200 text-neutral-400 hover:text-red-500 rounded-full transition-colors cursor-pointer"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-bold rounded-xl shadow-sm transition-all focus:ring-2 focus:ring-indigo-300 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sincronizar Cloud
              </button>
            )}

            {/* Navigation Bar */}
            <nav className="flex items-center bg-neutral-100 p-1 rounded-xl gap-1 overflow-x-auto max-w-full">
              <button
                id="tab_dashboard"
                onClick={() => setActiveTab("dashboard")}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  activeTab === "dashboard"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <span className="flex items-center gap-1">
                  <PieIcon className="h-3.5 w-3.5" />
                  General
                </span>
              </button>
              <button
                id="tab_scanner"
                onClick={() => setActiveTab("scanner")}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  activeTab === "scanner"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-505" />
                  Escanear IA
                </span>
              </button>
              <button
                id="tab_history"
                onClick={() => setActiveTab("history")}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  activeTab === "history"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Historial
                </span>
              </button>
              <button
                id="tab_categories"
                onClick={() => setActiveTab("categories")}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  activeTab === "categories"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <span className="flex items-center gap-1">
                  <FolderHeart className="h-3.5 w-3.5" />
                  Categorías
                </span>
              </button>
              <button
                id="tab_tutorial"
                onClick={() => setActiveTab("tutorial")}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  activeTab === "tutorial"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  Firebase
                </span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {/* 1. DASHBOARD TAB */}
          {activeTab === "dashboard" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 animate-fade-in"
              key="dashboard"
            >
              {/* MoM Warning Banner if spending is higher */}
              {momChangePercent > 0 && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl flex items-center gap-3">
                  <div className="bg-amber-100 text-amber-800 p-2 rounded-xl">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">Alerta de Variación de Gastos</h4>
                    <p className="text-xs text-amber-700">
                      Has gastado un <strong>{momChangePercent.toFixed(1)}% más</strong> este mes en comparación con el mes pasado. ¡Mantén un ojo en las categorías de mayor consumo!
                    </p>
                  </div>
                </div>
              )}

              {/* Bento Grid Container */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                
                {/* 1. Main Balance Card (col-span-2) */}
                <div className="md:col-span-2 bg-white rounded-3xl border border-neutral-200/60 p-6 flex flex-col justify-between shadow-xs transition-all hover:shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Total Gastado (Junio)</span>
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-md">
                      {momChangePercent > 0 ? `+${momChangePercent.toFixed(1)}% vs mes anterior` : `${momChangePercent.toFixed(1)}% vs mes anterior`}
                    </span>
                  </div>
                  <div className="mt-4">
                    <div className="text-4xl font-extrabold text-neutral-900 tracking-tight">
                      € {currentTotal.toFixed(2)}
                    </div>
                    {/* Progress Bar of standard 1000 EUR Target budget */}
                    <div className="mt-4 h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 transition-all duration-500 rounded-full" 
                        style={{ width: `${Math.min(100, (currentTotal / 1200) * 100)}%` }}
                      ></div>
                    </div>
                    <p className="mt-2 text-xs text-neutral-500 font-medium">
                      Has utilizado el {Math.min(100, (currentTotal / 1200) * 100).toFixed(0)}% del presupuesto referencial proyectado (€ 1,200.00).
                    </p>
                  </div>
                </div>

                {/* 2. Quick Action: Upload Receipt (col-span-1) */}
                <div 
                  onClick={() => setActiveTab("scanner")}
                  className="bg-indigo-950 hover:bg-indigo-900 rounded-3xl p-6 flex flex-col items-center justify-center text-center text-white group cursor-pointer border-4 border-white shadow-md relative overflow-hidden transition-all hover:scale-[1.02] duration-200"
                >
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                    <Sparkles className="h-6 w-6 text-amber-300 fill-amber-300" />
                  </div>
                  <h3 className="font-bold text-sm tracking-tight sm:text-base">Subir Comprobante</h3>
                  <p className="text-[10px] text-indigo-200 mt-1 uppercase tracking-wider font-semibold">Escaneo Inteligente IA</p>
                </div>

                {/* 3. Category Breakdown Quick view (col-span-1) */}
                <div className="bg-white rounded-3xl border border-neutral-200/60 p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Lecturas Recientes</h3>
                    <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">IA Activa</span>
                  </div>
                  <div>
                    <span className="text-3xl font-extrabold text-neutral-900 tracking-tight">{aiScannedCount} Vouchers</span>
                    <p className="text-[11px] text-neutral-500 mt-2 font-medium">Extraídos velozmente con Gemini 3.5 Flash.</p>
                  </div>
                </div>

                {/* 4. Analytics: Distribution por categorías (col-span-2) */}
                <div className="md:col-span-2 bg-white rounded-3xl border border-neutral-200/60 p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-800 tracking-tight uppercase mb-1">Distribución por Categorías</h3>
                    <p className="text-xs text-neutral-500 mb-6 font-medium">Clasificación automática de egresos mensuales</p>
                    
                    {currentMonthExpenses.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                        <PieIcon className="h-10 w-10 stroke-1 mb-2" />
                        <p className="text-xs">No hay datos suficientes para generar estadísticas.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {customCategories.map((cat) => {
                          const amt = categoryTotals[cat.name] || 0;
                          const percentage = currentTotal > 0 ? (amt / currentTotal) * 105 / 105 * (amt / currentTotal) * 100 : 0;
                          const realPercentage = currentTotal > 0 ? (amt / currentTotal) * 100 : 0;
                          if (amt === 0) return null;
                          const style = getCategoryStyles(cat.name, customCategories);

                          return (
                            <div key={cat.id} className="space-y-1">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-semibold text-neutral-700 flex items-center gap-1.5">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: style.hex }}
                                  />
                                  {cat.name}
                                </span>
                                <span className="text-neutral-500 font-medium font-mono">
                                  € {amt.toFixed(2)} ({realPercentage.toFixed(0)}%)
                                </span>
                              </div>
                              <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${realPercentage}%`,
                                    backgroundColor: style.hex,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-neutral-100 mt-4 flex justify-between items-center text-xs text-neutral-400">
                    <span className="font-medium">Ordenado de mayor a menor consumo</span>
                    <button onClick={() => setActiveTab("history")} className="text-indigo-600 font-bold hover:underline cursor-pointer">
                      Ver Historial
                    </button>
                  </div>
                </div>

                {/* 5. Analytics Chart - Comparativas de Mes (col-span-1 lg:col-span-1) */}
                <div className="bg-white rounded-3xl border border-neutral-200/60 p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-800 tracking-tight uppercase mb-1">Evolución de Flujo</h3>
                    <p className="text-xs text-neutral-500 mb-6 font-medium">Mayo vs Junio 2026</p>
                    
                    {/* Beautiful SVG Native Bar Chart */}
                    <div className="relative h-44 flex items-end justify-around border-b border-neutral-100 pb-2">
                      {/* Grid lines */}
                      <div className="absolute left-0 right-0 top-1/4 border-t border-neutral-100 border-dashed" />
                      <div className="absolute left-0 right-0 top-2/4 border-t border-neutral-100 border-dashed" />
                      <div className="absolute left-0 right-0 top-3/4 border-t border-neutral-100 border-dashed" />

                      {/* Mayo Bar */}
                      <div className="flex flex-col items-center gap-2 group cursor-pointer relative z-10 w-16">
                        <span className="text-[10px] font-bold text-neutral-500 group-hover:block transition-all duration-200 mb-0.5">
                          {previousTotal.toFixed(0)} €
                        </span>
                        <div 
                          className="w-8 bg-indigo-100 group-hover:bg-indigo-200 transition-colors rounded-t-md" 
                          style={{ height: previousTotal > 0 ? `${Math.min(110, (previousTotal / Math.max(currentTotal, previousTotal)) * 100)}px` : '4px' }}
                        />
                        <span className="text-[10px] font-bold text-neutral-400 uppercase">Mayo</span>
                      </div>

                      {/* Junio Bar */}
                      <div className="flex flex-col items-center gap-2 group cursor-pointer relative z-10 w-16">
                        <span className="text-[10px] font-bold text-indigo-700 group-hover:block transition-all duration-200 mb-0.5">
                          {currentTotal.toFixed(0)} €
                        </span>
                        <div 
                          className="w-8 bg-indigo-600 group-hover:bg-indigo-700 transition-colors rounded-t-md" 
                          style={{ height: currentTotal > 0 ? `${Math.min(110, (currentTotal / Math.max(currentTotal, previousTotal)) * 100)}px` : '4px' }}
                        />
                        <span className="text-[10px] font-bold text-indigo-800 uppercase">Junio</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 text-[10px] text-neutral-400 font-semibold flex justify-between items-center">
                    <span>Barra violeta es el mes actual.</span>
                    <span className="text-indigo-600">Récord de Gastos</span>
                  </div>
                </div>

                {/* 6. Recent Vouchers Sidebar Card (col-span-1 lg:col-span-1) */}
                <div className="bg-white rounded-3xl border border-neutral-200/60 p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-tight">Vouchers Recientes</h3>
                      <button 
                        onClick={() => setActiveTab("history")}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                      >
                        Ver todos
                      </button>
                    </div>

                    <div className="space-y-4 max-h-56 overflow-hidden">
                      {expenses.slice(0, 3).map((exp) => (
                        <div 
                          key={exp.id} 
                          onClick={() => setSelectedExpense(exp)}
                          className="flex gap-3 hover:bg-neutral-50 p-1.5 rounded-xl transition-colors cursor-pointer"
                        >
                          <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center ${CATEGORY_COLORS[exp.category]?.bg || "bg-slate-100"}`}>
                            <CategoryIconHelper name={CATEGORY_ICONS[exp.category]} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-neutral-800 truncate flex items-center gap-1">
                              {exp.vendor}
                              {exp.isScanned && (
                                <Sparkles className="h-2.5 w-2.5 text-amber-500 fill-amber-500 shrink-0" />
                              )}
                            </div>
                            <div className="text-[10px] text-neutral-400 font-medium">{exp.date}</div>
                            <div className="text-xs font-bold text-indigo-600 mt-0.5">
                              € {exp.amount.toFixed(2)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={() => setActiveTab("history")}
                    className="w-full py-2 mt-4 text-xs font-bold text-neutral-400 border border-dashed border-neutral-200 rounded-xl hover:bg-neutral-50 cursor-pointer"
                  >
                    Ver Todo el Historial
                  </button>
                </div>

              </div>

            </motion.div>
          )}

          {/* 2. SCANNER VIA IA TAB */}
          {activeTab === "scanner" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
              key="scanner"
            >
              <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg">
                <div className="relative z-10 max-w-2xl">
                  <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                    Lector de Comprobantes con IA
                  </h2>
                  <p className="text-slate-200 text-xs sm:text-sm mt-2">
                    Nuestra solución emplea **Gemini 3.5 Flash** para procesar imágenes de vouchers. Olvídate del ingreso manual molesto: nuestro modelo interpreta automáticamente la fecha, desglose de ítems, totales e incluso asigna la categoría correspondiente.
                  </p>
                </div>
                <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 flex items-center justify-center">
                  <Sparkles className="h-48 w-48 text-white rotate-12" />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Drag and Drop Upload Area */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">Carga tu comprobante</h3>
                    <p className="text-xs text-slate-500 mb-6 font-medium">Arrastra y suelta una foto del ticket o selecciónala desde tu computadora.</p>

                    <div className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50 cursor-pointer transition-all min-h-64 relative group">
                      
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        disabled={uploadProgress === "reading" || uploadProgress === "analyzing"}
                      />

                      {uploadedImageBase64 ? (
                        <div className="flex flex-col items-center justify-center gap-2 z-20">
                          <img 
                            src={uploadedImageBase64} 
                            alt="Receipt Preview" 
                            className="max-h-40 rounded-lg shadow-sm border border-slate-200 object-cover" 
                          />
                          <span className="text-xs text-slate-500 mt-2 font-medium">Ticket cargado con éxito</span>
                        </div>
                      ) : (
                        <div className="text-center">
                          <div className="bg-indigo-50 text-indigo-700 p-4 rounded-full mx-auto inline-block mb-3 group-hover:scale-105 transition-transform">
                            <Upload className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700">Seleccionar Archivo de Imagen</p>
                          <p className="text-xs text-slate-400 mt-1">Soporta JPG, PNG, WEBP de alta resolución</p>
                        </div>
                      )}
                    </div>

                    {/* API Key Missing Mock Warning */}
                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mt-6 flex gap-3 text-xs text-blue-900">
                      <Lock className="h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <strong>Seguridad del Proveedor:</strong> Las imágenes se analizan exclusivamente en el servidor utilizando tu clave segura de Gemini, evitando almacenar PII sensible en repositorios externos públicos.
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 mt-8">
                    <button
                      onClick={triggerDemoScan}
                      disabled={uploadProgress === "reading" || uploadProgress === "analyzing"}
                      className="w-full bg-slate-950 hover:bg-slate-900 disabled:bg-slate-300 text-white font-semibold py-3 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      Probar Escaneo de Demostración (Simulado)
                    </button>
                    {uploadedImageBase64 && (
                      <button
                        onClick={() => {
                          setScanResult(null);
                          setUploadedImageBase64(null);
                          setUploadProgress("idle");
                          setScanErrorMessage("");
                          setIsDemoScan(false);
                        }}
                        className="w-full text-slate-600 hover:text-slate-800 text-xs font-semibold py-2"
                      >
                        Reiniciar Escáner
                      </button>
                    )}
                  </div>
                </div>

                {/* Analysis / Scan Result Column */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between min-h-96">
                  
                  {uploadProgress === "idle" && (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center py-12">
                      <Sparkles className="h-12 w-12 stroke-1 mb-3 text-amber-500 fill-amber-300 animate-pulse" />
                      <h4 className="font-semibold text-slate-700 mb-1">Esperando Comprobante</h4>
                      <p className="text-xs text-slate-500 max-w-sm">
                        Carga un ticket de compra real o haz clic en "Probar de Demostración" para ver la IA en acción.
                      </p>
                    </div>
                  )}

                  {/* Reading Status */}
                  {uploadProgress === "reading" && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent mb-4" />
                      <h4 className="font-semibold text-slate-800">Leyendo Imagen...</h4>
                      <p className="text-xs text-slate-500 mt-1">Convirtiendo a base64 seguro para transferencia...</p>
                    </div>
                  )}

                  {/* Analyzing Status */}
                  {uploadProgress === "analyzing" && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      {/* Radiating wave animation */}
                      <div className="relative mb-6">
                        <span className="flex h-12 w-12 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-12 w-12 bg-indigo-600 flex items-center justify-center">
                            <Sparkles className="h-5 w-5 text-white animate-pulse" />
                          </span>
                        </span>
                      </div>
                      <h4 className="font-semibold text-slate-800">Gemini IA Analizando...</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm">
                        La IA está realizando OCR, consolidando totales, detectando impuestos y categorizando el establecimiento...
                      </p>
                    </div>
                  )}

                  {/* Error State */}
                  {uploadProgress === "error" && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <div className="bg-rose-50 border border-rose-100 p-4 rounded-full text-rose-600 mb-4">
                        <HelpCircle className="h-8 w-8" />
                      </div>
                      <h4 className="font-semibold text-slate-800 mb-2">Error en Escaneo</h4>
                      <p className="text-xs text-rose-700 max-w-sm px-4">
                        {scanErrorMessage}
                      </p>
                      
                      <div className="text-[11px] text-slate-500 max-w-sm mt-4 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        💡 <strong>Nota del Desarrollador:</strong> Para ejecutar el escaneo real, debes contar con tu clave privada configurada como <code>GEMINI_API_KEY</code>. También puedes usar el botón de **Simulación de Demostración** arriba para probar el flujo completo.
                      </div>
                    </div>
                  )}

                  {/* Successful scan result layout */}
                  {uploadProgress === "completed" && scanResult && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                        <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded">
                          ✓ Datos Extraídos por IA
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Hace un instante
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Establecimiento</span>
                          <span className="text-sm font-bold text-slate-900">{scanResult.vendor}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Monto Total</span>
                          <span className="text-sm font-bold text-indigo-600">
                            {scanResult.amount.toFixed(2)} {scanResult.currency}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Categoría Inferida</span>
                          <span className={`text-xs font-semibold inline-block px-2.5 py-0.5 rounded-full ${CATEGORY_COLORS[scanResult.category as ExpenseCategory]?.bg || "bg-slate-100"}`}>
                            {scanResult.category}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Fecha Compra</span>
                          <span className="text-xs text-slate-700 font-medium">{scanResult.date}</span>
                        </div>
                      </div>

                      {/* Items table from receipt breakdown */}
                      {scanResult.items && scanResult.items.length > 0 && (
                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2 block">Desglose de Productos ({scanResult.items.length})</span>
                          <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto space-y-2">
                            {scanResult.items.map((it: any, index: number) => (
                              <div key={index} className="flex justify-between text-xs py-1">
                                <span className="text-slate-700">
                                  {it.quantity && `${it.quantity}x `}
                                  {it.name}
                                </span>
                                <span className="font-semibold text-slate-900">
                                  {it.price.toFixed(2)} {scanResult.currency}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {scanResult.notes && (
                        <div className="bg-amber-50/50 border border-amber-100 p-3 rounded-lg text-xs text-amber-900">
                          <strong>Observación IA:</strong> {scanResult.notes}
                        </div>
                      )}

                      <div className="pt-4 border-t border-slate-100 flex gap-2">
                        <button
                          onClick={approveScanResult}
                          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          Confirmar y Guardar Gasto
                        </button>
                        <button
                          onClick={() => {
                            setUploadProgress("idle");
                            setScanResult(null);
                            setUploadedImageBase64(null);
                            setIsDemoScan(false);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          Descartar
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>
            </motion.div>
          )}

          {/* 3. HISTORIAL DE GASTOS / LIST ARCHIVE TAB */}
          {activeTab === "history" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
              key="history"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Historial de Transacciones</h2>
                  <p className="text-xs text-slate-500 font-medium">Administra, edita o depura todo tu registro histórico de egresos</p>
                </div>
                <button
                  onClick={() => setIsAddingExpense(!isAddingExpense)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {isAddingExpense ? "Ocultar Formulario" : "Añadir Gasto Manual"}
                </button>
              </div>

              {/* Manual Creation Form Form Widget */}
              {isAddingExpense && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider flex items-center gap-1.5">
                    <Plus className="h-4 w-4 text-indigo-600" /> Registrar Gasto Manualmente
                  </h3>
                  
                  <form onSubmit={handleAddExpense} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      {/* Vendor input */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Comercio/Emisor</label>
                        <input 
                          type="text" 
                          required
                          value={newVendor}
                          onChange={(e) => setNewVendor(e.target.value)}
                          placeholder="Ej. Gasolineras Shell"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 ring-indigo-500 font-medium"
                        />
                      </div>

                      {/* Amount Input */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Monto total</label>
                        <div className="relative">
                          <input 
                            type="number" 
                            step="0.01"
                            required
                            value={newAmount}
                            onChange={(e) => setNewAmount(e.target.value)}
                            placeholder="Ej. 24.50"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-2 text-sm focus:outline-indigo-500 font-medium"
                          />
                          <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">€</span>
                        </div>
                      </div>

                      {/* Category Selector */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Categoría de Gasto</label>
                        <select
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 font-medium cursor-pointer"
                        >
                          {customCategories.map((cat) => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Date Input */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Fecha Gasto</label>
                        <input 
                          type="date"
                          required
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 font-medium"
                        />
                      </div>

                      {/* Currency helper Selector */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Moneda</label>
                        <select
                          value={newCurrency}
                          onChange={(e) => setNewCurrency(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 font-medium"
                        >
                          <option value="EUR">Euros (€ - EUR)</option>
                          <option value="USD">Dólares ($ - USD)</option>
                          <option value="PEN">Soles (S/. - PEN)</option>
                          <option value="MXN">Pesos ($ - MXN)</option>
                        </select>
                      </div>

                      {/* Notes / Obs */}
                      <div className="space-y-1 md:col-span-3">
                        <label className="text-xs font-semibold text-slate-500 uppercase block">Notas Adicionales</label>
                        <textarea 
                          value={newNotes}
                          onChange={(e) => setNewNotes(e.target.value)}
                          placeholder="Propósito del gasto, detalles específicos..."
                          rows={2}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 font-medium"
                        />
                      </div>

                    </div>

                    <div className="flex gap-2 justify-end pt-2">
                      <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-5 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Registrar Gasto
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingExpense(false)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* Filtering / Search Controls Panel */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
                
                {/* Search Text */}
                <div className="relative w-full md:w-80">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input 
                    type="text" 
                    placeholder="Buscar por comercio..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 pl-9 pr-4 py-2 rounded-xl text-xs focus:outline-indigo-500 font-medium"
                  />
                </div>

                {/* Dropdown Filters */}
                <div className="flex gap-2 w-full md:w-auto items-center">
                  <span className="text-xs text-slate-400 font-medium whitespace-nowrap hidden sm:inline">Filtrar por:</span>
                  
                  {/* Category dropdown */}
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-indigo-500 font-medium cursor-pointer"
                  >
                    <option value="Todas">Todas las categorías</option>
                    {customCategories.map((cat) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>

                  {/* Mode origin selector */}
                  <select
                    value={currencyFilter}
                    onChange={(e) => setCurrencyFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-indigo-500 font-medium"
                  >
                    <option value="Todas">Ambos orígenes (Manual/IA)</option>
                    <option value="IA">Escaneado IA</option>
                    <option value="Manual">Creador Manual</option>
                  </select>
                </div>

              </div>

              {/* Transactions Table Archive */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="px-6 py-4">Comercio</th>
                        <th className="px-6 py-4">Categoría</th>
                        <th className="px-6 py-4">Fecha</th>
                        <th className="px-6 py-4">Origen</th>
                        <th className="px-6 py-4">Monto total</th>
                        <th className="px-6 py-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {expenses
                        .filter((exp) => {
                          const matchesSearch = exp.vendor.toLowerCase().includes(searchQuery.toLowerCase());
                          const matchesCategory = categoryFilter === "Todas" || exp.category === categoryFilter;
                          const matchesOrigin =
                            currencyFilter === "Todas" ||
                            (currencyFilter === "IA" && exp.isScanned) ||
                            (currencyFilter === "Manual" && !exp.isScanned);
                          return matchesSearch && matchesCategory && matchesOrigin;
                        })
                        .map((exp) => (
                          <tr 
                            key={exp.id}
                            onClick={() => setSelectedExpense(exp)}
                            className="hover:bg-slate-50/50 cursor-pointer transition-colors"
                          >
                            <td className="px-6 py-4">
                              <span className="font-semibold text-slate-900 text-sm">{exp.vendor}</span>
                              {exp.notes && (
                                <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">{exp.notes}</p>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`text-xs inline-block px-2.5 py-0.5 rounded-full font-medium ${getCategoryStyles(exp.category, customCategories).bg}`}>
                                {exp.category}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500 font-medium">
                              {exp.date}
                            </td>
                            <td className="px-6 py-4">
                              {exp.isScanned ? (
                                <span className="text-amber-700 bg-amber-50 text-[10px] py-0.5 px-2 rounded-md font-bold flex items-center gap-1 w-max">
                                  <Sparkles className="h-3 w-3 text-amber-500 fill-amber-500" /> GEMINI IA
                                </span>
                              ) : (
                                <span className="text-slate-500 bg-slate-100 text-[10px] py-0.5 px-2 rounded-md font-bold flex items-center gap-1 w-max">
                                  MANUAL
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-bold text-slate-900 text-sm">
                              -{exp.amount.toFixed(2)} {exp.currency === "EUR" ? "€" : exp.currency}
                            </td>
                            <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="flex justify-end gap-1.5">
                                <button 
                                  onClick={() => setSelectedExpense(exp)}
                                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-lg transition-colors"
                                  title="Ver Detalles"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteExpense(exp.id)}
                                  className="bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 p-2 rounded-lg transition-colors"
                                  title="Eliminar registro"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {expenses.length === 0 && (
                  <div className="flex flex-col items-center justify-center p-12 text-slate-400 text-center">
                    <Receipt className="h-12 w-12 stroke-1 mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-700">No hay registros de egresos</p>
                    <p className="text-xs text-slate-500 max-w-xs mt-1">Registra gastos manuales o escanea tickets con tu cámara.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* 3.5 PERSONALIZED CATEGORIES MANAGEMENT TAB (Bento Style) */}
          {activeTab === "categories" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
              key="categories"
            >
              {/* Alert banner explaining offline/online state */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-50 text-indigo-700 p-2.5 rounded-2xl shrink-0">
                    <FolderHeart className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">Gestor Bento de Categorías</h3>
                    <p className="text-xs text-slate-500 font-medium">Crea, edita y administra categorías personalizadas de tus movimientos.</p>
                  </div>
                </div>
                {user ? (
                  <span className="bg-emerald-50 text-emerald-700 text-xs px-3.5 py-1.5 rounded-full font-bold border border-emerald-150 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Sincronizado en la nube (Firestore)
                  </span>
                ) : (
                  <span className="bg-amber-50 text-amber-700 text-xs px-3.5 py-1.5 rounded-full font-semibold border border-amber-200 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Modo Sin Cuenta (Persiste Localmente)
                  </span>
                )}
              </div>

              {/* Bento Layout to Create and List categories */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                
                {/* A. Create Category Form Card (col-span-1) */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-1.5">
                      <Plus className="h-4 w-4 text-indigo-600" />
                      Nueva Categoría
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">Agrega un nuevo segmento personalizado para tus reportes.</p>
                  </div>

                  <form onSubmit={handleCreateCategory} className="space-y-4">
                    {/* Name input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nombre del segmento</label>
                      <input 
                        type="text"
                        required
                        value={catFormName}
                        onChange={(e) => setCatFormName(e.target.value)}
                        placeholder="Ej. Mascotas, Deportes, Gimnasio"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-indigo-500 font-medium"
                      />
                    </div>

                    {/* Color palette picker grid */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Color Temático</label>
                      <div className="grid grid-cols-6 gap-2">
                        {AVAILABLE_COLORS.map((col) => {
                          const isSelected = catFormColor === col.name;
                          return (
                            <button
                              key={col.name}
                              type="button"
                              onClick={() => setCatFormColor(col.name)}
                              className={`w-8 h-8 rounded-xl flex items-center justify-center border-2 transition-all cursor-pointer ${col.bg} ${
                                isSelected ? "border-indigo-600 scale-105" : "border-transparent"
                              }`}
                              title={col.label}
                            >
                              {isSelected && <Check className="h-4 w-4" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Icon picker list */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Icono Ilustrativo</label>
                      <div className="grid grid-cols-4 gap-2 border border-slate-100 p-2.5 bg-slate-50/50 rounded-xl max-h-40 overflow-y-auto">
                        {AVAILABLE_ICONS.map((ico) => {
                          const isSelected = catFormIcon === ico.name;
                          return (
                            <button
                              key={ico.name}
                              type="button"
                              onClick={() => setCatFormIcon(ico.name)}
                              className={`p-2 rounded-lg flex flex-col items-center justify-center gap-1 text-[9px] font-bold transition-all border cursor-pointer ${
                                isSelected 
                                  ? "bg-indigo-600 text-white border-transparent" 
                                  : "bg-white text-slate-650 border-slate-200/80 hover:bg-slate-50"
                              }`}
                              title={ico.label}
                            >
                              <CategoryIconHelper name={ico.name} className="h-4 w-4 shrink-0" />
                              <span className="truncate max-w-[50px]">{ico.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Buttons CTA */}
                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-md shadow-indigo-100 cursor-pointer text-center"
                    >
                      Crear Categoría
                    </button>
                  </form>
                </div>

                {/* B. Custom Categories Grid (col-span-2) */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex justify-between items-center bg-slate-100/60 px-4 py-2.5 rounded-2xl">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tus Categorías Vigentes ({customCategories.length})</span>
                    <p className="text-[10px] text-slate-400 font-medium">Las categorías básicas son mutables</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {customCategories.map((cat) => {
                      const isEditing = editingCategoryId === cat.id;
                      const style = getCategoryStyles(cat.name, customCategories);

                      return (
                        <div 
                          key={cat.id} 
                          className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-xs transition-all hover:shadow-sm"
                        >
                          <AnimatePresence mode="wait">
                            {isEditing ? (
                              <motion.form 
                                key="editing" 
                                onSubmit={handleUpdateCategory} 
                                className="space-y-3"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                              >
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-slate-400 block">EDITAR NOMBRE</label>
                                  <input 
                                    type="text"
                                    required
                                    value={editCatName}
                                    onChange={(e) => setEditCatName(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-indigo-500 font-medium"
                                  />
                                </div>

                                <div className="grid grid-cols-5 gap-1.5 pt-1">
                                  {AVAILABLE_COLORS.slice(0, 10).map((col) => {
                                    const isColSelected = editCatColor === col.name;
                                    return (
                                      <button
                                        key={col.name}
                                        type="button"
                                        onClick={() => setEditCatColor(col.name)}
                                        className={`w-6 h-6 rounded-lg ${col.bg} border-2 border-transparent cursor-pointer flex items-center justify-center`}
                                        style={{ borderColor: isColSelected ? "#4f46e5" : "transparent" }}
                                        title={col.label}
                                      >
                                        {isColSelected && <Check className="h-3 w-3" />}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="flex gap-1.5 justify-end pt-2">
                                  <button
                                    type="submit"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-1 rounded-lg transition-colors cursor-pointer"
                                    title="Guardar"
                                  >
                                    <Check className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingCategoryId(null)}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
                                    title="Cancelar"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              </motion.form>
                            ) : (
                              <motion.div 
                                key="static" 
                                className="flex justify-between items-center h-full"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                              >
                                <div className="flex items-center gap-3">
                                  <div className={`p-3 rounded-xl ${style.bg}`}>
                                    <CategoryIconHelper name={cat.icon} className="h-5 w-5" />
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-sm text-slate-900">{cat.name}</h4>
                                    <p className="text-[10px] text-slate-400 capitalize">Color: {cat.color} / Icon: {cat.icon}</p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => {
                                      setEditingCategoryId(cat.id);
                                      setEditCatName(cat.name);
                                      setEditCatColor(cat.color);
                                      setEditCatIcon(cat.icon);
                                    }}
                                    className="bg-slate-50 hover:bg-indigo-50 hover:text-indigo-650 p-2 text-slate-400 rounded-xl transition-colors cursor-pointer"
                                    title="Editar categoría"
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </button>
                                  {/* Restrict deleting or display red flags if standard to ensure app robustness */}
                                  <button
                                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                    className="bg-slate-50 hover:bg-rose-50 hover:text-red-650 p-2 text-slate-400 rounded-xl transition-colors cursor-pointer"
                                    title="Eliminar categoría"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* 4. FIREBASE AND DEVELOPER TUTORIAL TAB */}
          {activeTab === "tutorial" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
              key="tutorial"
            >
              
              {/* Introduction */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-6 flex flex-col sm:flex-row items-start gap-4">
                <div className="bg-indigo-600 text-white p-3 rounded-2xl shadow-md">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-indigo-900">Guía de Desarrollo Técnico: React + Firebase</h2>
                  <p className="text-xs text-indigo-700 mt-1">
                    Como indicaste que estás interesado en aprender, hemos configurado esta sección educativa especial. Aquí se explica paso a paso la arquitectura e implementación necesarias para transformar esta aplicación local en una solución productiva persistida de forma nativa en tu propia nube de Firebase.
                  </p>
                </div>
              </div>

              {/* Step By Step Architecture Layout */}
              <div className="space-y-6">
                
                {/* Section 1: Processing Stack details */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase">Paso 1</span>
                    <h3 className="text-base font-bold text-slate-900">Procesamiento de Imágenes con Gemini Flash</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong>¿Qué stack recomendamos usar para procesar las fotos?</strong>
                    <br />
                    En lugar de implementar OCRs tradicionales complejos (como Tesseract.js, que tiene baja precisión sobre papel arrugado, o la API de Google Cloud Vision, que requiere un post-procesamiento de texto masivo mediante expresiones regulares complejas), recomendamos usar **Gemini 3.5 Flash** (u otra variante de la familia Gemini Flash de bajo costo).
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong>¿Por qué?</strong>
                    <br />
                    Gemini es un modelo multimodal nativo. Puede recibir la imagen cruda codificada en **Base64** junto con instrucciones claras y un **esquema de tipo JSON (Response Schema)**. Gemini lee el voucher, deduce la categoría del comercio y genera la salida JSON estructurada con precisión milimétrica en milisegundos.
                  </p>
                  
                  {/* Visual flowchart */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col md:flex-row items-center justify-around gap-4 text-center text-xs text-slate-700 font-medium font-sans">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs w-36">
                      <Camera className="h-5 w-5 text-slate-600 mx-auto mb-1" />
                      <span>Uploader Cliente (React)</span>
                    </div>
                    <span className="text-slate-400">➜ (Base64) ➜</span>
                    <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs w-40">
                      <Lock className="h-5 w-5 text-indigo-600 mx-auto mb-1" />
                      <span>Servidor Express / Cloud Function</span>
                    </div>
                    <span className="text-slate-400">➜ (Modo Seguro) ➜</span>
                    <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-200 w-44">
                      <Sparkles className="h-5 w-5 text-indigo-600 mx-auto mb-1 animate-pulse" />
                      <span className="font-bold text-indigo-850">Gemini 3.5 Flash (OCR & JSON)</span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Firebase Connection Code */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase">Paso 2</span>
                    <h3 className="text-base font-bold text-slate-900">Arraigo de Base de Datos (Firebase Firestore)</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Para habilitar el almacenamiento en la nube, debes usar **Cloud Firestore**. Este es un motor documental NoSQL ideal para registrar egresos. La organización recomendada de colecciones es:
                  </p>

                  <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-[11px] overflow-x-auto space-y-3">
                    <div>
                      <span className="text-slate-400">// Estructura típica de colecciones en Firestore:</span>
                    </div>
                    <div>
                      <span className="text-amber-400">/users</span><span className="text-slate-400">/{"{uid}"}</span> - <span className="text-teal-400">{"{ username: string, email: string, currency: string }"}</span>
                    </div>
                    <div>
                      <span className="text-amber-400">/expenses</span><span className="text-slate-400">/{"{id}"}</span> - <span className="text-teal-400">{"{ uid: string, vendor: string, amount: number, date: string, category: string, items: array }"}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mt-2">
                    A continuación, te mostramos el código exacto de React que usarías en tu proyecto para conectar la base de datos de manera intuitiva:
                  </p>

                  <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-[11px] overflow-x-auto">
{`import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, query, where, onSnapshot } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "TU_API_KEY_AQUÍ",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto-id",
  storageBucket: "tu-proyecto.appspot.com"
};

// Inicialización de servicios
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);`}
                  </div>
                </div>

                {/* Section 3: Hardened Zero-Trust Rules */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase font-mono">SEGURIDAD CRÍTICA</span>
                    <h3 className="text-base font-bold text-slate-900">Protección del Patrimonio con Reglas de Seguridad</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Dado que estamos tratando con datos financieros muy personales de tus usuarios, debes configurar de forma obligatoria las <strong>Firestore Security Rules (Reglas de Seguridad)</strong>. No puedes confiar los filtros de seguridad únicamente al código cliente. El servidor de base de datos debe impedir que un usuario autenticado lea o escriba en los documentos financieros de otro.
                  </p>

                  <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-[11px] overflow-x-auto">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Regla global por defecto: Denegar Todo
    match /{document=**} {
      allow read, write: if false;
    }

    // Regla para la colección de gastos
    match /expenses/{expenseId} {
      // El usuario puede crear registros si el campo 'uid' es idéntico a su UID de autenticación
      allow create: if request.auth != null 
                    && request.resource.data.uid == request.auth.uid;
      
      // El usuario solo puede leer y actualizar si el documento pertenece a su UID
      allow read, update, delete: if request.auth != null 
                    && resource.data.uid == request.auth.uid;
    }
  }
}`}
                  </div>
                </div>

                {/* Questions for technical continuation */}
                <div className="bg-slate-950 text-slate-100 p-6 rounded-3xl border border-slate-800">
                  <h3 className="text-base font-bold mb-3 flex items-center gap-2">
                    <Plus className="h-5 w-5 text-amber-400" /> Siguientes Pasos
                  </h3>
                  <p className="text-xs leading-relaxed mb-4 text-slate-300">
                    La versión interactiva que estás experimentando tiene el procesador de IA conectado de forma robusta con Express, simulando un servidor completo. He preparado las siguientes preguntas para ayudarte a concretar los requerimientos de tu despliegue definitivo:
                  </p>
                  
                  <ul className="space-y-3 text-xs pl-4 list-decimal text-slate-300">
                    <li>
                      <strong>¿Deseas implementar el despliegue nativo de Firebase ahora mismo?</strong> Si das tu consentimiento, puedo escribir las configuraciones, inicializar la persistencia real a través de Firestore e implementar el inicio de sesión con Google Auth.
                    </li>
                    <li>
                      <strong>¿Qué moneda predeterminada prefieres utilizar?</strong> ¿Soles (S/.), Euros (€), Pesos ($) o permitir que la IA detecte y convierta automáticamente múltiples divisas mediante tasas en tiempo real?
                    </li>
                    <li>
                      <strong>¿Dónde deseas hospedar las imágenes finales de tus tickets?</strong> ¿En Firebase Storage mediante URLs firmadas, o prefieres almacenarlas en base64 directamente dentro de documentos o archivados temporales?
                    </li>
                  </ul>
                  
                  <p className="text-xs mt-4 font-semibold text-indigo-400">
                    Escribe tu respuesta abajo para guiar el siguiente módulo técnico.
                  </p>
                </div>

              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Floating detail drawer for expenses */}
      {selectedExpense && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-xl overflow-hidden space-y-4"
          >
            <div className="flex justify-between items-start">
              <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider ${CATEGORY_COLORS[selectedExpense.category]?.bg || "bg-slate-100"}`}>
                {selectedExpense.category}
              </span>
              <button 
                onClick={() => setSelectedExpense(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                Cerrar
              </button>
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900">{selectedExpense.vendor}</h3>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                <Calendar className="h-3 w-3" /> {selectedExpense.date}
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center border border-slate-100">
              <span className="text-xs text-slate-500 font-medium font-sans">Monto Total Registrado:</span>
              <span className="text-lg font-extrabold text-slate-900">
                {selectedExpense.amount.toFixed(2)} {selectedExpense.currency === "EUR" ? "€" : selectedExpense.currency}
              </span>
            </div>

            {selectedExpense.notes && (
              <div className="text-xs space-y-1">
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[9px]">Notas o Comentarios</span>
                <p className="text-slate-700 bg-slate-50 p-2.5 rounded-lg leading-relaxed">{selectedExpense.notes}</p>
              </div>
            )}

            {selectedExpense.items && selectedExpense.items.length > 0 && (
              <div className="space-y-2">
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[9px]">Análisis Detallado de Productos</span>
                <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
                  {selectedExpense.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-xs py-2">
                      <span className="text-slate-600">
                        {it.quantity && `${it.quantity}x `}
                        {it.name}
                      </span>
                      <span className="font-bold text-slate-900">
                        {it.price.toFixed(2)} {selectedExpense.currency === "EUR" ? "€" : selectedExpense.currency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedExpense.imageUrl && (
              <div className="space-y-1">
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[9px]">Miniatura del Voucher</span>
                <img 
                  src={selectedExpense.imageUrl} 
                  alt="Voucher Thumbnail" 
                  className="w-full max-h-36 object-cover rounded-xl border border-slate-200" 
                />
              </div>
            )}

            <button
              onClick={() => {
                handleDeleteExpense(selectedExpense.id);
              }}
              className="w-full bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-600 font-bold text-xs py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" /> Eliminar Gasto
            </button>
          </motion.div>
        </div>
      )}

      {/* Aesthetic humbe Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Gestor de Gastos Inteligente con Gemini IA. Diseñado para control financiero personal.</p>
        </div>
      </footer>
    </div>
  );
}
