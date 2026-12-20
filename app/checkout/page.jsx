import CheckoutView from '@/components/CheckoutView';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Checkout', robots: { index: false } };
export default function Checkout() { return (<><PageHero eyebrow="Checkout" title="Almost" em="yours" /><div className="wrap py-14"><CheckoutView /></div></>); }
