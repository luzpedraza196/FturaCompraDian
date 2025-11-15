
import { GoogleGenAI, Type, Part } from "@google/genai";
import type { ValidationResponse, FileData } from '../types';

const DIAN_MANUAL_CONTEXT = `
CT-COA-0124 Cartilla factura comercial en la determinación del valor en aduana de las mercancías importadas.

7. Requisitos legales
La factura comercial es el documento soporte que refleja los pagos efectuados o que deben efectuarse directa o indirectamente por el comprador al vendedor por concepto de la mercancía importada, en la que se fijan las condiciones de venta de las mercancías y sus especificaciones.
Debe contener como mínimo los siguientes datos:
a) Número y fecha de expedición. (Error Crítico si falta el número, Advertencia si el formato de fecha es incorrecto o futuro).
b) Lugar de expedición de la factura. (Advertencia si falta ciudad o país).
c) Nombre y dirección del vendedor. (Error Crítico si falta).
d) Nombre y dirección del comprador. (Error Crítico si falta).
e) Descripción de la mercancía. (Advertencia si es muy genérica).
f) Cantidad. (Error Crítico si falta).
g) Precio unitario y total. (Error Crítico si falta).
h) Moneda de la transacción comercial. (Error Crítico si falta).
i) Lugar y condiciones de entrega de la mercancía, según los términos internacionales de comercio "INCOTERMS". (Error Crítico si falta o es inválido).
j) Otros datos establecidos de acuerdo a la legislación de cada País Miembro.

8.3 Descuentos o reducciones:
Para aceptar un descuento, debe estar relacionado con la mercancía, no ser retroactivo, el comprador debe beneficiarse realmente, y debe distinguirse en la factura el concepto y cuantía.

8.4 Gastos de transporte:
Deben tomarse en cuenta los gastos reales pagados. Si el Incoterm es CFR, CPT, CIF, CIP, DAP, DPU o DDP, el valor negociado ya incluye transporte y se debe constatar con el documento de transporte. Si es EXW, FCA, FAS, FOB, se debe adjuntar soporte de estos gastos. (Advertencia si es FOB y no se adjuntan o mencionan fletes/seguros).

8.8 Viajeros:
La factura debe ser original, sin borrones, y reflejar los pagos efectuados. No requiere condiciones de entrega.

9.1 Doble facturación:
Si se encuentra otra factura con las mismas características pero con precio alterado, es una falta grave.

La factura debe ser un documento original y definitivo, no pro forma. No debe tener borrones, enmendaduras o adulteraciones.
`;

export async function validateInvoice(fileData: FileData): Promise<ValidationResponse> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const model = 'gemini-2.5-flash';

    const prompt = `
    Eres un agente de aduanas experimentado de la DIAN en Colombia. Tu misión es analizar una factura de importación con un enfoque pragmático y experto, diferenciando entre errores críticos y problemas administrativos menores.

    --- INICIO DEL MANUAL DE REGLAS (Cartilla DIAN) ---
    ${DIAN_MANUAL_CONTEXT}
    --- FIN DEL MANUAL DE REGLAS ---

    **PROCESO DE ANÁLISIS CRÍTICO:**
    1.  **VERIFICACIÓN INICIAL:** Primero, determina si el documento es una factura comercial. Si es un reporte, un documento aleatorio o le faltan los elementos más básicos (vendedor, comprador, ítems, total), detén el análisis.
    2.  **ANÁLISIS COMO EXPERTO:** Si es una factura, analízala siguiendo las reglas del manual. Tu principal habilidad es interpretar la severidad de los hallazgos:
        -   **NO CUMPLE (Error Crítico):** Úsalo SOLO para datos absolutamente esenciales que faltan (ej. Número de factura, Vendedor, Comprador, Moneda, Totales, Incoterm inválido). Sin estos, la declaración de importación es imposible.
        -   **ADVERTENCIA (Problema Menor):** Úsalo para inconsistencias, formatos incorrectos, o datos que son obligatorios pero su ausencia no invalida la transacción por completo (ej. fecha futura, falta de ciudad en la dirección, descripción genérica, un Incoterm FOB sin desglose de fletes). Estos son puntos que un agente de aduanas señalaría para corrección, pero no detendrían el proceso inicialmente.
        -   **CUMPLE:** El dato es correcto y está presente.

    **REGLAS DE RESPUESTA:**
    -   Si el documento NO es una factura, responde con un JSON donde 'cumpleNormativa' sea 'false', 'resumenGeneral' indique que el archivo no es una factura válida, y el array 'hallazgos' contenga UN ÚNICO objeto con estado 'NO CUMPLE' y la observación "El archivo no es una factura comercial válida para análisis."
    -   Si SÍ es una factura, procede con el análisis completo y responde ÚNICAMENTE con un objeto JSON que siga la estructura definida en el responseSchema. Sé preciso en tus observaciones y referencias.
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            cumpleNormativa: { type: Type.BOOLEAN },
            resumenGeneral: { type: Type.STRING, description: 'Un resumen de dos frases sobre el resultado de la validación.' },
            hallazgos: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        seccion: { type: Type.STRING, description: 'Sección de la factura (ej. "Información General", "Detalles del Vendedor/Comprador", "Cálculos y Totales").' },
                        verificacion: { type: Type.STRING, description: 'El aspecto que se está verificando (ej. "Datos del Vendedor", "Cálculo de Totales").' },
                        estado: { type: Type.STRING, enum: ['CUMPLE', 'NO CUMPLE', 'ADVERTENCIA'] },
                        observacion: { type: Type.STRING, description: 'Explicación detallada del hallazgo.' },
                        referenciaNorma: { type: Type.STRING, description: 'La referencia específica a la norma DIAN (ej. "Cartilla DIAN, Punto 7c").' },
                        valorEsperado: { type: Type.STRING, description: 'El valor calculado o esperado (solo para validaciones matemáticas).' },
                        valorEnFactura: { type: Type.STRING, description: 'El valor que figura en la factura (solo para validaciones matemáticas).' },
                    },
                    required: ['seccion', 'verificacion', 'estado', 'observacion', 'referenciaNorma']
                }
            }
        },
        required: ['cumpleNormativa', 'resumenGeneral', 'hallazgos']
    };

    const parts: Part[] = [{ text: prompt }];

    if (fileData.type === 'json') {
        parts.push({ text: `--- INICIO DE DATOS DE LA FACTURA A AUDITAR (JSON) ---\n${JSON.stringify(fileData.data, null, 2)}\n--- FIN DE DATOS DE LA FACTURA A AUDITAR ---` });
    } else if (fileData.type === 'text') {
        parts.push({ text: `--- INICIO DE DATOS DE LA FACTURA A AUDITAR (Texto Plano) ---\n${fileData.data}\n--- FIN DE DATOS DE LA FACTURA A AUDITAR ---` });
    } else if (fileData.type === 'image' || fileData.type === 'pdf') {
        const base64Data = (fileData.data as string).split(',')[1];
        parts.push({
            inlineData: {
                mimeType: fileData.mimeType!,
                data: base64Data
            }
        });
    }

    try {
        const response = await ai.models.generateContent({
            model,
            contents: [{ parts }],
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });
        const result = JSON.parse(response.text) as ValidationResponse;
        return result;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to process request with Gemini API.");
    }
}
