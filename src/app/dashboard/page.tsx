import { notFound } from "next/navigation";
import { getDemoStudentId, getStudentProfile, getClassOverview } from "@/lib/queries";
import { StudentDashboard } from "@/components/student-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const id = await getDemoStudentId();
  if (!id) notFound();
  const [profile, klass] = await Promise.all([getStudentProfile(id), getClassOverview()]);
  if (!profile) notFound();
  return <StudentDashboard profile={profile} classBenchmark={klass?.classDomainAvg ?? null} />;
}
