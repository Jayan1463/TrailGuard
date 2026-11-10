import React from 'react';
import { X, Database, AlertTriangle, ShieldCheck, MapPin, Compass } from 'lucide-react';
import { SAMPLE_TRAIL_NETWORK } from '../../data/sampleTrailData';

interface DatasetInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DatasetInfoModal: React.FC<DatasetInfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const openCount = SAMPLE_TRAIL_NETWORK.segments.filter((s) => s.status === 'open').length;
  const closedCount = SAMPLE_TRAIL_NETWORK.segments.filter((s) => s.status === 'closed').length;
  const restrictedCount = SAMPLE_TRAIL_NETWORK.segments.filter((s) => s.status === 'restricted').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold tracking-wide">
              Trail Network Dataset & Topology
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-md"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-700">
          {/* Fictional Data Notice */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-amber-900 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-xs uppercase tracking-wider text-amber-800">
                Demonstration Dataset Notice
              </p>
              <p className="mt-0.5 text-xs text-amber-900 leading-relaxed">
                {SAMPLE_TRAIL_NETWORK.disclaimer}
                This synthetic topological model is designed exclusively for testing graph-based routing,
                heuristic admissibility, and safety exclusion rules. Never use fictional trails for physical navigation.
              </p>
            </div>
          </div>

          {/* Dataset Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-center">
              <span className="block text-2xl font-bold text-slate-900 font-mono">
                {SAMPLE_TRAIL_NETWORK.nodes.length}
              </span>
              <span className="text-xs text-slate-500 font-medium">Trail Nodes</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-center">
              <span className="block text-2xl font-bold text-slate-900 font-mono">
                {SAMPLE_TRAIL_NETWORK.segments.length}
              </span>
              <span className="text-xs text-slate-500 font-medium">Total Segments</span>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-center">
              <span className="block text-2xl font-bold text-emerald-700 font-mono">
                {openCount}
              </span>
              <span className="text-xs text-emerald-800 font-medium">Open Segments</span>
            </div>
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-center">
              <span className="block text-2xl font-bold text-rose-700 font-mono">
                {closedCount + restrictedCount}
              </span>
              <span className="text-xs text-rose-800 font-medium">Closed / Restricted</span>
            </div>
          </div>

          {/* Active Restrictions & Closures */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Excluded Trail Segments (Safety Inadmissibility)
            </h3>
            <div className="space-y-2">
              {SAMPLE_TRAIL_NETWORK.segments
                .filter((s) => s.status !== 'open')
                .map((s) => (
                  <div
                    key={s.id}
                    className={`p-2.5 rounded border text-xs ${
                      s.status === 'closed'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        [{s.id}] {s.name} ({s.distanceMeters}m)
                      </span>
                      <span className="uppercase text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-white/70">
                        {s.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {s.statusReason || 'Inaccessible segment.'}
                    </p>
                  </div>
                ))}
            </div>
          </div>

          {/* Key Graph Test Scenarios */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Topological Benchmark Scenarios
            </h3>
            <ul className="text-xs space-y-1.5 text-slate-600 list-disc list-inside">
              <li>
                <strong className="text-slate-800">Alternative Paths:</strong> Multiple routes connect Pine Valley (N-01) and Granite Peak (N-10).
              </li>
              <li>
                <strong className="text-slate-800">Rockfall Detour:</strong> Whispering Creek (N-02) to Highland Ridge (N-08) bypasses closed S-07 via Lower Falls.
              </li>
              <li>
                <strong className="text-slate-800">Avalanche Exclusion:</strong> Access to Granite Peak (N-10) bypasses restricted S-14 via North Saddle (N-11).
              </li>
              <li>
                <strong className="text-slate-800">Isolated Destination:</strong> Sentinel Crag (N-18) is unreachable from the main trail network.
              </li>
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-md transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
