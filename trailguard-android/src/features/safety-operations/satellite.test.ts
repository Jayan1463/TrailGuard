import { describe, expect, it, vi } from 'vitest';
import { checkSatelliteDelivery, sendSatelliteMessage } from './satellite';
import type { SatelliteMessage, SatelliteProvider } from './satellite';

const message: SatelliteMessage = { id: 'sos-1', text: 'Need help', createdAt: '2026-12-05T09:00:00Z' };
const receipt = { messageId: 'sos-1', delivery: 'pending' as const, provider: 'device', updatedAt: '2026-12-05T09:01:00Z' };

describe('satellite provider', () => {
  it('states unavailable when no provider exists', async () => {
    expect((await sendSatelliteMessage(undefined, message)).delivery).toBe('unavailable');
  });

  it('checks availability before sending', async () => {
    const send = vi.fn(async () => receipt);
    const provider: SatelliteProvider = { id: 'device', availability: async () => ({ available: false }), send };
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('unavailable');
    expect(send).not.toHaveBeenCalled();
  });

  it('preserves pending state and requires a provider reference for confirmation', async () => {
    const provider: SatelliteProvider = { id: 'device', availability: async () => ({ available: true }), send: async () => receipt };
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('pending');
    provider.send = async () => ({ ...receipt, delivery: 'confirmed' });
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('failed');
    provider.send = async () => ({ ...receipt, delivery: 'confirmed', providerReference: 'ack-123' });
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('confirmed');
  });

  it('rejects a receipt for a different message and handles provider errors', async () => {
    const provider: SatelliteProvider = { id: 'device', availability: async () => ({ available: true }),
      send: async () => ({ ...receipt, messageId: 'another' }) };
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('failed');
    provider.send = async () => { throw Error('radio error'); };
    expect((await sendSatelliteMessage(provider, message)).delivery).toBe('failed');
  });

  it('checks later delivery without claiming unsupported checks succeeded', async () => {
    const provider: SatelliteProvider = { id: 'device', availability: async () => ({ available: true }),
      send: async () => receipt, checkDelivery: async () => ({ ...receipt, delivery: 'confirmed', providerReference: 'ack-123' }) };
    expect((await checkSatelliteDelivery(provider, message.id)).delivery).toBe('confirmed');
    expect((await checkSatelliteDelivery({ ...provider, checkDelivery: undefined }, message.id)).delivery).toBe('unavailable');
  });
});
