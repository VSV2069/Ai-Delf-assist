import { ArrowLeft, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Classroom } from "@/features/classroom/classroom";
import { aiDisclosure } from "@/lib/env/ai-disclosure";
import { missingAiConfiguration } from "@/lib/env/server";
import { loadClassroom } from "@/server/classroom";
import { requireOnboardedLearner } from "@/server/learner";

function BackToDashboard() {
  return (
    <Button variant="outline" asChild>
      <Link href="/dashboard">
        <ArrowLeft /> Back to dashboard
      </Link>
    </Button>
  );
}

async function ClassroomContent({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { user } = await requireOnboardedLearner(`/classroom/${sessionId}`);
  const data = await loadClassroom(user, sessionId);
  if (!data) notFound();

  if (!data.teacherAvailable) {
    return (
      <div className="container-page py-10">
        <div className="mx-auto max-w-xl space-y-4">
          <Alert variant="warning">
            <TriangleAlert aria-hidden />
            <AlertTitle>The AI teacher isn’t available on this deployment</AlertTitle>
            <AlertDescription>
              An administrator needs to configure {missingAiConfiguration().join(", ")}. No
              simulated teacher is shown instead.
            </AlertDescription>
          </Alert>
          <BackToDashboard />
        </div>
      </div>
    );
  }

  // Ended sessions are rendered by <Classroom> too, so the refresh() after
  // finishing keeps the client state (the lesson summary) instead of
  // swapping the component.
  const { session } = data;
  if (session.kind === "exam") redirect(`/exam/${session.id}`);
  return (
    <Classroom
      session={session}
      title={data.title}
      subtitle={data.subtitle}
      storeTranscripts={data.storeTranscripts}
      subtitlesEnabled={data.subtitlesEnabled}
      supportLanguage={data.supportLanguage}
      expressions={data.expressions}
      avatar={data.avatar}
      cameraAnalysis={data.cameraAnalysis}
      dataUseNotice={aiDisclosure().freeTierNotice}
    />
  );
}

function ClassroomSkeleton() {
  return (
    <div
      className="container-page space-y-6 py-6"
      role="status"
      aria-busy="true"
      aria-label="Loading classroom"
    >
      <Skeleton className="h-10 w-2/3 max-w-md" />
      <Skeleton className="mx-auto h-80 w-full max-w-xl rounded-2xl" />
    </div>
  );
}

export default function ClassroomPage({ params }: PageProps<"/classroom/[sessionId]">) {
  return (
    <Suspense fallback={<ClassroomSkeleton />}>
      <ClassroomContent params={params} />
    </Suspense>
  );
}
