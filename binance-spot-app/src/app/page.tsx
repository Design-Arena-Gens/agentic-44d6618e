import { SpotAccountDashboard } from "../components/SpotAccountDashboard";

export default function Home() {
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-amber-50 via-white to-zinc-100 py-12 font-sans dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900">
      <div className="mx-auto w-full max-w-5xl px-6 sm:px-10">
        <SpotAccountDashboard />
      </div>
    </div>
  );
}
