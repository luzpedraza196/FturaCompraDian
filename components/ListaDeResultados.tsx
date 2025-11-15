
import React, { useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { ResultItem } from '../types';
import ResultadosDisplay from './ResultadosDisplay';

const StatusBadge: React.FC<{ result: ResultItem }> = ({ result }) => {
    const baseClasses = "px-3 py-1 text-xs font-bold rounded-full inline-block";
    
    if (result.resumenGeneral.startsWith('Error')) {
         return <span className={`${baseClasses} bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300`}>ERROR</span>;
    }
    const hasError = result.hallazgos.some(h => h.estado === 'NO CUMPLE');
    if (hasError) {
        return <span className={`${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300`}>NO CUMPLE</span>;
    }
    const hasWarning = result.hallazgos.some(h => h.estado === 'ADVERTENCIA');
    if (hasWarning) {
        return <span className={`${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300`}>ADVERTENCIA</span>;
    }
    return <span className={`${baseClasses} bg-primary-100 text-primary-700 dark:bg-primary-700 dark:text-primary-200`}>CUMPLE</span>;
};


const ListaDeResultados: React.FC<{ results: ResultItem[], onViewDetails: (id: string) => void }> = ({ results, onViewDetails }) => {
    const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);

    const handleDownloadSummary = () => {
        const header = "Nombre del Archivo,Estado General,Resumen\n";
        const csvContent = results.map(r => {
            let status = 'CUMPLE';
            if (r.resumenGeneral.startsWith('Error')) status = 'ERROR';
            else if (r.hallazgos.some(h => h.estado === 'NO CUMPLE')) status = 'NO CUMPLE';
            else if (r.hallazgos.some(h => h.estado === 'ADVERTENCIA')) status = 'ADVERTENCIA';
            
            const sanitizedSummary = `"${r.resumenGeneral.replace(/"/g, '""')}"`;
            return `${r.fileName},${status},${sanitizedSummary}`;
        }).join('\n');

        const blob = new Blob([header + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "resumen_auditoria.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadPdf = async (result: ResultItem) => {
        setGeneratingPdfId(result.id);
        
        const reportContainer = document.createElement('div');
        reportContainer.style.position = 'absolute';
        reportContainer.style.left = '-9999px';
        reportContainer.style.width = '800px'; 
        
        const lightThemeStyles = `
            body { font-family: 'Inter', sans-serif; }
            :root {
                --background: #f1f5f9; --card-background: white; --text-primary: #0f172a; --text-secondary: #64748b; --border-color: #e2e8f0;
                --color-primary-50: #e6fff7; --color-primary-100: #ccfff0; --color-primary-200: #99ffe1; --color-primary-300: #66ffd2; --color-primary-400: #33ffc3; --color-primary-500: #00cc99; --color-primary-600: #00a37a; --color-primary-700: #007a5c; --color-primary-800: #00523d; --color-primary-900: #00291f;
            }
        `;
        
        const contentDivId = `pdf-content-${result.id}`;
        reportContainer.innerHTML = `
            <style>${lightThemeStyles}</style>
            <div class="light bg-background p-8" style="background-color: var(--background); color: var(--text-primary);">
                <h1 class="text-2xl font-bold mb-4" style="color: var(--text-primary);">Reporte de Validación - ${result.fileName}</h1>
                <div id="${contentDivId}"></div>
            </div>`;
        document.body.appendChild(reportContainer);

        const React = await import('react');
        const ReactDOM = await import('react-dom/client');
        const contentRoot = ReactDOM.createRoot(reportContainer.querySelector(`#${contentDivId}`)!);
        contentRoot.render(<ResultadosDisplay result={result} />);
        
        await new Promise(resolve => setTimeout(resolve, 500));

        try {
            const canvas = await html2canvas(reportContainer.querySelector('.p-8') as HTMLElement, { scale: 2, useCORS: true, backgroundColor: '#f1f5f9' });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const ratio = imgWidth / pdfWidth;
            const scaledImgHeight = imgHeight / ratio;
            const pdfHeight = pdf.internal.pageSize.getHeight();
            
            let heightLeft = scaledImgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, scaledImgHeight);
            heightLeft -= pdfHeight;

            while (heightLeft > 0) {
                position = heightLeft - scaledImgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, scaledImgHeight);
                heightLeft -= pdfHeight;
            }
            pdf.save(`reporte_${result.fileName}.pdf`);
        } catch (error) {
            console.error("Error al generar el PDF:", error);
        } finally {
            contentRoot.unmount();
            document.body.removeChild(reportContainer);
            setGeneratingPdfId(null);
        }
    };

    if (results.length === 0) {
        return null;
    }

    return (
        <div className="bg-card-background border border-border-color rounded-xl shadow-sm overflow-hidden">
            <div className="p-6 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-text-primary">Resultados de Auditoría</h2>
                    <p className="text-text-secondary mt-1">Se han analizado {results.length} facturas. Revisa el estado y accede a las acciones.</p>
                </div>
                <button
                    onClick={handleDownloadSummary}
                    className="px-4 py-2 text-sm font-medium rounded-md bg-secondary-600 text-white hover:bg-secondary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background focus:ring-primary-500 transition-colors"
                    >
                    Descargar Resumen (CSV)
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border-color">
                    <thead className="bg-background">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Nombre del Archivo</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Estado</th>
                            <th scope="col" className="relative px-6 py-3">
                                <span className="sr-only">Acciones</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-card-background divide-y divide-border-color">
                        {results.map((result) => (
                            <tr key={result.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary">{result.fileName}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary"><StatusBadge result={result} /></td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                                    <button onClick={() => onViewDetails(result.id)} className="text-primary-500 hover:text-primary-400">Ver Informe</button>
                                     <button
                                        onClick={() => handleDownloadPdf(result)}
                                        disabled={generatingPdfId === result.id}
                                        className="text-primary-500 hover:text-primary-400 disabled:opacity-50 disabled:cursor-wait"
                                    >
                                        {generatingPdfId === result.id ? 'Generando...' : 'Descargar PDF'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ListaDeResultados;
