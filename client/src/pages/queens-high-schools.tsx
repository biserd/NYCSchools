import { AppHeader } from '@/components/AppHeader';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { useHighSchoolDiscovery } from '@/hooks/use-high-school-discovery';
import { QueensHighSchoolFinder } from '@shared/HighSchoolDiscoveryContent';
import { QUEENS_FINDER } from '@shared/high-school-discovery';

export default function QueensHighSchoolsPage() {
  const directory = useHighSchoolDiscovery('queens');
  return <div className="min-h-screen flex flex-col bg-background">
    <SEOHead title={QUEENS_FINDER.title} description={QUEENS_FINDER.description} canonicalPath={QUEENS_FINDER.path} appendSiteName={false} />
    <AppHeader />
    <main className="flex-1 container mx-auto max-w-6xl px-4 py-8">
      <QueensHighSchoolFinder data={directory.data} pending={directory.isPending} interactive retry={directory.isError ? () => void directory.refetch() : undefined} />
    </main>
    <Footer />
  </div>;
}
