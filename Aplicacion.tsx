
import React, { useState, useEffect, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import CargadorDeFacturas from './components/CargadorDeFacturas';
import PanelDeResumen from './components/PanelDeResumen';
import ListaDeResultados from './components/ListaDeResultados';
import ModalDetalleResultado from './components/ModalDetalleResultado';
import InterruptorTema from './components/InterruptorTema';
import { validateInvoice } from './services/geminiService';
import type { ResultItem, FileData, Stats } from './types';

const Aplicacion: React.FC = () => {
    const [results, setResults] = useState<ResultItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const [selectedResult, setSelectedResult] = useState<ResultItem | null>(null);

    useEffect(() => {
        const root = window.document.documentElement;
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
        setTheme(initialTheme);
    }, []);

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove(theme === 'dark' ? 'light' : 'dark');
        root.classList.add(theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
    };

    const handleFilesProcess = async (filesData: FileData[]) => {
        setIsLoading(true);
        setError(null);

        // Procesa los archivos secuencialmente para evitar contaminación de contexto
        for (const fileData of filesData) {
            try {
                const validationResponse = await validateInvoice(fileData);
                setResults(prevResults => [
                    ...prevResults,
                    {
                        id: uuidv4(),
                        fileName: fileData.name,
                        ...validationResponse
                    }
                ]);
            } catch (err) {
                console.error(`Error processing file ${fileData.name}:`, err);
                setResults(prevResults => [
                    ...prevResults,
                    {
                        id: uuidv4(),
                        fileName: fileData.name,
                        cumpleNormativa: false,
                        resumenGeneral: "Error en el procesamiento. No se pudo analizar esta factura.",
                        hallazgos: []
                    }
                ]);
            }
        }
        setIsLoading(false);
    };

    const handleViewDetails = (resultId: string) => {
        const result = results.find(r => r.id === resultId);
        if (result) {
            setSelectedResult(result);
        }
    };
    
    const handleCloseModal = () => {
        setSelectedResult(null);
    };

    const summaryStats = useMemo<Stats>(() => {
        const total = results.length;
        let cumplen = 0;
        let conNovedad = 0;

        results.forEach(r => {
            const hasError = r.hallazgos.some(h => h.estado === 'NO CUMPLE');
            const hasWarning = r.hallazgos.some(h => h.estado === 'ADVERTENCIA');
            
            if (r.resumenGeneral.includes("Error en el procesamiento")) {
                conNovedad++;
            } else if (hasError || hasWarning) {
                conNovedad++;
            } else {
                cumplen++;
            }
        });
        
        return { total, cumplen, conNovedad };
    }, [results]);
    
    return (
        <div className="min-h-screen p-4 sm:p-6 lg:p-8 bg-background text-text-primary">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-6 sm:mb-10">
                    <div className="flex items-center">
                         <svg width="40" height="40" viewBox="0 0 100 50" fill="none" xmlns="http://www.w3.org/2000/svg" className="inline-block mr-3 text-primary-500">
                            <path d="M0 49.0732H16.4878L24.7317 24.5366L16.4878 0H0L8.2439 24.5366L0 49.0732Z" fill="currentColor"/>
                            <path d="M33.4146 49.0732H49.9024V0H33.4146V49.0732Z" fill="currentColor"/>
                            <path d="M58.0488 49.0732H74.5366L66.2927 24.5366L74.5366 0H58.0488L49.8049 24.5366L58.0488 49.0732Z" fill="currentColor"/>
                            <path d="M100 0H83.5122L75.2683 24.5366L83.5122 49.0732H100V0Z" fill="currentColor"/>
                        </svg>
                         <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
                           Auditor de Facturas IA
                        </h1>
                    </div>
                    <InterruptorTema theme={theme} toggleTheme={toggleTheme} />
                </header>

                <main className="space-y-8">
                    {results.length > 0 && <PanelDeResumen stats={summaryStats} />}

                    <div className="bg-card-background border border-border-color rounded-xl p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-text-primary mb-2">Analizar Nuevas Facturas</h2>
                        <p className="text-text-secondary mb-4">Arrastra y suelta múltiples facturas (PDF, PNG, JPG, JSON). Serán analizadas y añadidas a la lista de abajo.</p>
                        <CargadorDeFacturas onFilesProcess={handleFilesProcess} isLoading={isLoading} />
                    </div>
                    
                    {error && <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">{error}</div>}

                    <ListaDeResultados results={results} onViewDetails={handleViewDetails} />
                </main>
            </div>
            
            {selectedResult && (
                <ModalDetalleResultado result={selectedResult} onClose={handleCloseModal} />
            )}
        </div>
    );
};

export default Aplicacion;
