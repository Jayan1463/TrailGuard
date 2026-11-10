/**
 * TRAILGUARD Mobile: Feature Status System & Widget Types
 */

export type FeatureStatus = 'working' | 'prototype' | 'planned' | 'unavailable';

export interface FeatureMetadata {
  id: string;
  name: string;
  status: FeatureStatus;
  description: string;
  module: string;
  notes?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
}

export interface CheckInRecord {
  id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  note?: string;
}
