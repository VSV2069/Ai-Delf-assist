import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { ExamRunner } from "@/features/exam-runner/exam-runner";
import { aiDisclosure } from "@/lib/env/ai-disclosure";
import { isAiConfigured } from "@/lib/env/server";
import { preferredAvatar } from "@/server/avatar";
import { loadExamRun } from "@/server/exam-sessions";
import { getPreferences, requireOnboardedLearner } from "@/server/learner";

async function ExamContent({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { user } = await requireOnboardedLearner(`/exam/${sessionId}`);
  const data = await loadExamRun(user, sessionId, isAiConfigured());
  if (!data) notFound();
  const preferences = await getPreferences(user);
  return (
    <ExamRunner
      data={data}
      avatar={preferredAvatar()}
      storeTranscripts={preferences?.store_transcripts ?? true}
      supportLanguage={preferences?.support_language === "fr" ? "fr" : "en"}
      dataUseNotice={aiDisclosure().freeTierNotice}
    />
  );
}

export default function ExamPage({ params }: PageProps<"/exam/[sessionId]">) {
  return (
    <Suspense
      fallback={
        <div
          className="container-page space-y-6 py-6"
          role="status"
          aria-busy="true"
          aria-label="Loading exam"
        >
          <Skeleton className="h-10 w-2/3 max-w-md" />
          <Skeleton className="mx-auto h-80 w-full max-w-xl rounded-2xl" />
        </div>
      }
    >
      <ExamContent params={params} />
    </Suspense>
  );
}
