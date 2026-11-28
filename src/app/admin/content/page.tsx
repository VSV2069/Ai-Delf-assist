import type { Metadata } from "next";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PublishSwitch } from "@/features/admin/publish-switch";
import { listAdminMaterials, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Content" };

const KIND_LABEL: Record<string, string> = {
  speaking_topic: "Speaking topic",
  grammar_lesson: "Grammar lesson",
  vocabulary_set: "Vocabulary set",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  exam_scenario: "Exam scenario",
};

async function ContentList() {
  await requireAdmin("/admin/content");
  let materials;
  try {
    materials = await listAdminMaterials();
  } catch {
    return <ErrorState description="Content could not be loaded." />;
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Learning materials</caption>
          <thead className="border-b bg-surface-sunken text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Title
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Type
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Level
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Version
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Published
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {materials.map((material) => (
              <tr key={material.id}>
                <td className="px-4 py-3">
                  <span className="font-medium" lang="fr">
                    {material.title}
                  </span>
                  <p className="font-mono text-xs text-muted-foreground">{material.slug}</p>
                </td>
                <td className="px-4 py-3">{KIND_LABEL[material.kind] ?? material.kind}</td>
                <td className="px-4 py-3">
                  <Badge variant="brand">{material.level}</Badge>
                </td>
                <td className="tabular px-4 py-3">v{material.version}</td>
                <td className="px-4 py-3">
                  <PublishSwitch
                    materialId={material.id}
                    title={material.title}
                    published={material.is_published}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminContentPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-display-lg">Content</h1>
        <p className="text-sm text-muted-foreground">
          Unpublished materials disappear from learners’ recommendations immediately. Content itself
          is edited in <span className="font-mono text-xs">src/content</span> and deployed with the
          seed.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ContentList />
      </Suspense>
    </div>
  );
}
