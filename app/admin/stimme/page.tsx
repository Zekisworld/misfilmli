import VoiceTest from './VoiceTest';
export const dynamic = 'force-dynamic';
export default function Stimme() {
  return (
    <>
      <h1>Stimmtest Schweizerdeutsch</h1>
      <p className="mute">Hier hörst du, wie Suisse Speech einen Text spricht, bevor du Einstellungen für alle Filme änderst. Jeder Test kostet ein paar Sekunden Sprechzeit.</p>
      <VoiceTest />
    </>
  );
}
