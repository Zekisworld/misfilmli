import { db, signedUrl } from '@/lib/db';
import AdminActions from './AdminActions';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// Kontrollseite: alle Bestellungen, Filme vor dem Versand ansehen und freigeben.
export default async function Admin() {
  const { data: orders } = await db().from('orders').select('*').order('created_at', { ascending: false }).limit(100);
  const rows = await Promise.all(
    (orders ?? []).map(async (o: any) => ({
      ...o,
      film: o.film_url ? await signedUrl(o.film_url, 60 * 60) : null,
    }))
  );
  const review = rows.filter((o) => o.status === 'review');

  return (
    <>
      <h1>Kontrollseite</h1>
      <p className="mute">{review.length} Filme warten auf deine Freigabe.</p>

      {review.map((o) => (
        <div className="card" key={o.id}>
          <h3>{o.script?.titel} <span className="mute">für {o.data?.b}</span></h3>
          {o.film && <video src={o.film} controls playsInline style={{ width: '100%', borderRadius: 14 }} />}
          <AdminActions id={o.id} status={o.status} />
        </div>
      ))}

      <h2>Alle Bestellungen</h2>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Datum</th><th>Anlass</th><th>Status</th><th>CHF</th><th>Aktion</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>{new Date(o.created_at).toLocaleString('de-CH')}</td>
                <td>{o.data?.anlass}<br /><span className="mute">{o.email}</span></td>
                <td>{o.status}{o.error && <div className="err">{o.error}</div>}</td>
                <td>{o.total_chf}</td>
                <td><a href={`/bestellung/${o.id}?t=${o.token}`}>ansehen</a><AdminActions id={o.id} status={o.status} small /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
