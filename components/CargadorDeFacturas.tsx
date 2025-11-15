
import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone-esm';
import type { FileData } from '../types';

interface CargadorDeFacturasProps {
    onFilesProcess: (data: FileData[]) => void;
    isLoading: boolean;
}

const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-4-4V7a4 4 0 014-4h10a4 4 0 014 4v5a4 4 0 01-4 4h-2m-6-4l4 4m0 0l4-4m-4 4V4" />
    </svg>
);

const CargadorDeFacturas: React.FC<CargadorDeFacturasProps> = ({ onFilesProcess, isLoading }) => {
    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length === 0) {
            return;
        }

        const filesDataPromises = acceptedFiles.map(file => {
            return new Promise<FileData>((resolve, reject) => {
                const reader = new FileReader();
                reader.onabort = () => reject(new Error('Lectura del archivo abortada.'));
                reader.onerror = () => reject(new Error('Error al leer el archivo.'));

                const fileType = file.type;

                if (fileType === 'application/json') {
                    reader.onload = () => {
                        try {
                            const fileContent = reader.result as string;
                            const jsonData = JSON.parse(fileContent);
                            resolve({ data: jsonData, type: 'json', name: file.name });
                        } catch (e) {
                            reject(new Error('Error al procesar el archivo JSON.'));
                        }
                    };
                    reader.readAsText(file);
                } else if (fileType === 'text/plain') {
                    reader.onload = () => {
                        const fileContent = reader.result as string;
                        resolve({ data: fileContent, type: 'text', name: file.name });
                    };
                    reader.readAsText(file);
                } else if (fileType.startsWith('image/') || fileType === 'application/pdf') {
                    reader.onload = () => {
                        const dataUrl = reader.result as string;
                        resolve({ data: dataUrl, type: fileType.startsWith('image/') ? 'image' : 'pdf', name: file.name, mimeType: file.type });
                    };
                    reader.readAsDataURL(file);
                } else {
                    reject(new Error(`Tipo de archivo no soportado: ${file.name}`));
                }
            });
        });

        Promise.all(filesDataPromises)
            .then(onFilesProcess)
            .catch(error => {
                console.error(error);
            });

    }, [onFilesProcess]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 
            'application/json': ['.json'], 'text/plain': ['.txt'], 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'application/pdf': ['.pdf'],
        },
        multiple: true,
        disabled: isLoading
    });

    return (
        <div>
            <div
                {...getRootProps()}
                className={`relative flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors
                ${isDragActive ? 'border-primary-500 bg-primary-500/10' : 'border-border-color hover:border-primary-400'}
                ${isLoading ? 'cursor-not-allowed opacity-60' : ''}`}
            >
                {isLoading && (
                     <div className="absolute inset-0 bg-card-background/70 flex flex-col items-center justify-center z-10">
                        <div className="flex items-center space-x-2">
                           <div className="w-3 h-3 rounded-full bg-primary-500 animate-bounce" style={{animationDelay: '-0.3s'}}></div>
                           <div className="w-3 h-3 rounded-full bg-primary-500 animate-bounce" style={{animationDelay: '-0.15s'}}></div>
                           <div className="w-3 h-3 rounded-full bg-primary-500 animate-bounce"></div>
                        </div>
                        <p className="mt-4 text-text-secondary">Procesando facturas...</p>
                    </div>
                )}
                <input {...getInputProps()} />
                <UploadIcon />
                <p className="mt-4 text-center text-text-secondary">
                    {isDragActive ? 'Suelta las facturas aquí...' : 'Arrastra tus archivos o haz clic para seleccionar'}
                </p>
                <p className="text-xs text-text-secondary/70 mt-1">Soporta PDF, PNG, JPG, JSON, TXT</p>
            </div>
        </div>
    );
};

export default CargadorDeFacturas;
