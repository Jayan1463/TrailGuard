import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { SAMPLE_TRAIL_NETWORK } from './data/sampleTrailData';
import { TrailGraph } from './services/graph/TrailGraph';
import { planShortestRoute } from './services/routing/routeService';
import {
  getSavedRoutes,
  saveRoute,
  deleteSavedRoute,
  clearAllSavedRoutes,
} from './services/storage/savedRoutesStorage';
import { Header } from './components/layout/Header';
import { RoutePlanningPanel } from './components/routing/RoutePlanningPanel';
import { TrekkingMap } from './components/map/TrekkingMap';
import { SavedRoutesModal } from './components/routing/SavedRoutesModal';
import { DatasetInfoModal } from './components/common/DatasetInfoModal';
import { RoutingAlgorithm, RouteResult, SavedRoute } from './types/trail';

export const App: React.FC = () => {
  // Initialize Graph singleton from sample dataset
  const graph = useMemo(() => new TrailGraph(SAMPLE_TRAIL_NETWORK), []);
  const nodes = useMemo(() => SAMPLE_TRAIL_NETWORK.nodes, []);
  const segments = useMemo(() => SAMPLE_TRAIL_NETWORK.segments, []);

  // UI & Route Planning State
  const [startNodeId, setStartNodeId] = useState<string>('N-01');
  const [destinationNodeId, setDestinationNodeId] = useState<string>('N-10');
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithm>('A*');
  const [walkingSpeedKmH, setWalkingSpeedKmH] = useState<number>(4.0);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  // Saved Routes State
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [isSavedRoutesModalOpen, setIsSavedRoutesModalOpen] = useState<boolean>(false);
  const [isDatasetModalOpen, setIsDatasetModalOpen] = useState<boolean>(false);

  // Load saved routes on mount
  useEffect(() => {
    setSavedRoutes(getSavedRoutes());
  }, []);

  // Route calculation execution
  const executeRouting = useCallback(
    (startId: string, destId: string, algo: RoutingAlgorithm, speed: number) => {
      setValidationError(null);
      setIsCalculating(true);

      // Defensive delay simulation for smooth UI responsiveness
      setTimeout(() => {
        try {
          const result = planShortestRoute({
            startNodeId: startId,
            destinationNodeId: destId,
            algorithm: algo,
            graph,
            walkingSpeedKmH: speed,
          });

          if (result.success) {
            setRouteResult(result);
            setValidationError(null);
          } else {
            setRouteResult(null);
            setValidationError(result.message);
          }
        } catch (err: any) {
          setRouteResult(null);
          setValidationError(err?.message || 'Unexpected calculation error.');
        } finally {
          setIsCalculating(false);
        }
      }, 50);
    },
    [graph]
  );

  // Calculate default demo route on initial load
  useEffect(() => {
    executeRouting('N-01', 'N-10', 'A*', 4.0);
  }, [executeRouting]);

  const handleCalculateRoute = () => {
    if (!startNodeId || !destinationNodeId) {
      setValidationError('Please select both a starting point and a destination.');
      return;
    }
    if (startNodeId === destinationNodeId) {
      setValidationError('Start point and destination are identical. Please choose distinct locations.');
      return;
    }
    executeRouting(startNodeId, destinationNodeId, algorithm, walkingSpeedKmH);
  };

  const handleClearRoute = () => {
    setRouteResult(null);
    setValidationError(null);
  };

  const handleSwapNodes = () => {
    const temp = startNodeId;
    setStartNodeId(destinationNodeId);
    setDestinationNodeId(temp);
    if (routeResult) {
      executeRouting(destinationNodeId, temp, algorithm, walkingSpeedKmH);
    }
  };

  const handleSelectPresetScenario = (startId: string, destId: string) => {
    setStartNodeId(startId);
    setDestinationNodeId(destId);
    executeRouting(startId, destId, algorithm, walkingSpeedKmH);
  };

  const handleSaveRoute = (customName?: string) => {
    if (!routeResult) return;
    try {
      saveRoute(routeResult, customName);
      setSavedRoutes(getSavedRoutes());
    } catch (err: any) {
      alert(err?.message || 'Failed to save route.');
    }
  };

  const handleLoadSavedRoute = (savedRoute: SavedRoute) => {
    setStartNodeId(savedRoute.startNodeId);
    setDestinationNodeId(savedRoute.destinationNodeId);
    setAlgorithm(savedRoute.algorithm);
    executeRouting(
      savedRoute.startNodeId,
      savedRoute.destinationNodeId,
      savedRoute.algorithm,
      walkingSpeedKmH
    );
  };

  const handleDeleteSavedRoute = (id: string) => {
    deleteSavedRoute(id);
    setSavedRoutes(getSavedRoutes());
  };

  const handleClearAllSavedRoutes = () => {
    clearAllSavedRoutes();
    setSavedRoutes([]);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-100 font-sans">
      {/* Top Header */}
      <Header
        savedRoutesCount={savedRoutes.length}
        onOpenSavedRoutes={() => setIsSavedRoutesModalOpen(true)}
        onOpenDatasetInfo={() => setIsDatasetModalOpen(true)}
      />

      {/* Main Workspace Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left Side Route Planning Panel */}
        <RoutePlanningPanel
          nodes={nodes}
          startNodeId={startNodeId}
          destinationNodeId={destinationNodeId}
          algorithm={algorithm}
          walkingSpeedKmH={walkingSpeedKmH}
          routeResult={routeResult}
          validationError={validationError}
          isCalculating={isCalculating}
          onSelectStartNode={(id) => {
            setStartNodeId(id);
            setValidationError(null);
          }}
          onSelectDestinationNode={(id) => {
            setDestinationNodeId(id);
            setValidationError(null);
          }}
          onSwapNodes={handleSwapNodes}
          onSelectAlgorithm={(algo) => {
            setAlgorithm(algo);
            if (routeResult) {
              executeRouting(startNodeId, destinationNodeId, algo, walkingSpeedKmH);
            }
          }}
          onChangeWalkingSpeed={(speed) => {
            setWalkingSpeedKmH(speed);
            if (routeResult) {
              executeRouting(startNodeId, destinationNodeId, algorithm, speed);
            }
          }}
          onCalculateRoute={handleCalculateRoute}
          onClearRoute={handleClearRoute}
          onSaveRoute={handleSaveRoute}
          onSelectPresetScenario={handleSelectPresetScenario}
        />

        {/* Center / Right Leaflet Map */}
        <section className="flex-1 h-full w-full relative">
          <TrekkingMap
            nodes={nodes}
            segments={segments}
            startNodeId={startNodeId}
            destinationNodeId={destinationNodeId}
            routeResult={routeResult}
            onSelectStartNode={(id) => {
              setStartNodeId(id);
              setValidationError(null);
            }}
            onSelectDestinationNode={(id) => {
              setDestinationNodeId(id);
              setValidationError(null);
            }}
          />
        </section>
      </main>

      {/* Saved Routes Modal */}
      <SavedRoutesModal
        isOpen={isSavedRoutesModalOpen}
        onClose={() => setIsSavedRoutesModalOpen(false)}
        savedRoutes={savedRoutes}
        onLoadRoute={handleLoadSavedRoute}
        onDeleteRoute={handleDeleteSavedRoute}
        onClearAll={handleClearAllSavedRoutes}
      />

      {/* Dataset & Topology Info Modal */}
      <DatasetInfoModal
        isOpen={isDatasetModalOpen}
        onClose={() => setIsDatasetModalOpen(false)}
      />
    </div>
  );
};

export default App;
