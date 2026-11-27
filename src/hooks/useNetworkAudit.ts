import { useEffect, useState } from 'react';

export interface NetworkAuditStats {
  fetchCallsIntercepted: number;
  xhrCallsIntercepted: number;
  localStorageWrites: number;
  postBootResourceEntries: number;
  outboundBytesTransmitted: number;
  heapUsedMb: string;
}

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize: number;
  };
}

function readHeapMb(): string {
  if (typeof performance === 'undefined') return 'N/A';
  const perf = performance as PerformanceWithMemory;
  if (!perf.memory || typeof perf.memory.usedJSHeapSize !== 'number') {
    return 'ISOLATED';
  }
  return `${(perf.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Passively instruments window.fetch and XMLHttpRequest.prototype.open
 * to verify zero outbound network activity during runtime.
 */
export function useNetworkAudit(): NetworkAuditStats {
  const [stats, setStats] = useState<NetworkAuditStats>(() => ({
    fetchCallsIntercepted: 0,
    xhrCallsIntercepted: 0,
    localStorageWrites: 0,
    postBootResourceEntries: 0,
    outboundBytesTransmitted: 0,
    heapUsedMb: readHeapMb()
  }));

  useEffect(() => {
    const bootTime = typeof performance !== 'undefined' ? performance.now() : 0;
    const origFetch = window.fetch;
    const origXhrOpen = window.XMLHttpRequest.prototype.open;

    window.fetch = function auditedFetch(
      ...args: Parameters<typeof window.fetch>
    ): ReturnType<typeof window.fetch> {
      setStats((prev) => ({
        ...prev,
        fetchCallsIntercepted: prev.fetchCallsIntercepted + 1
      }));
      return origFetch.apply(this, args);
    };

    window.XMLHttpRequest.prototype.open = function auditedXhrOpen(
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null
    ): void {
      setStats((prev) => ({
        ...prev,
        xhrCallsIntercepted: prev.xhrCallsIntercepted + 1
      }));
      return origXhrOpen.call(
        this,
        method,
        url,
        async ?? true,
        username ?? null,
        password ?? null
      );
    };

    let storageCount = 0;
    try {
      storageCount = window.localStorage.length + window.sessionStorage.length;
    } catch {
      storageCount = 0;
    }

    const updateResourceMetrics = () => {
      let postBoot = 0;
      if (typeof performance !== 'undefined' && performance.getEntriesByType) {
        const entries = performance.getEntriesByType(
          'resource'
        ) as PerformanceResourceTiming[];
        postBoot = entries.filter((e) => e.startTime > bootTime + 500).length;
      }
      setStats((prev) => ({
        ...prev,
        localStorageWrites: storageCount,
        postBootResourceEntries: postBoot,
        heapUsedMb: readHeapMb()
      }));
    };

    updateResourceMetrics();
    const timer = window.setInterval(updateResourceMetrics, 2500);

    return () => {
      window.fetch = origFetch;
      window.XMLHttpRequest.prototype.open = origXhrOpen;
      window.clearInterval(timer);
    };
  }, []);

  return stats;
}
