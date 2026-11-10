import React from 'react';
import {
  X,
  BookmarkCheck,
  Trash2,
  Navigation,
  Download,
  Calendar,
  Compass,
  MapPin,
  Clock,
} from 'lucide-react';
import { SavedRoute, RouteResult } from '../../types/trail';
import { downloadFile } from '../../services/export/routeExport';

interface SavedRoutesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedRoutes: SavedRoute[];
  onLoadRoute: (savedRoute: SavedRoute) => void;
  onDeleteRoute: (id: string) => void;
  onClearAll: () => void;
}

export const SavedRoutesModal: React.FC<SavedRoutesModalProps> = ({
  isOpen,
  onClose,
  savedRoutes,
  onLoadRoute,
  onDeleteRoute,
  onClearAll,
}) => {
  if (!isOpen) return null;

  const handleExportSavedGeoJSON = (route: SavedRoute) => {
    const geoJsonCoordinates = route.routeCoordinates.map(([lat, lng]) => [lng, lat]);
    const geoJson = {
      type: 'FeatureCollection',
      metadata: {
        generator: 'TRAILGUARD Intelligent Trekking Route Intelligence System',
        exportedFrom: 'Saved Routes Store',
        exportedAt: new Date().toISOString(),
      },
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: geoJsonCoordinates,
          },
          properties: {
            id: route.id,
            name: route.name,
            startNodeId: route.startNodeId,
            startNodeName: route.startNodeName,
            destinationNodeId: route.destinationNodeId,
            destinationNodeName: route.destinationNodeName,
            totalDistanceKm: route.totalDistanceKm,
            totalDistanceMeters: route.totalDistanceMeters,
            algorithm: route.algorithm,
            createdAt: route.createdAt,
          },
        },
      ],
    };
    downloadFile(
      `${route.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.geojson`,
      JSON.stringify(geoJson, null, 2),
      'application/geo+json'
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BookmarkCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold tracking-wide">
              Saved Trekking Routes ({savedRoutes.length})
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

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {savedRoutes.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <BookmarkCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-700">No Saved Routes Yet</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                After calculating a trekking route, click "Save Route" to store it locally for offline retrieval.
              </p>
            </div>
          ) : (
            savedRoutes.map((route) => {
              const formattedDate = new Date(route.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={route.id}
                  className="p-4 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-lg transition-all space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{route.name}</h4>
                      <div className="flex items-center space-x-2 text-slate-500 text-[11px] mt-0.5">
                        <span className="flex items-center space-x-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>
                            {route.startNodeName} → {route.destinationNodeName}
                          </span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{formattedDate}</span>
                        </span>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-200/80 text-slate-700">
                      {route.algorithm}
                    </span>
                  </div>

                  <div className="flex items-center space-x-4 text-slate-700 font-medium">
                    <span className="flex items-center space-x-1">
                      <Compass className="w-3.5 h-3.5 text-forest-700" />
                      <span>{route.totalDistanceKm} km ({route.totalDistanceMeters} m)</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{route.estimatedDurationMinutes} mins</span>
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      {route.stepsCount} segments
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          onLoadRoute(route);
                          onClose();
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-forest-800 hover:bg-forest-900 text-white rounded text-xs font-semibold transition-colors"
                      >
                        <Navigation className="w-3 h-3 text-emerald-300" />
                        <span>Inspect on Map</span>
                      </button>

                      <button
                        onClick={() => handleExportSavedGeoJSON(route)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 rounded text-xs font-medium transition-colors"
                        title="Export GeoJSON"
                      >
                        <Download className="w-3 h-3 text-slate-500" />
                        <span>Export GeoJSON</span>
                      </button>
                    </div>

                    <button
                      onClick={() => onDeleteRoute(route.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors rounded"
                      title="Delete saved route"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {savedRoutes.length > 0 ? (
            <button
              onClick={onClearAll}
              className="text-xs text-rose-600 hover:text-rose-800 font-medium"
            >
              Clear All Saved Routes
            </button>
          ) : (
            <div />
          )}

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
