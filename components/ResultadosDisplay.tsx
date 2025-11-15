// Fix: Import `useMemo` from `react` to resolve the error.
import React, { useMemo } from 'react';
import type { ValidationResponse, Finding } from '../types';

const CheckCircleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const XCircleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const WarningIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
);

const StatusBadge: React.FC<{ status: Finding['estado'] }> = ({ status }) => {
    const baseClasses = "px-3 py-1 text-xs font-bold rounded-full inline-block";
    if (status === 'CUMPLE') {
        return <span className={`${baseClasses} bg-primary-500/10 text-primary-500`}>CUMPLE</span>;
    }
    if (status === 'NO CUMPLE') {
        return <span className={`${baseClasses} bg-red-500/10 text-red-400`}>NO CUMPLE</span>;
    }
    return <span className={`${baseClasses} bg-yellow-500/10 text-yellow-400`}>ADVERTENCIA</span>;
};

const ResultadosDisplay: React.FC<{ result: ValidationResponse }> = ({ result }) => {
    const groupedFindings = (result.hallazgos || []).reduce((acc, finding) => {
        const section = finding.seccion || 'General';
        if (!acc[section]) acc[section] = [];
        acc[section].push(finding);
        return acc;
    }, {} as Record<string, Finding[]>);

    const summaryStatus = useMemo(() => {
        if (result.resumenGeneral.startsWith('Error')) return 'error';
        const hasError = result.hallazgos.some(h => h.estado === 'NO CUMPLE');
        if (hasError) return 'error';
        const hasWarning = result.hallazgos.some(h => h.estado === 'ADVERTENCIA');
        if (hasWarning) return 'warning';
        return 'success';
    }, [result.hallazgos, result.resumenGeneral]);


    return (
        <div className="space-y-6">
             <div className={`p-4 rounded-lg flex items-start space-x-4 border ${
                summaryStatus === 'success' ? 'bg-green-500/10 border-green-500/30' : 
                summaryStatus === 'error' ? 'bg-red-500/10 border-red-500/30' : 
                'bg-yellow-500/10 border-yellow-500/30'
            }`}>
                <div className="flex-shrink-0 mt-1">
                    {summaryStatus === 'success' && <CheckCircleIcon />}
                    {summaryStatus === 'error' && <XCircleIcon />}
                    {summaryStatus === 'warning' && <WarningIcon />}
                </div>
                <div className="flex-grow">
                    <h3 className={`text-lg font-bold ${
                        summaryStatus === 'success' ? 'text-green-400' : 
                        summaryStatus === 'error' ? 'text-red-400' : 
                        'text-yellow-400'
                    }`}>
                        {summaryStatus === 'success' ? 'Análisis Conforme' : summaryStatus === 'error' ? 'Análisis con Errores Críticos' : 'Análisis con Advertencias'}
                    </h3>
                    <p className="text-text-secondary">{result.resumenGeneral}</p>
                </div>
            </div>

            <div className="space-y-6">
                <h4 className="text-xl font-semibold text-text-primary">Hallazgos Detallados</h4>
                {Object.keys(groupedFindings).length > 0 ? Object.entries(groupedFindings).map(([section, findings]) => (
                    <div key={section}>
                        <h5 className="text-lg font-semibold text-primary-400 mb-3 border-b-2 border-border-color pb-2">{section}</h5>
                        <div className="space-y-4">
                            {findings.map((finding, index) => (
                               <div key={index} className="p-4 bg-card-background rounded-lg border border-border-color">
                                    <div className="flex justify-between items-start">
                                        <span className="font-semibold text-text-primary">{finding.verificacion}</span>
                                        <StatusBadge status={finding.estado} />
                                    </div>
                                    <p className="mt-2 text-sm text-text-secondary">{finding.observacion}</p>
                                    {(finding.valorEnFactura || finding.valorEsperado) && (
                                        <div className="mt-2 text-xs p-2 bg-background rounded">
                                            <span className="font-semibold text-text-secondary/80">Valor en Factura:</span> {finding.valorEnFactura || 'N/A'}
                                            <span className="mx-2 text-border-color">|</span>
                                            <span className="font-semibold text-text-secondary/80">Valor Esperado:</span> {finding.valorEsperado || 'N/A'}
                                        </div>
                                    )}
                                    <p className="mt-3 text-xs text-text-secondary/60 font-mono">
                                        Referencia: {finding.referenciaNorma}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )) : (
                    <div className="text-center py-6 text-text-secondary">
                        <p>No se encontraron hallazgos específicos.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ResultadosDisplay;