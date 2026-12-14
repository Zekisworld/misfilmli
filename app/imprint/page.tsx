import { COMPANY as C } from '@/lib/company';

export const metadata = { title: 'Imprint · Our Movie Gift' };

export default function Imprint() {
  return (
    <>
      <h1>Imprint</h1>
      <p>Our Movie Gift is operated by:</p>
      <p>
        {[C.name, C.street, C.city, 'Switzerland'].filter(Boolean).map((z, i) => (<span key={i}>{z}<br /></span>))}
      </p>
      <p>Email: hello@ourmoviegift.com{C.uid ? <><br />Company ID: {C.uid}</> : null}</p>
      <p>Responsible for content: {C.responsible}</p>
      <h2>Disclaimer</h2>
      <p>We check the content of this website carefully but cannot guarantee that it is correct, complete and up to date. The operators of linked websites are solely responsible for their content.</p>
      <h2>Copyright</h2>
      <p>Texts, images and videos on this website belong to {C.name} or the named rights holders.</p>
    </>
  );
}
