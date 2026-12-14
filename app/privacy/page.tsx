import { COMPANY as C } from '@/lib/company';

export const metadata = { title: 'Privacy · Our Movie Gift' };

const PROVIDERS = [
  ['Vercel Inc.', 'Website hosting', 'USA'],
  ['Supabase Inc.', 'Database and storage for orders, photos and movies', 'USA, EU storage'],
  ['Stripe Inc.', 'Payment processing', 'USA, Ireland'],
  ['Anthropic PBC', 'Writing the script, song lyrics and story', 'USA'],
  ['Features & Labels Inc. (fal.ai)', 'Creating characters, images, videos, music and the narrator voice', 'USA'],
  ['Shotstack Pty Ltd.', 'Editing the movie', 'Australia, USA'],
  ['Resend Inc.', 'Sending emails', 'USA'],
];

export default function Privacy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="mute">Last updated: December 14, 2026</p>

      <h2>Who is responsible</h2>
      <p>{[C.name, C.street, C.city, 'Switzerland'].filter(Boolean).join(', ')}. Email: hello@ourmoviegift.com</p>

      <h2>What data we process</h2>
      <p>
        When you order a movie, we process your email address, the names and answers from the order form, the photos you
        upload, your letter and dedication if any, and payment information. Card numbers go only to Stripe, never to us.
      </p>

      <h2>Why</h2>
      <p>
        We use your data only to create your movie and the extras you ordered, to send you the script and the movie, and to
        handle your order. We use your photos and movies for advertising only with your explicit consent. We do not sell your
        personal information.
      </p>

      <h2>Photos of other people and children</h2>
      <p>Only upload photos you have permission for from the people shown. Photos of children may only be uploaded by a parent or guardian or with their consent.</p>

      <h2>AI and service providers</h2>
      <p>We use service providers that process data on our behalf. Each receives only what it needs for its step.</p>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Provider</th><th>Purpose</th><th>Country</th></tr></thead>
          <tbody>{PROVIDERS.map((p) => <tr key={p[0]}><td>{p[0]}</td><td>{p[1]}</td><td>{p[2]}</td></tr>)}</tbody>
        </table>
      </div>

      <h2>How long we keep data</h2>
      <p>We delete photos, work files and the finished movie 90 days after delivery. Unpaid orders are deleted after 30 days. Accounting records are kept as long as the law requires.</p>

      <h2>Cookies and ad measurement</h2>
      <p>
        Without your consent this website only uses technically necessary cookies. If you accept in the cookie notice,
        we use the Meta Pixel by Meta Platforms Inc. to measure whether our ads on Facebook and Instagram lead to orders.
        When you order, we also send Meta the order value and your email address in hashed form. You can withdraw consent
        any time by clearing this site's data in your browser. Stripe's terms also apply during payment.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask what data we have about you, have it corrected or deleted, and object to its use. Email
        hello@ourmoviegift.com. If you live in California, you have these rights under the CCPA as well, and we will not
        treat you differently for using them.
      </p>
    </>
  );
}
