import TrackView from '@/components/TrackView';
import { PageHero } from '@/components/Section';
export const metadata = { title: 'Track an order' };
export default function Track() { return (<><PageHero eyebrow="Orders" title="Track your" em="parcel">Enter the order number from your confirmation and the phone number you used.</PageHero><div className="wrap py-14"><TrackView /></div></>); }
