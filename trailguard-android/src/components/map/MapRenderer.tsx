// Platform dispatcher for MapRenderer
import { Platform } from 'react-native';
import NativeRenderer from './MapRenderer.native';
import WebRenderer from './MapRenderer.web';
export type { MapRendererProps, MapRendererRef } from './MapRenderer.native';

const MapRenderer = Platform.OS === 'web' ? WebRenderer : NativeRenderer;
export default MapRenderer;
