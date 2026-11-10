import React from 'react';
import { Shield, MapPin, Database, BookmarkCheck, Info } from 'lucide-react';

interface HeaderProps {
  savedRoutesCount: number;
  onOpenSavedRoutes: () => void;
  onOpenDatasetInfo: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  savedRoutesCount,
  onOpenSavedRoutes,
  onOpenDatasetInfo,
}) => {
  return (
    <header className="bg-forest-900 border-b border-forest-800 text-white shadow-sm z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center shadow-inner">
              <Shield className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-wider font-sans text-white">
                  TRAILGUARD
                </span>
                <span className="text-xs uppercase font-mono tracking-widest bg-forest-800 border border-forest-700 text-emerald-300 px-2 py-0.5 rounded">
                  Module 1
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium">
                Shortest Suitable Trekking Path Planning
              </p>
            </div>
          </div>

          {/* Module Status & Actions */}
          <div className="flex items-center space-x-3">
            <div className="hidden md:flex items-center space-x-2 bg-forest-950/70 border border-forest-800/80 px-3 py-1.5 rounded-md text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-medium text-emerald-300">Route Planning Module</span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-300">Offline-Ready Core</span>
            </div>

            <button
              onClick={onOpenDatasetInfo}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-forest-800/80 hover:bg-forest-800 border border-forest-700 rounded-md transition-colors"
              title="Inspect Demonstration Trail Dataset"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Trail Dataset</span>
            </button>

            <button
              onClick={onOpenSavedRoutes}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-forest-800/80 hover:bg-forest-800 border border-forest-700 rounded-md transition-colors relative"
              title="View Saved Routes"
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Saved Routes</span>
              {savedRoutesCount > 0 && (
                <span className="ml-1 bg-emerald-500 text-forest-950 font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                  {savedRoutesCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
