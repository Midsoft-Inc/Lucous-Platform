// TEMPORARY visual test route. Delete after use.
import { ActivityPlayer } from "@/components/player/activity-player";

export default async function Dev3D({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return (
    <div className="mx-auto max-w-5xl p-4">
      <ActivityPlayer lessonId="dev" activityKey={key} initialBest={null} initialAttempts={0} preview />
    </div>
  );
}
