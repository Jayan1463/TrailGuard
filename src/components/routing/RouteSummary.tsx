import React, { useState } from 'react';
import {
  Clock,
  Navigation,
  Compass,
  Zap,
  Download,
  BookmarkPlus,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  Footprints,
  MapPin,
  FileCode,
} from 'lucide-react';
import { RouteResult } from '../../types/trail';
import { generateGeoJSON, generateGPX, downloadFile } from '../../services/export/routeExport';

interface RouteSummaryProps {
  routeResult: RouteResult;
  onSaveRoute: (customName?: string) => void;
}

export const RouteSummary: React.FC<RouteSummaryProps> = ({ routeResult, onSaveRoute }) => {
  const [showWaypoints, setShowWaypoints] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [customRouteName, setCustomRouteName] = useState('');
  const [savedSuccessMessage, setSavedSuccessMessage] = useState(false);

  const startNode = routeResult.pathNodes[0];
  const destNode = routeResult.pathNodes[routeResult.pathNodes.length - 1];

  const handleExportGeoJSON = () => {
    const defaultName = `TRAILGUARD_${startNode?.id}_to_${destNode?.id}_route`;
    const jsonString = generateGeoJSON(routeResult, customRouteName || defaultName);
    downloadFile(`${defaultName}.geojson`, jsonString, 'application/geo+json');
  };

  const handleExportGPX = () => {
    const defaultName = `TRAILGUARD_${startNode?.id}_to_${destNode?.id}_route`;
    const gpxString = generateGPX(routeResult, customRouteName || defaultName);
    downloadFile(`${defaultName}.gpx`, gpxString, 'application/gpx+xml');
  };

  const handleTriggerSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRoute(customRouteName || undefined);
    setIsSaving(false);
    setCustomRouteName('');
    setSavedSuccessMessage(true);
    setTimeout(() => setSavedSuccessMessage(false), 3000);
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 space-y-4 animate-fadeIn">
      {/* Route Status Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Optimal Trekking Route
            </h3>
            <p className="text-xs text-slate-500 font-mono">
              Via {routeResult.algorithm} Algorithm
            </p>
          </div>
        </div>

        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
          Connected Trails
        </span>
      </div>

      {/* Primary Key Metrics Grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* Total Distance */}
        <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200">
          <div className="flex items-center space-x-1.5 text-slate-500 font-medium mb-1">
            <Compass className="w-3.5 h-3.5 text-forest-700" />
            <span>Total Distance</span>
          </div>
          <div className="text-base font-bold text-slate-900 font-mono">
            {routeResult.totalDistanceKm} <span className="text-xs font-normal">km</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            ({routeResult.totalDistanceMeters.toLocaleString()} metres along trail)
          </p>
        </div>

        {/* Estimated Trekking Duration */}
        <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200">
          <div className="flex items-center space-x-1.5 text-slate-500 font-medium mb-1">
            <Footprints className="w-3.5 h-3.5 text-forest-700" />
            <span>Estimated Duration</span>
          </div>
          <div className="text-base font-bold text-slate-900 font-mono">
            {Math.floor(routeResult.estimatedDurationMinutes / 60) > 0 &&
              `${Math.floor(routeResult.estimatedDurationMinutes / 60)}h `}
            {routeResult.estimatedDurationMinutes % 60}m
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Based on {routeResult.walkingSpeedKmH} km/h base pace
          </p>
        </div>

        {/* Trail Segments Used */}
        <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200">
          <div className="flex items-center space-x-1.5 text-slate-500 font-medium mb-1">
            <Navigation className="w-3.5 h-3.5 text-slate-600" />
            <span>Segments Used</span>
          </div>
          <div className="text-sm font-bold text-slate-900 font-mono">
            {routeResult.pathSegments.length} Segments
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {routeResult.pathNodes.length} nodes ({routeResult.pathNodes.length - 2} intermediate)
          </p>
        </div>

        {/* Computation Benchmark */}
        <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200">
          <div className="flex items-center space-x-1.5 text-slate-500 font-medium mb-1">
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            <span>Computation Time</span>
          </div>
          <div className="text-sm font-bold text-slate-900 font-mono">
            {routeResult.statistics.executionTimeMs} <span className="text-xs font-normal">ms</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {routeResult.statistics.nodesEvaluated} graph nodes evaluated
          </p>
        </div>
      </div>

      {/* Walk Speed Disclaimer */}
      <div className="p-2 bg-emerald-50/60 border border-emerald-200/60 rounded text-[11px] text-emerald-950 flex items-start space-x-1.5">
        <Info className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0 mt-0.5" />
        <p className="leading-tight">
          <strong>Estimate Notice:</strong> Duration is an estimate based on flat walking speed ({routeResult.walkingSpeedKmH} km/h).
          Elevation gain, pack weight, weather, and technical terrain will alter physical trekking time.
        </p>
      </div>

      {/* Demonstration Data Notice */}
      <div className="p-2 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 leading-tight">
        <strong>Data Scope:</strong> Calculated strictly over approved open trails in the Silverpine demonstration area. Closed and restricted trails were excluded.
      </div>

      {/* Waypoints & Trail Breakdown Toggle */}
      <div className="border border-slate-200 rounded-md overflow-hidden">
        <button
          onClick={() => setShowWaypoints(!showWaypoints)}
          className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-800 transition-colors"
        >
          <span className="flex items-center space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-forest-700" />
            <span>Trail Segments & Waypoints ({routeResult.steps.length})</span>
          </span>
          {showWaypoints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showWaypoints && (
          <div className="p-3 bg-white divide-y divide-slate-100 max-h-56 overflow-y-auto text-xs">
            {routeResult.steps.map((step, idx) => (
              <div key={step.segmentId + idx} className="py-2 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between font-medium text-slate-900">
                  <span className="text-slate-700">
                    {idx + 1}. {step.segmentName}
                  </span>
                  <span className="font-mono text-slate-600 text-[11px]">
                    {step.distanceMeters} m
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {step.fromNode.name} → {step.toNode.name}
                  </span>
                  <span className="capitalize px-1.5 py-0.2 rounded bg-slate-100 font-mono text-[10px]">
                    {step.difficulty}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save Route Action */}
      {isSaving ? (
        <form onSubmit={handleTriggerSave} className="p-3 bg-slate-50 rounded-md border border-slate-200 space-y-2 text-xs">
          <label className="block font-semibold text-slate-700">
            Route Name for Local Storage
          </label>
          <input
            type="text"
            value={customRouteName}
            onChange={(e) => setCustomRouteName(e.target.value)}
            placeholder={`${startNode?.name} to ${destNode?.name}`}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-forest-700 focus:outline-none"
            autoFocus
          />
          <div className="flex space-x-2 justify-end pt-1">
            <button
              type="button"
              onClick={() => setIsSaving(false)}
              className="px-2.5 py-1 text-slate-600 hover:text-slate-800 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-forest-800 hover:bg-forest-900 text-white rounded text-xs font-semibold"
            >
              Confirm Save
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          {savedSuccessMessage && (
            <div className="p-2 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200 flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Route saved to local browser storage successfully!</span>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsSaving(true)}
              className="flex-1 inline-flex items-center justify-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-medium transition-colors"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Save Route</span>
            </button>

            <button
              onClick={handleExportGeoJSON}
              className="inline-flex items-center justify-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-md text-xs font-medium transition-colors"
              title="Export as RFC 7946 GeoJSON"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>GeoJSON</span>
            </button>

            <button
              onClick={handleExportGPX}
              className="inline-flex items-center justify-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-md text-xs font-medium transition-colors"
              title="Export as GPX 1.1 XML"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>GPX</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
