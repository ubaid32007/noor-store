import WishlistView from '@/components/WishlistView';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Saved fragrances' };
export default function Wishlist() {
  return (<><PageHero eyebrow="Your list" title="Saved" em="for later" /><div className="wrap py-14"><WishlistView /></div></>);
}
