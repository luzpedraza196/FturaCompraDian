
export interface FileData {
    data: object | string;
    type: 'json' | 'image' | 'pdf' | 'text';
    name: string;
    mimeType?: string;
}

export interface Finding {
    seccion: string;
    verificacion: string;
    estado: 'CUMPLE' | 'NO CUMPLE' | 'ADVERTENCIA';
    observacion: string;
    referenciaNorma: string;
    valorEsperado?: string;
    valorEnFactura?: string;
}

export interface ValidationResponse {
    cumpleNormativa: boolean;
    resumenGeneral: string;
    hallazgos: Finding[];
}

export interface ResultItem extends ValidationResponse {
    id: string;
    fileName: string;
}

export interface Stats {
    total: number;
    cumplen: number;
    conNovedad: number;
}
