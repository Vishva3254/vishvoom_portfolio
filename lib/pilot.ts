/** What the on-screen joystick asks of the ship, and what the ship reports back. Never read while rendering. */
export const pilot = {
  /** -1 (full reverse) to 1 (full ahead) */
  throttle: 0,
  /** -1 (right) to 1 (left) */
  steer: 0,
  /** Planet close enough to enter */
  inRange: null as string | null
};
