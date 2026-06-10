"use server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

/** Create a live exam session for a topic, then enter the room. */
export async function startSession(formData: FormData) {
  const topicCode = String(formData.get("topicCode") ?? "");
  const topic = topicCode
    ? await prisma.topic.findUnique({ where: { code: topicCode } })
    : await prisma.topic.findFirst();
  if (!topic) throw new Error("No topic available");

  const klass = await prisma.class.findFirst();
  const session = await prisma.session.create({
    data: { topicId: topic.id, classId: klass?.id, mode: "exam", status: "live", startedAt: new Date() },
  });

  redirect(`/room/${session.id}`);
}
