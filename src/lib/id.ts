import * as Crypto from 'expo-crypto';

/**
 * Generate a UUID v4 string for a DB row id.
 * Uses expo-crypto's CSPRNG-backed randomUUID (works on device & in Expo).
 */
export function makeId(): string {
  return Crypto.randomUUID();
}
