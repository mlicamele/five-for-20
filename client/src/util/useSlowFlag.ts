import { useEffect, useState } from 'react';

// Returns true after `delayMs` while `active` stays true, false once active flips off.
// Useful for showing "the server may be waking up" after a request stalls.
export function useSlowFlag(active: boolean, delayMs = 3000): boolean {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        if (!active) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSlow(false);
            return;
        }
        const timer = setTimeout(() => setSlow(true), delayMs);
        return () => clearTimeout(timer);
    }, [active, delayMs]);
    return slow;
}
