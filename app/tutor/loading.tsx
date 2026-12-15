import { PageSkeleton } from "@/components/ui/skeleton";

// Rendered immediately when a tab is clicked; the sidebar and header stay in place.
export default function Loading() {
  return <PageSkeleton variant="cards" />;
}
