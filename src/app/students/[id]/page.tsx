import { notFound } from "next/navigation";
import { getStudentProfile, getClassOverview } from "@/lib/queries";
import { StudentDashboard } from "@/components/student-dashboard";

export const dynamic = "force-dynamic";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, klass] = await Promise.all([getStudentProfile(id), getClassOverview()]);
  if (!profile) notFound();
  return <StudentDashboard profile={profile} classBenchmark={klass?.classDomainAvg ?? null} />;
}
