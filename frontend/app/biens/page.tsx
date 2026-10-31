// biens/page.tsx
import { Suspense } from "react";
import BiensContent from "../../components/BiensContent";

export default function BiensPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </main>
    }>
      <BiensContent />
    </Suspense>
  );
}