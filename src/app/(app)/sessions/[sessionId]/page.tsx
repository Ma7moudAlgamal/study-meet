export default async function SessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
    const { sessionId } = await params;
  return <h1>Session Page for Session ID: {sessionId}</h1>;
}
