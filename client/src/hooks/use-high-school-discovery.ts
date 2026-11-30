import { useQuery } from '@tanstack/react-query';
import { discoveryApi, type DiscoveryScope, type FinderSchool } from '@shared/high-school-discovery';

export function useHighSchoolDiscovery(scope: DiscoveryScope, enabled = true) {
  return useQuery<FinderSchool[]>({
    queryKey: [discoveryApi(scope)], enabled, staleTime: 300_000,
    initialData: () => {
      if (!enabled || typeof document === 'undefined') return undefined;
      const seed = document.getElementById(`high-school-discovery-${scope}`);
      if (seed) {
        try { return JSON.parse(seed.textContent || '') as FinderSchool[]; } catch { return undefined; }
      }
    },
  });
}
