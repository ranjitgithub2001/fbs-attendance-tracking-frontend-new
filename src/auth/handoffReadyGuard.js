/**
 * Synchronous claim so Strict Mode effect remount cannot post a second READY
 * from the same CasHandoffPage document lifetime.
 *
 * @param {{ current: boolean }} readySentRef
 * @returns {boolean} true when this caller should send READY
 */
export function claimHandoffReadySend(readySentRef) {
  if (!readySentRef || readySentRef.current) {
    return false;
  }
  readySentRef.current = true;
  return true;
}
