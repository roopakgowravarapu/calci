import React from 'react';
import { Banknote, Calculator, FileText, Settings2 } from 'lucide-react';
import { ActiveTab } from '../types';

interface BottomNavigationProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  hasPendingUpdate?: boolean;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onChangeTab,
  hasPendingUpdate = false,
}) => {
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'cash',
      label: 'Cash',
      icon: <Banknote className="w-5 h-5" strokeWidth={activeTab === 'cash' ? 2.2 : 1.7} />,
    },
    {
      id: 'calc',
      label: 'Calculator',
      icon: <Calculator className="w-5 h-5" strokeWidth={activeTab === 'calc' ? 2.2 : 1.7} />,
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: <FileText className="w-5 h-5" strokeWidth={activeTab === 'notes' ? 2.2 : 1.7} />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings2 className="w-5 h-5" strokeWidth={activeTab === 'settings' ? 2.2 : 1.7} />,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-navy/95 backdrop-blur-md border-t border-lightGray dark:border-navy-light pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      role="navigation"
      aria-label="Main Navigation"
    >
      <div className="max-w-md mx-auto grid grid-cols-4 h-14">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive
                  ? 'text-teal dark:text-teal-light font-semibold'
                  : 'text-gray-500 dark:text-gray-400 hover:text-darkText dark:hover:text-gray-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-8 h-0.5 bg-teal rounded-full" />
              )}
              <div className="relative">
                {tab.icon}
                {tab.id === 'settings' && hasPendingUpdate && (
                  <span
                    className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-teal ring-2 ring-white dark:ring-navy"
                    aria-label="Update available"
                  />
                )}
              </div>
              <span className="text-[11px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

