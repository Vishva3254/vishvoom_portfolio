'use client';

import { useEffect, useState } from 'react';
import { isTrackingOff, setTrackingOff } from '@/lib/track';

/** Signing in here marks the browser as the owner's, so its visits are left out from then on. */
export default function OwnVisits() {
  const [off, setOff] = useState(true);
  useEffect(() => setTrackingOff(true), []);

  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={off}
        onChange={(e) => {
          setTrackingOff(e.target.checked);
          setOff(isTrackingOff());
        }}
        className="size-4 accent-cyan-300"
      />
      Leave out visits from this browser
    </label>
  );
}
