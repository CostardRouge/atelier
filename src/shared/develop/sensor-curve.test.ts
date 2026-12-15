import { describe, expect, it } from 'vitest';
import { openingSensorCurve, readSensorCurve, sensorCurveChoices, sensorCurveOf, storedSensorCurve } from './sensor-curve';

describe('a sensor’s base curve outside Develop', () => {
  it('opens a DNG on what its file asks, another RAW on Standard', () => {
    expect(openingSensorCurve('DJI_0109.DNG')).toBe('file');
    expect(openingSensorCurve('dji_fly_1.dng')).toBe('file');
    expect(openingSensorCurve('A7C_0042.ARW')).toBe('standard');
  });

  it('offers the file’s own curve on a DNG only', () => {
    expect(sensorCurveChoices('a.dng')).toEqual(['file', 'standard', 'contrast', 'shadows', 'linear']);
    expect(sensorCurveChoices('a.arw')).toEqual(['standard', 'contrast', 'shadows', 'linear']);
  });

  it('resolves a stored choice, and one the file does not offer to its opening', () => {
    expect(sensorCurveOf('linear', 'a.dng')).toBe('linear');
    expect(sensorCurveOf(undefined, 'a.dng')).toBe('file');
    expect(sensorCurveOf(null, 'a.arw')).toBe('standard');
    expect(sensorCurveOf('file', 'a.arw')).toBe('standard');
  });

  it('stores nothing for the opening, so a picture put back is a picture never chosen for', () => {
    expect(storedSensorCurve('file', 'a.dng')).toBeUndefined();
    expect(storedSensorCurve('standard', 'a.dng')).toBe('standard');
    expect(storedSensorCurve('standard', 'a.arw')).toBeUndefined();
    expect(storedSensorCurve('file', 'a.arw')).toBeUndefined();
    expect(storedSensorCurve('shadows', 'a.arw')).toBe('shadows');
  });

  it('reads a stored value from a stranger’s JSON', () => {
    expect(readSensorCurve('contrast')).toBe('contrast');
    expect(readSensorCurve('auto')).toBeUndefined();
    expect(readSensorCurve(3)).toBeUndefined();
  });
});
