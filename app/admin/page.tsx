import { db, signedUrl } from '@/lib/db';
import AdminActions from './AdminActions';
import ReviewActions from './ReviewActions';
import SzenenKorrektur from './SzenenKorrektur';
import { SCENE_SECONDS } from '@/lib/config';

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
  // Szenenliste mit Startzeit im Film, damit man die Stelle findet
  const szenenVon = async (o: any) => {
    const p = o.pipeline ?? {};
    let t = 0;
    return Promise.all(
      (o.script?.szenen ?? []).map(async (s: any, i: number) => {
        const v = p.voiceSek?.[i] ?? 0;
        const lang = String(p.clips?.[i] ?? '').startsWith('bild:') || p.vidLang?.[i];
        const d = lang && v > SCENE_SECONDS - 0.6 ? Math.min(10, Math.ceil((v + 0.9) * 10) / 10) : SCENE_SECONDS;
        const ab = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
        t += d;
        return { nr: i + 1, ab, text: s.text, bild: p.images?.[i] ? await signedUrl(p.images[i], 60 * 60) : null };
      })
    );
  };
  const reviewSzenen = await Promise.all(review.map(szenenVon));
  const { data: reviews } = await db().from('reviews').select('*').order('created_at', { ascending: false }).limit(100);

  return (
    <>
      <h1>Kontrollseite</h1>
      <p className="mute">{review.length} Filme warten auf deine Freigabe.</p>

      {review.map((o, k) => (
        <div className="card" key={o.id}>
          <h3>{o.script?.titel} <span className="mute">für {o.data?.b}</span></h3>
          {o.film && <video src={o.film} controls playsInline style={{ width: '100%', borderRadius: 14 }} />}
          <AdminActions id={o.id} status={o.status} />
          <SzenenKorrektur id={o.id} szenen={reviewSzenen[k]} widmung={o.script?.widmung || o.data?.widmung || ''} brief={o.script?.brief || ''} />
        </div>
      ))}

      <p><a href="/admin/stimme">Stimmtest Schweizerdeutsch öffnen</a></p>

      <h2>Bewertungen</h2>
      <p className="mute">Gib alle echten Bewertungen frei, auch kritische. Ablehnen nur bei Beleidigungen oder Daten Dritter. Wer der Veröffentlichung nicht zugestimmt hat, erscheint nie auf der Website, zählt aber im Durchschnitt.</p>
      {(reviews ?? []).length === 0 && <p className="mute">Noch keine Bewertungen.</p>}
      {(reviews ?? []).map((r: any) => (
        <div className="card" key={r.id}>
          <b style={{ color: '#e0a800' }}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</b> <span className="mute">{r.name}{r.ort ? `, ${r.ort}` : ''} · {r.anlass} · {new Date(r.created_at).toLocaleDateString('de-CH')}</span>
          <p>{r.text || <span className="mute">ohne Text</span>}</p>
          <p className="mute">{r.publish ? (r.approved ? 'Auf der Website sichtbar' : 'Wartet auf Freigabe') : 'Keine Zustimmung zur Veröffentlichung'}</p>
          {r.publish && <ReviewActions id={r.id} approved={r.approved} />}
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
                <td>{o.data?.test && <b style={{ background: '#ffe08a', padding: '1px 6px', borderRadius: 6, marginRight: 6 }}>TEST</b>}{o.data?.anlass}<br /><span className="mute">{o.email}</span></td>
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
