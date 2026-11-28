import { AppHeader } from '@/components/AppHeader';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { useCheckout } from '@/hooks/useCheckout';
import { BenefitsContent, benefitsMeta, monthlyPrice } from '@shared/BenefitsContent';

export default function BenefitsPage() {
  const checkout = useCheckout();
  const action = checkout.isPremium
    ? <a className="text-primary underline" href="/family">Open your Family workspace</a>
    : checkout.isAuthLoading || (checkout.isSignedIn && !checkout.isAccessReady)
      ? <a className="text-primary underline" href="/pricing">See plans and check your access</a>
      : <Button size="lg" disabled={checkout.isPending} data-testid="button-upgrade-benefits"
          onClick={() => checkout.startCheckout(undefined, 'click', 'benefits')}>
          {checkout.isPending ? 'Opening checkout…' : `Subscribe for ${monthlyPrice}/month`}
        </Button>;
  return <div className="min-h-screen bg-background flex flex-col">
    <SEOHead title={benefitsMeta.title} description={benefitsMeta.description} canonicalPath="/benefits" appendSiteName={false} />
    <AppHeader />
    <main className="flex-1 px-4 py-8 md:py-12"><BenefitsContent membershipAction={action}/></main>
    <Footer />
  </div>;
}
