import React, { useEffect, useState, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L, { LatLngBoundsExpression, LatLngExpression } from 'leaflet';
import {
  MapPin,
  Compass,
  AlertTriangle,
  Layers,
  ZoomIn,
  Maximize2,
  Navigation,
  Eye,
  Tent,
  Home,
  Flag,
} from 'lucide-react';
import { TrailNode, TrailSegment, RouteResult } from '../../types/trail';

// Fix default Leaflet icon paths in bundlers using clean SVG divIcons
function createCustomMarkerIcon(
  type: 'start' | 'dest' | 'junction' | 'campsite' | 'viewpoint' | 'shelter' | 'trailhead',
  label?: string
): L.DivIcon {
  if (type === 'start') {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div style="
          background-color: #15803d;
          color: white;
          width: 34px;
          height: 34px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 4px 10px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        ">
          <div style="transform: rotate(45deg); font-weight: 800; font-size: 13px; font-family: monospace;">A</div>
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -34],
    });
  }

  if (type === 'dest') {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div style="
          background-color: #dc2626;
          color: white;
          width: 34px;
          height: 34px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 4px 10px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        ">
          <div style="transform: rotate(45deg); font-weight: 800; font-size: 13px; font-family: monospace;">B</div>
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -34],
    });
  }

  // Node markers based on type
  let bg = '#334155';
  let glyph = '●';
  if (type === 'trailhead') {
    bg = '#0284c7';
    glyph = '⚑';
  } else if (type === 'viewpoint') {
    bg = '#7c3aed';
    glyph = '▲';
  } else if (type === 'campsite') {
    bg = '#d97706';
    glyph = '⛺';
  } else if (type === 'shelter') {
    bg = '#0d9488';
    glyph = '⌂';
  }

  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div style="
        background-color: ${bg};
        color: white;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 2px 5px rgba(0,0,0,0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: bold;
      ">
        ${glyph}
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

// Controller component to smoothly fit bounds
interface MapBoundsControllerProps {
  bounds: LatLngBoundsExpression | null;
  triggerKey: string | number;
}

const MapBoundsController: React.FC<MapBoundsControllerProps> = ({ bounds, triggerKey }) => {
  const map = useMap();

  useEffect(() => {
    if (bounds) {
      try {
        map.fitBounds(bounds, {
          padding: [50, 50],
          maxZoom: 15,
          animate: true,
          duration: 0.8,
        });
      } catch (err) {
        // Safe fallback
      }
    }
  }, [bounds, triggerKey, map]);

  return null;
};

// Map events handler to detect tile loading problems
const TileStatusHandler: React.FC<{ onError: () => void; onSuccess: () => void }> = ({
  onError,
  onSuccess,
}) => {
  const map = useMap();

  useEffect(() => {
    let errorCount = 0;
    const handleError = () => {
      errorCount++;
      if (errorCount > 3) onError();
    };
    const handleLoad = () => {
      onSuccess();
    };

    map.on('tileerror', handleError);
    map.on('tileload', handleLoad);

    return () => {
      map.off('tileerror', handleError);
      map.off('tileload', handleLoad);
    };
  }, [map, onError, onSuccess]);

  return null;
};

interface TrekkingMapProps {
  nodes: TrailNode[];
  segments: TrailSegment[];
  startNodeId: string;
  destinationNodeId: string;
  routeResult: RouteResult | null;
  onSelectStartNode: (nodeId: string) => void;
  onSelectDestinationNode: (nodeId: string) => void;
}

export const TrekkingMap: React.FC<TrekkingMapProps> = ({
  nodes,
  segments,
  startNodeId,
  destinationNodeId,
  routeResult,
  onSelectStartNode,
  onSelectDestinationNode,
}) => {
  const [tileError, setTileError] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [boundsTriggerKey, setBoundsTriggerKey] = useState<number>(0);

  // Compute all coordinates for entire network bounds
  const defaultNetworkBounds = useMemo<LatLngBoundsExpression>(() => {
    if (nodes.length === 0) {
      return [
        [46.52, 8.41],
        [46.58, 8.5],
      ];
    }
    const lats = nodes.map((n) => n.lat);
    const lngs = nodes.map((n) => n.lng);
    return [
      [Math.min(...lats) - 0.005, Math.min(...lngs) - 0.005],
      [Math.max(...lats) + 0.005, Math.max(...lngs) + 0.005],
    ];
  }, [nodes]);

  // Compute route bounds when calculated
  const routeBounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (!routeResult || !routeResult.success || routeResult.routeCoordinates.length < 2) {
      return null;
    }
    const lats = routeResult.routeCoordinates.map((c) => c[0]);
    const lngs = routeResult.routeCoordinates.map((c) => c[1]);
    return [
      [Math.min(...lats), Math.min(...lngs)],
      [Math.max(...lats), Math.max(...lngs)],
    ];
  }, [routeResult]);

  // Active target bounds (route bounds if calculated, otherwise initial network bounds)
  const [activeBounds, setActiveBounds] = useState<LatLngBoundsExpression>(defaultNetworkBounds);

  useEffect(() => {
    if (routeBounds) {
      setActiveBounds(routeBounds);
      setBoundsTriggerKey((k) => k + 1);
    }
  }, [routeBounds]);

  const handleFitRoute = () => {
    if (routeBounds) {
      setActiveBounds(routeBounds);
      setBoundsTriggerKey((k) => k + 1);
    }
  };

  const handleResetView = () => {
    setActiveBounds(defaultNetworkBounds);
    setBoundsTriggerKey((k) => k + 1);
  };

  // Node lookup
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <div className="relative w-full h-full min-h-[500px] bg-slate-100 flex flex-col overflow-hidden">
      {/* Map Control Bar Overlay */}
      <div className="absolute top-3 right-3 z-[1000] flex items-center space-x-2">
        {routeResult && routeResult.success && (
          <button
            onClick={handleFitRoute}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-white/95 hover:bg-white text-slate-800 text-xs font-semibold rounded-md shadow-md border border-slate-300 transition-all hover:shadow"
            title="Fit Map to Calculated Route"
          >
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            <span>Fit Route</span>
          </button>
        )}

        <button
          onClick={handleResetView}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white/95 hover:bg-white text-slate-800 text-xs font-semibold rounded-md shadow-md border border-slate-300 transition-all hover:shadow"
          title="Reset to Full Trail Network"
        >
          <Maximize2 className="w-3.5 h-3.5 text-slate-600" />
          <span>Full Network</span>
        </button>

        <button
          onClick={() => setShowLegend(!showLegend)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white/95 hover:bg-white text-slate-800 text-xs font-semibold rounded-md shadow-md border border-slate-300 transition-all hover:shadow"
          title="Toggle Legend"
        >
          <Layers className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden sm:inline">Legend</span>
        </button>
      </div>

      {/* Tile Loading Fallback Warning */}
      {tileError && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[1000] bg-amber-900/90 text-amber-100 text-xs px-4 py-2 rounded-md shadow-lg border border-amber-700/80 backdrop-blur-sm flex items-center space-x-2 max-w-md">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>
            Online map tiles could not be fetched (offline / rate limit). Local vector trail network and route calculation remain fully operational.
          </span>
        </div>
      )}

      {/* Leaflet Map Container */}
      <MapContainer
        center={[46.55, 8.45]}
        zoom={13}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ minHeight: '100%', height: '100%', width: '100%' }}
      >
        <TileStatusHandler
          onError={() => setTileError(true)}
          onSuccess={() => setTileError(false)}
        />
        <MapBoundsController bounds={activeBounds} triggerKey={boundsTriggerKey} />

        {/* Standard OpenStreetMap TileLayer with strict attribution */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
          minZoom={10}
        />

        {/* 1. Render All Non-Selected Trail Segments */}
        {segments.map((segment) => {
          const isClosed = segment.status === 'closed';
          const isRestricted = segment.status === 'restricted';

          let color = '#475569'; // Slate 600 default open trail
          let weight = 3;
          let dashArray: string | undefined = undefined;
          let opacity = 0.75;

          if (isClosed) {
            color = '#dc2626'; // Red
            dashArray = '6, 8';
            weight = 3.5;
            opacity = 0.9;
          } else if (isRestricted) {
            color = '#d97706'; // Amber
            dashArray = '6, 6';
            weight = 3.5;
            opacity = 0.9;
          }

          const startNode = nodeMap.get(segment.startNodeId);
          const endNode = nodeMap.get(segment.endNodeId);

          return (
            <Polyline
              key={segment.id}
              positions={segment.coordinates}
              pathOptions={{
                color,
                weight,
                dashArray,
                opacity,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            >
              <Popup>
                <div className="p-1 space-y-1 text-xs">
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>{segment.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-mono uppercase font-semibold ${
                        isClosed
                          ? 'bg-rose-100 text-rose-800'
                          : isRestricted
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {segment.status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    <div>
                      <strong>Endpoints:</strong> {startNode?.name} ↔ {endNode?.name}
                    </div>
                    <div>
                      <strong>Distance:</strong> {segment.distanceMeters} m
                    </div>
                    <div>
                      <strong>Difficulty:</strong> {segment.difficulty}
                    </div>
                    {segment.statusReason && (
                      <div className="text-rose-700 font-medium mt-1">
                        <strong>Status Notice:</strong> {segment.statusReason}
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Polyline>
          );
        })}

        {/* 2. Render Calculated Optimal Route Polyline (High Contrast Overlaid) */}
        {routeResult && routeResult.success && routeResult.routeCoordinates.length > 1 && (
          <>
            {/* Dark casing/underlay for maximum visibility against terrain tiles */}
            <Polyline
              positions={routeResult.routeCoordinates}
              pathOptions={{
                color: '#064e3b', // Deep forest border
                weight: 8,
                opacity: 0.6,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            {/* Vivid emerald foreline */}
            <Polyline
              positions={routeResult.routeCoordinates}
              pathOptions={{
                color: '#10b981', // Emerald 500
                weight: 5,
                opacity: 1.0,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            >
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <p className="font-bold text-emerald-900">
                    Calculated Shortest Trekking Route ({routeResult.algorithm})
                  </p>
                  <p className="text-slate-700">
                    Total Trail Distance: <strong>{routeResult.totalDistanceKm} km</strong> ({routeResult.totalDistanceMeters} m)
                  </p>
                  <p className="text-slate-700">
                    Est. Duration: <strong>{routeResult.estimatedDurationMinutes} mins</strong> ({routeResult.walkingSpeedKmH} km/h)
                  </p>
                  <p className="text-slate-500 text-[11px]">
                    Segments used: {routeResult.pathSegments.length}
                  </p>
                </div>
              </Popup>
            </Polyline>
          </>
        )}

        {/* 3. Render Trail Nodes */}
        {nodes.map((node) => {
          const isStart = node.id === startNodeId;
          const isDest = node.id === destinationNodeId;
          const isIntermediateInRoute =
            routeResult &&
            routeResult.success &&
            routeResult.pathNodeIds.includes(node.id) &&
            !isStart &&
            !isDest;

          let iconType: 'start' | 'dest' | 'junction' | 'campsite' | 'viewpoint' | 'shelter' | 'trailhead' =
            'junction';

          if (isStart) iconType = 'start';
          else if (isDest) iconType = 'dest';
          else if (node.type === 'campsite') iconType = 'campsite';
          else if (node.type === 'viewpoint') iconType = 'viewpoint';
          else if (node.type === 'shelter') iconType = 'shelter';
          else if (node.type === 'trailhead') iconType = 'trailhead';

          return (
            <Marker
              key={node.id}
              position={[node.lat, node.lng]}
              icon={createCustomMarkerIcon(iconType)}
              zIndexOffset={isStart || isDest ? 1000 : isIntermediateInRoute ? 500 : 100}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={0.9}>
                <span className="font-sans text-xs font-semibold">
                  {node.name} {isStart && '(Start)'} {isDest && '(Destination)'}
                </span>
              </Tooltip>
              <Popup>
                <div className="p-1 text-xs space-y-1.5 min-w-[180px]">
                  <div className="font-bold text-slate-900 flex items-center justify-between border-b pb-1">
                    <span>{node.name}</span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">
                      {node.type}
                    </span>
                  </div>
                  <div className="text-slate-600 space-y-0.5">
                    {node.elevationMeters && (
                      <div>Elevation: <strong>{node.elevationMeters} m</strong></div>
                    )}
                    <div>Coordinates: <span className="font-mono text-[10px]">{node.lat.toFixed(4)}, {node.lng.toFixed(4)}</span></div>
                    {node.description && <div className="text-[11px] text-slate-500 italic mt-1">{node.description}</div>}
                  </div>
                  <div className="pt-2 flex items-center space-x-1.5 border-t border-slate-100">
                    <button
                      onClick={() => onSelectStartNode(node.id)}
                      className={`flex-1 py-1 px-1.5 text-center text-[10px] font-semibold rounded border transition-colors ${
                        isStart
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-300'
                      }`}
                    >
                      {isStart ? 'Selected Start' : 'Set as Start'}
                    </button>
                    <button
                      onClick={() => onSelectDestinationNode(node.id)}
                      className={`flex-1 py-1 px-1.5 text-center text-[10px] font-semibold rounded border transition-colors ${
                        isDest
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-300'
                      }`}
                    >
                      {isDest ? 'Selected Dest' : 'Set as Dest'}
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Legend Overlay */}
      {showLegend && (
        <div className="absolute bottom-4 right-4 z-[1000] bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-slate-200 text-xs text-slate-700 w-64 animate-fadeIn">
          <div className="flex items-center justify-between font-bold text-slate-900 mb-2 border-b pb-1">
            <span>Trail Network Legend</span>
            <span className="text-[10px] font-mono font-normal text-slate-400">GIS Symbol</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-5 h-1.5 bg-emerald-500 rounded-sm inline-block"></span>
                <span className="font-medium text-emerald-950">Calculated Route</span>
              </span>
              <span className="text-[10px] text-slate-500">Shortest path</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-5 h-1 bg-slate-600 rounded-sm inline-block"></span>
                <span>Open Trail</span>
              </span>
              <span className="text-[10px] text-slate-500">Usable</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-5 h-1 border-t-2 border-dashed border-rose-600 inline-block"></span>
                <span>Closed Trail</span>
              </span>
              <span className="text-[10px] text-rose-700 font-semibold">Excluded</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-5 h-1 border-t-2 border-dashed border-amber-500 inline-block"></span>
                <span>Restricted Trail</span>
              </span>
              <span className="text-[10px] text-amber-700 font-semibold">Excluded</span>
            </div>

            <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="flex items-center space-x-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-700 text-white text-[9px] font-mono flex items-center justify-center font-bold">
                  A
                </span>
                <span>Start Point</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-rose-600 text-white text-[9px] font-mono flex items-center justify-center font-bold">
                  B
                </span>
                <span>Destination</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
