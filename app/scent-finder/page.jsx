import ScentFinder from '@/components/ScentFinder';
import { PageHero } from '@/components/Section';
import { PHOTOS } from '@/lib/util';
export const metadata = { title: 'Scent finder', description: 'Four questions to match you with a fragrance.' };
export default function Page() { return (<><PageHero eyebrow="Scent finder" title="Find your" em="fragrance" photo={PHOTOS.jars}>Four quick questions. We will suggest three fragrances from what is in stock.</PageHero><div className="wrap py-16"><ScentFinder /></div></>); }
