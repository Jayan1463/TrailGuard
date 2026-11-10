import React from 'react';
import {
  ArrowUpDown,
  Search,
  RotateCcw,
  AlertCircle,
  HelpCircle,
  Sliders,
  MapPin,
  Compass,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { TrailNode, RoutingAlgorithm, RouteResult } from '../../types/trail';
import { RouteSummary } from './RouteSummary';

interface RoutePlanningPanelProps {
  nodes: TrailNode[];
  startNodeId: string;
  destinationNodeId: string;
  algorithm: RoutingAlgorithm;
  walkingSpeedKmH: number;
  routeResult: RouteResult | null;
  validationError: string | null;
  isCalculating: boolean;
  onSelectStartNode: (id: string) => void;
  onSelectDestinationNode: (id: string) => void;
  onSwapNodes: () => void;
  onSelectAlgorithm: (algo: RoutingAlgorithm) => void;
  onChangeWalkingSpeed: (speed: number) => void;
  onCalculateRoute: () => void;
  onClearRoute: () => void;
  onSaveRoute: (customName?: string) => void;
  onSelectPresetScenario: (startId: string, destId: string) => void;
}

export const RoutePlanningPanel: React.FC<RoutePlanningPanelProps> = ({
  nodes,
  startNodeId,
  destinationNodeId,
  algorithm,
  walkingSpeedKmH,
  routeResult,
  validationError,
  isCalculating,
  onSelectStartNode,
  onSelectDestinationNode,
  onSwapNodes,
  onSelectAlgorithm,
  onChangeWalkingSpeed,
  onCalculateRoute,
  onClearRoute,
  onSaveRoute,
  onSelectPresetScenario,
}) => {
  const isSameNode = Boolean(startNodeId && destinationNodeId && startNodeId === destinationNodeId);

  return (
    <div className="w-full lg:w-96 flex-shrink-0 bg-white border-r border-slate-200 flex flex-col h-full overflow-y-auto">
      {/* Panel Top Heading */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/70">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center space-x-2">
          <Compass className="w-4 h-4 text-forest-800" />
          <span>Route Planning Controls</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Select connected trail nodes to compute shortest suitable path.
        </p>
      </div>

      <div className="p-4 space-y-5 flex-1">
        {/* Preset Benchmark Scenarios */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Benchmark Test Scenarios</span>
            <span className="text-[10px] text-emerald-700 font-mono font-medium">Quick Load</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button
              onClick={() => onSelectPresetScenario('N-01', 'N-05')}
              className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-200 text-left transition-colors truncate"
              title="Pine Valley to Eagle Rock"
            >
              Valley → Eagle Rock
            </button>
            <button
              onClick={() => onSelectPresetScenario('N-02', 'N-08')}
              className="px-2 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded border border-amber-200 text-left transition-colors truncate"
              title="Bypass Closed Trail S-07"
            >
              Rockfall Detour
            </button>
            <button
              onClick={() => onSelectPresetScenario('N-07', 'N-10')}
              className="px-2 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 rounded border border-sky-200 text-left transition-colors truncate"
              title="Bypass Restricted Trail S-14"
            >
              Avalanche Bypass
            </button>
            <button
              onClick={() => onSelectPresetScenario('N-01', 'N-18')}
              className="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-900 rounded border border-rose-200 text-left transition-colors truncate"
              title="Sentinel Crag (Isolated Destination)"
            >
              Unreachable Node
            </button>
          </div>
        </div>

        {/* Start & Destination Selectors */}
        <div className="space-y-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
          {/* Start Point */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="start-node-select" className="text-xs font-semibold text-slate-700 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-forest-700 inline-block"></span>
                <span>Starting Point</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">Pin A</span>
            </div>
            <select
              id="start-node-select"
              value={startNodeId}
              onChange={(e) => onSelectStartNode(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-800 focus:ring-1 focus:ring-forest-700 focus:border-forest-700"
            >
              <option value="" disabled>Select Starting Point...</option>
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  [{node.id}] {node.name} ({node.type} • {node.elevationMeters ? `${node.elevationMeters}m` : ''})
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center -my-1">
            <button
              onClick={onSwapNodes}
              disabled={!startNodeId || !destinationNodeId}
              className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 disabled:text-slate-300 rounded-full border border-slate-300 shadow-xs transition-colors"
              title="Swap Start and Destination"
              aria-label="Swap Start and Destination"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Destination Point */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="dest-node-select" className="text-xs font-semibold text-slate-700 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block"></span>
                <span>Destination</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">Pin B</span>
            </div>
            <select
              id="dest-node-select"
              value={destinationNodeId}
              onChange={(e) => onSelectDestinationNode(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-800 focus:ring-1 focus:ring-forest-700 focus:border-forest-700"
            >
              <option value="" disabled>Select Destination...</option>
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  [{node.id}] {node.name} ({node.type} • {node.elevationMeters ? `${node.elevationMeters}m` : ''})
                </option>
              ))}
            </select>
          </div>

          {/* Validation Warning for Identical Nodes */}
          {isSameNode && (
            <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-800 text-xs flex items-start space-x-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>Starting point and destination cannot be the same node. Please choose different locations.</span>
            </div>
          )}
        </div>

        {/* Algorithm Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 block">
            Pathfinding Algorithm
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectAlgorithm('A*')}
              className={`p-2.5 text-left rounded-md border text-xs transition-all ${
                algorithm === 'A*'
                  ? 'bg-forest-50 border-forest-700 text-forest-950 font-semibold ring-1 ring-forest-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>A* Search</span>
                {algorithm === 'A*' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-forest-700"></span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-normal mt-0.5">
                Heuristic-guided (Haversine great-circle)
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectAlgorithm('Dijkstra')}
              className={`p-2.5 text-left rounded-md border text-xs transition-all ${
                algorithm === 'Dijkstra'
                  ? 'bg-forest-50 border-forest-700 text-forest-950 font-semibold ring-1 ring-forest-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>Dijkstra</span>
                {algorithm === 'Dijkstra' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-forest-700"></span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-normal mt-0.5">
                Uniform-cost exploration (Reference)
              </p>
            </button>
          </div>
        </div>

        {/* Configurable Walking Speed */}
        <div className="space-y-1 bg-slate-50 p-2.5 rounded-md border border-slate-200">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Base Walking Pace:</span>
            <span className="font-mono font-bold text-forest-900">{walkingSpeedKmH.toFixed(1)} km/h</span>
          </div>
          <div className="flex items-center space-x-1.5 pt-1">
            {[3.0, 4.0, 5.0].map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onChangeWalkingSpeed(speed)}
                className={`flex-1 py-1 text-[11px] rounded border font-medium transition-colors ${
                  walkingSpeedKmH === speed
                    ? 'bg-forest-800 text-white border-forest-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {speed === 3.0 ? '3.0 (Leisure)' : speed === 4.0 ? '4.0 (Moderate)' : '5.0 (Brisk)'}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons: Find Shortest Route & Clear */}
        <div className="flex items-center space-x-2 pt-1">
          <button
            onClick={onCalculateRoute}
            disabled={!startNodeId || !destinationNodeId || isSameNode || isCalculating}
            className="flex-1 py-2.5 px-4 bg-forest-800 hover:bg-forest-900 disabled:bg-slate-300 text-white disabled:text-slate-500 font-semibold text-xs rounded-md shadow-xs transition-colors flex items-center justify-center space-x-2"
          >
            {isCalculating ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Calculating Route...</span>
              </>
            ) : (
              <>
                <Search className="w-3.5 h-3.5" />
                <span>Find Shortest Route</span>
              </>
            )}
          </button>

          <button
            onClick={onClearRoute}
            disabled={!routeResult && !startNodeId && !destinationNodeId}
            className="py-2.5 px-3 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-300 font-medium text-xs rounded-md shadow-xs transition-colors flex items-center justify-center space-x-1"
            title="Clear Route and Selection"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>

        {/* Validation or Error Alert */}
        {validationError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-xs text-rose-800 space-y-1 animate-fadeIn">
            <div className="flex items-center space-x-1.5 font-bold text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>Routing Notice</span>
            </div>
            <p className="text-rose-700 leading-relaxed">{validationError}</p>
          </div>
        )}

        {/* Empty State when no route calculated yet */}
        {!routeResult && !validationError && (
          <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-md text-center text-xs text-slate-500 space-y-1">
            <Compass className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="font-medium text-slate-600">No Route Planned</p>
            <p className="text-[11px]">
              Select a start point and destination, or click one of the quick test scenarios above.
            </p>
          </div>
        )}

        {/* Route Summary Section */}
        {routeResult && routeResult.success && (
          <RouteSummary
            routeResult={routeResult}
            onSaveRoute={onSaveRoute}
          />
        )}
      </div>
    </div>
  );
};
