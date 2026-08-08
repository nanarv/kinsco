import { randomInt } from 'node:crypto';

// Excludes 0/O and 1/I/L — characters easily confused when read aloud or hand-typed
// at pickup. Replaces the design handoff's placeholder `orderNo` formula, which its
// own README flags as "derived, replace with a real id."
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export function generatePickupCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}
