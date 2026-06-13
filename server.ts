import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const PORT = 3000;

// Set high limits for JSON body parsing to handle base64 receipt images
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Initialize Gemini API Client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
} else {
  console.warn("[Warning]: GEMINI_API_KEY is missing. AI receipt scanning will ask the user to configure it.");
}

// API Routes FIRST

// Check status / health path
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
  });
});

// Endpoint to scan receipt (voucher) images
app.post("/api/scan-receipt", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: "Servicio de Inteligencia Artificial no configurado",
        message: "Por favor, agrega tu variable de entorno GEMINI_API_KEY en el panel de Secrets de Google AI Studio.",
      });
    }

    const { base64Image, mimeType } = req.body;

    if (!base64Image) {
      return res.status(400).json({
        error: "Solicitud inválida",
        message: "No se proporcionó la imagen en formato Base64.",
      });
    }

    // Prepare image for Gemini
    const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, "");
    const actualMimeType = mimeType || "image/jpeg";

    const imagePart = {
      inlineData: {
        mimeType: actualMimeType,
        data: cleanBase64,
      },
    };

    const textPart = {
      text: `Analiza con cuidado esta foto de un voucher, recibo o boleta de compra. 
Extract coordinates: vendor/comercio, fecha de compra (date), monto total (amount), moneda (currency), categoría adecuada (category), ítems individuales (items) si son legibles, y observaciones adicionales (notes).
Si la fecha está incompleta o falta el año, asume el año actual (2026).
Asegúrate de deducir la categoría correcta entre: Alimentos, Transporte, Facturas, Entretenimiento, Ropa, Salud, Hogar, Educación, Regalos, Viajes, Otros.`,
    };

    // Use Gemini 3.5 Flash for rapid, accurate multimodal parsing
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vendor: {
              type: Type.STRING,
              description: "Nombre del comercio o emisor de la compra. Limpio y capitalizado.",
            },
            date: {
              type: Type.STRING,
              description: "Fecha de compra en formato YYYY-MM-DD. Si no es de este año, usa el año indicado.",
            },
            amount: {
              type: Type.NUMBER,
              description: "Monto total pagado expresado en formato decimal/flotante.",
            },
            currency: {
              type: Type.STRING,
              description: "Moneda de la compra (ej. USD, EUR, PEN, MXN, ARS, COP). Usar el prefijo/sigla estándar o el símbolo como $, S/., €.",
            },
            category: {
              type: Type.STRING,
              description: "Categoría del gasto. Debe ser estrictamente una de las siguientes: Alimentos, Transporte, Facturas, Entretenimiento, Ropa, Salud, Hogar, Educación, Regalos, Viajes, Otros.",
            },
            items: {
              type: Type.ARRAY,
              description: "Lista de ítems o productos comprados si son visibles y legibles.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {
                    type: Type.STRING,
                    description: "Nombre o descripción corta del producto.",
                  },
                  price: {
                    type: Type.NUMBER,
                    description: "Precio del producto en la moneda del voucher.",
                  },
                  quantity: {
                    type: Type.INTEGER,
                    description: "Cantidad comprada. Por defecto es 1 si no se indica.",
                  },
                },
                required: ["name", "price"],
              },
            },
            notes: {
              type: Type.STRING,
              description: "Resumen muy breve de detalles o notas relevantes sobre la compra.",
            },
          },
          required: ["vendor", "amount", "category"],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("La respuesta de Gemini fue nula o vacía.");
    }

    const parsedData = JSON.parse(resultText.trim());
    return res.json({
      success: true,
      data: parsedData,
    });
  } catch (error: any) {
    console.error("Error al procesar voucher con Gemini:", error);
    return res.status(500).json({
      error: "Error en el procesamiento del voucher",
      message: error.message || "No se pudo interpretar el comprobante de compra.",
    });
  }
});

// Setup Vite Dev Server vs Production Output
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Let Vite handle frontend routes
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Corriendo en http://localhost:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error("Falla crítica al arrancar servidor con Vite:", err);
});
