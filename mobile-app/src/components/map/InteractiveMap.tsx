import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  Callout,
  UrlTile,
  Region,
} from 'react-native-maps';
import { shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import {
  TrailNode,
  TrailSegment,
  RouteResult,
  LatLngPoint,
} from '../../types/trail';

interface InteractiveMapProps {
  nodes: TrailNode[];
  segments: TrailSegment[];
  userLocation: LatLngPoint | null;
  sourcePoint: LatLngPoint | null;
  destinationPoint: LatLngPoint | null;
  routeResult: RouteResult | null;
  onMapTap: (coordinate: LatLngPoint) => void;
  onSelectNode: (node: TrailNode, target: 'source' | 'destination') => void;
  onDragSource?: (coordinate: LatLngPoint) => void;
  onDragDestination?: (coordinate: LatLngPoint) => void;
  mapRef: React.RefObject<MapView | null>;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  nodes,
  segments,
  userLocation,
  sourcePoint,
  destinationPoint,
  routeResult,
  onMapTap,
  onSelectNode,
  onDragSource,
  onDragDestination,
  mapRef,
}) => {
  const { colors, resolvedMode } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // Default Initial Region (Silverpine Alpine Reserve)
  const initialRegion: Region = {
    latitude: 46.5500,
    longitude: 8.4500,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        userInterfaceStyle={resolvedMode}
        showsUserLocation={false} // Custom user marker used for clear visual styling
        showsCompass={true}
        showsScale={true}
        onPress={(e) => {
          const coord = e.nativeEvent.coordinate;
          onMapTap({ latitude: coord.latitude, longitude: coord.longitude });
        }}
      >
        {/* OpenStreetMap Tile Layer (Offline-compatible raster tiles) */}
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
          zIndex={-1}
        />

        {/* 1. All Trail Segments (Open, Closed, Restricted) */}
        {segments.map((segment) => {
          const isClosed = segment.status === 'closed';
          const isRestricted = segment.status === 'restricted';

          let strokeColor = colors.navy600;
          let strokeWidth = 2.5;
          let lineDashPattern: number[] | undefined = undefined;

          if (isClosed) {
            strokeColor = colors.dangerRed;
            strokeWidth = 3;
            lineDashPattern = [6, 6];
          } else if (isRestricted) {
            strokeColor = colors.warningAmber;
            strokeWidth = 3;
            lineDashPattern = [6, 6];
          }

          const coordinates = segment.coordinates.map(([lat, lng]) => ({
            latitude: lat,
            longitude: lng,
          }));

          return (
            <Polyline
              key={segment.id}
              coordinates={coordinates}
              strokeColor={strokeColor}
              strokeWidth={strokeWidth}
              lineDashPattern={lineDashPattern}
              zIndex={isClosed || isRestricted ? 5 : 2}
            />
          );
        })}

        {/* 2. Calculated Route Polyline (Prominent Emerald with Dark Casing) */}
        {routeResult && routeResult.success && routeResult.routeCoordinates.length > 1 && (
          <>
            {/* Dark casing underlay */}
            <Polyline
              coordinates={routeResult.routeCoordinates.map(([lat, lng]) => ({
                latitude: lat,
                longitude: lng,
              }))}
              strokeColor={colors.routeCasing}
              strokeWidth={8}
              zIndex={10}
            />
            {/* Vivid emerald foreline */}
            <Polyline
              coordinates={routeResult.routeCoordinates.map(([lat, lng]) => ({
                latitude: lat,
                longitude: lng,
              }))}
              strokeColor={colors.routePrimary}
              strokeWidth={5}
              zIndex={11}
            />
          </>
        )}

        {/* 3. Trail Nodes Markers */}
        {nodes.map((node) => {
          let nodeBg = colors.navy700;
          if (node.type === 'trailhead') nodeBg = colors.infoBlue;
          else if (node.type === 'destination') nodeBg = colors.forest900;
          else if (node.type === 'campsite') nodeBg = colors.warningAmber;

          return (
            <Marker
              key={node.id}
              coordinate={{ latitude: node.lat, longitude: node.lng }}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={8}
            >
              <View style={[styles.nodeDot, { backgroundColor: nodeBg }]}>
                <View style={styles.nodeInnerDot} />
              </View>

              <Callout
                tooltip
                onPress={() => onSelectNode(node, 'destination')}
              >
                <View style={styles.calloutCard}>
                  <Text style={styles.calloutTitle}>{node.name}</Text>
                  <Text style={styles.calloutType}>
                    [{node.type.toUpperCase()}] • {node.elevationMeters ? `${node.elevationMeters}m` : ''}
                  </Text>
                  <View style={styles.calloutActions}>
                    <Text style={styles.calloutActionText}>
                      Tap to set as Destination
                    </Text>
                  </View>
                </View>
              </Callout>
            </Marker>
          );
        })}

        {/* 4. Real User GPS Location Marker */}
        {userLocation && (
          <Marker
            coordinate={{
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
            }}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={25}
            title="My Current GPS Location"
          >
            <View style={styles.userLocationGlow}>
              <View style={styles.userLocationPulse} />
              <View style={styles.userLocationCore} />
            </View>
          </Marker>
        )}

        {/* 5. Selected Source Marker (Pin A) */}
        {sourcePoint && (
          <Marker
            coordinate={{
              latitude: sourcePoint.latitude,
              longitude: sourcePoint.longitude,
            }}
            draggable
            onDragEnd={(e) => {
              const c = e.nativeEvent.coordinate;
              if (onDragSource) {
                onDragSource({ latitude: c.latitude, longitude: c.longitude });
              } else {
                onMapTap({ latitude: c.latitude, longitude: c.longitude });
              }
            }}
            anchor={{ x: 0.5, y: 1.0 }}
            zIndex={30}
          >
            <View style={styles.sourcePin}>
              <Text style={styles.pinText}>A</Text>
            </View>
            <View style={styles.pinNeedleSource} />
          </Marker>
        )}

        {/* 6. Selected Destination Marker (Pin B) */}
        {destinationPoint && (
          <Marker
            coordinate={{
              latitude: destinationPoint.latitude,
              longitude: destinationPoint.longitude,
            }}
            draggable
            onDragEnd={(e) => {
              const c = e.nativeEvent.coordinate;
              if (onDragDestination) {
                onDragDestination({ latitude: c.latitude, longitude: c.longitude });
              } else {
                onMapTap({ latitude: c.latitude, longitude: c.longitude });
              }
            }}
            anchor={{ x: 0.5, y: 1.0 }}
            zIndex={30}
          >
            <View style={styles.destPin}>
              <Text style={styles.pinText}>B</Text>
            </View>
            <View style={styles.pinNeedleDest} />
          </Marker>
        )}
      </MapView>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  nodeDot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  nodeInnerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.white,
  },
  userLocationGlow: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userLocationPulse: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.4)',
  },
  userLocationCore: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.infoBlue,
    borderWidth: 2,
    borderColor: colors.white,
  },
  sourcePin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.forest700,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    ...shadows.soft,
  },
  pinNeedleSource: {
    width: 3,
    height: 6,
    backgroundColor: colors.forest700,
    alignSelf: 'center',
  },
  destPin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.dangerRed,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    ...shadows.soft,
  },
  pinNeedleDest: {
    width: 3,
    height: 6,
    backgroundColor: colors.dangerRed,
    alignSelf: 'center',
  },
  pinText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  calloutCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 170,
    shadowColor: colors.shadow,
    ...shadows.soft,
  },
  calloutTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  calloutType: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  calloutActions: {
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  calloutActionText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.forest800,
  },
});
