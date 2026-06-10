import { notFound } from "next/navigation";
import { getRoomData } from "@/lib/queries";
import { ExamRoom } from "@/components/exam-room";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getRoomData(id);
  if (!data) notFound();

  return (
    <ExamRoom
      sessionId={data.id}
      topic={data.topic}
      speakers={data.speakers}
      humanId={data.humanId}
      liveKitUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL || null}
    />
  );
}
