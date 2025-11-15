
import React from 'react';
import type { ResultItem } from '../types';
import ResultadosDisplay from './ResultadosDisplay';

interface ModalDetalleResultadoProps {
    result: ResultItem;
    onClose: () => void;
}

const ModalDetalleResultado: React.FC<ModalDetalleResultadoProps> = ({ result, onClose }) => {
    return (
        <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div 
                className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-slate-300 dark:border-slate-700 flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                <div className="sticky top-0 bg-white dark:bg-slate-800 p-4 border-b border-slate-300 dark:border-slate-700 flex justify-between items-center z-10">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        Análisis Detallado:{" "}
                        <span className="text-emerald-500">{result.fileName}</span>
                    </h2>
                    <button className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700" onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-600 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6">
                    <ResultadosDisplay result={result} />
                </div>
            </div>
        </div>
    );
};


export default ModalDetalleResultado;
