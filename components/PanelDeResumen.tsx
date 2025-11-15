
import React from 'react';
import type { Stats } from '../types';

interface PanelDeResumenProps {
    stats: Stats;
}

const CheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
);

const AlertIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
);

const DocumentIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);


const StatCard: React.FC<{ title: string; value: number; icon: React.ReactNode; colorClass: string }> = ({ title, value, icon, colorClass }) => (
    <div className="flex-1 bg-card-background p-4 rounded-lg border border-border-color shadow-sm flex items-center">
        <div className={`p-2 rounded-full mr-4 ${colorClass}`}>
            {icon}
        </div>
        <div>
            <p className="text-sm text-text-secondary">{title}</p>
            <p className="text-2xl font-bold text-text-primary">{value}</p>
        </div>
    </div>
);

const PanelDeResumen: React.FC<PanelDeResumenProps> = ({ stats }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatCard 
                title="Facturas Verificadas" 
                value={stats.total} 
                icon={<DocumentIcon />}
                colorClass="bg-secondary-200 text-secondary-700 dark:bg-secondary-700 dark:text-secondary-200"
            />
            <StatCard 
                title="Facturas que Cumplen" 
                value={stats.cumplen} 
                icon={<CheckIcon />}
                colorClass="bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300"
            />
             <StatCard 
                title="Facturas con Novedad" 
                value={stats.conNovedad} 
                icon={<AlertIcon />}
                colorClass="bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
            />
        </div>
    );
};

export default PanelDeResumen;
