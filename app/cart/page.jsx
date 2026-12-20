import CartView from '@/components/CartView';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Your bag' };
export default function Cart() { return (<><PageHero eyebrow="Bag" title="Your" em="selection" /><div className="wrap py-14"><CartView /></div></>); }
