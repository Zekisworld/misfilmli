import { getOrder } from '@/lib/db';
import ReviewForm from './ReviewForm';
import { siteOf } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function Bewertung({ params, searchParams }: { params: { id: string }; searchParams: { t?: string; s?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== searchParams.t) return <h1>Bestellung nicht gefunden</h1>;
  if (siteOf(o) === 'en')
    return (
      <>
        <h1>How did you like “{o.script?.titel ?? 'your movie'}”?</h1>
        <p className="mute">Your honest opinion helps us get better and helps others choose a gift.</p>
        <ReviewForm id={o.id} t={o.token} start={Number(searchParams.s) || 0} en />
      </>
    );
  return (
    <>
      <h1>Wie hat euch «{o.script?.titel ?? 'euer Film'}» gefallen?</h1>
      <p className="mute">Deine ehrliche Meinung hilft uns, besser zu werden, und anderen bei der Geschenkwahl.</p>
      <ReviewForm id={o.id} t={o.token} start={Number(searchParams.s) || 0} />
    </>
  );
}
