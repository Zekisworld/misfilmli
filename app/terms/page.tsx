import { COMPANY as C } from '@/lib/company';

export const metadata = { title: 'Terms · Our Movie Gift' };

export default function Terms() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="mute">Last updated: December 14, 2026</p>

      <h2>1. Who we are</h2>
      <p>These terms apply to all orders on ourmoviegift.com, operated by {C.name}, {[C.street, C.city].filter(Boolean).join(', ')}, Switzerland.</p>

      <h2>2. What you get</h2>
      <p>
        We create a personalized animated movie from your answers and photos. The movie is made with the help of artificial
        intelligence. Characters, scenes and voice are an artistic interpretation and may look different from the people in
        your photos. Extras you order (song, picture book, audio story, letter read in the movie) are delivered digitally too.
      </p>

      <h2>3. Order and prices</h2>
      <p>
        The contract is made when you click "Order now" and complete the payment. Prices are shown in US dollars at the time
        of your order. Sales tax is added where required. It is a one time payment, not a subscription.
      </p>

      <h2>4. Process and delivery</h2>
      <p>
        After payment you get the script by email to approve. Before approving you can ask for up to two changes. After you
        approve, we usually deliver the movie within 24 hours as a download link by email. Links work for 30 days, please
        download your files within that time. Delays caused by technical problems at our service providers are possible.
      </p>

      <h2>5. Your content and photos</h2>
      <p>
        You confirm that you own the rights to the photos and texts you upload and that the people shown agree. For children
        you need the consent of a parent or guardian. We may refuse content that violates the rights of others, is offensive or
        unlawful. In that case we refund your payment.
      </p>

      <h2>6. Changes and refunds</h2>
      <p>
        If you don't like the characters, you can ask for free changes before production. Because every movie is made just for
        you, cancellation after you approve the script is not possible. If the movie has technical errors, for example a wrong
        name, we fix them for free.
      </p>

      <h2>7. How you may use the movie</h2>
      <p>You may use the movie and extras privately, give them as a gift and share them on social media. Commercial use needs our written permission.</p>

      <h2>8. Liability</h2>
      <p>To the extent permitted by law, we are only liable for damage caused intentionally or by gross negligence.</p>

      <h2>9. Privacy</h2>
      <p>How we handle your data is described in our <a href="/privacy">Privacy Policy</a>.</p>

      <h2>10. Governing law</h2>
      <p>Swiss law applies, unless mandatory consumer protection law of your country says otherwise. Place of jurisdiction is the registered office of {C.name}, to the extent permitted by law.</p>
    </>
  );
}
