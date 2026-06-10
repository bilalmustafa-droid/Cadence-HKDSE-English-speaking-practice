/** Smoke test: create a session, score it via the live API, verify the report renders. */
import { PrismaClient } from "@prisma/client";
import { makeTranscript } from "../src/lib/demo";
import { TOPICS } from "../src/lib/topics";

const BASE = process.env.BASE ?? "http://localhost:3000";

async function main() {
  const prisma = new PrismaClient();
  const klass = await prisma.class.findFirst();
  const topicRow = await prisma.topic.findFirst();
  if (!topicRow) throw new Error("no topic");
  const students = await prisma.student.findMany({ where: klass ? { classId: klass.id } : undefined, take: 4 });
  const session = await prisma.session.create({
    data: { topicId: topicRow.id, classId: klass?.id, mode: "exam", status: "live" },
  });
  const speakers = students.map((s) => ({ id: s.id, name: s.name }));
  await prisma.$disconnect(); // release SQLite before the server writes

  const topicSeed = TOPICS.find((t) => t.code === topicRow.code) ?? { keywords: [], bulletPoints: [] };
  const transcript = makeTranscript(topicSeed, speakers, { seed: 7, turnsEach: 4 });
  console.log(`Session ${session.id} · ${speakers.length} speakers · ${transcript.length} turns`);

  const res = await fetch(`${BASE}/api/sessions/${session.id}/score`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ transcript }),
  });
  console.log("SCORE:", res.status, JSON.stringify(await res.json()));

  const rep = await fetch(`${BASE}/sessions/${session.id}`);
  const html = await rep.text();
  console.log("REPORT:", rep.status,
    "| feedback:", html.includes("Examiner feedback"),
    "| domains:", html.includes("Domain scores"),
    "| transcript:", html.includes("Discussion transcript"));
  console.log("URL:", `${BASE}/sessions/${session.id}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
