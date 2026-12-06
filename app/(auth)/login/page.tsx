import { BrandMark } from "@/frontend/components/layout/BrandMark";
import { LoginForm } from "@/frontend/components/profile/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white px-4 py-8 sm:px-6 sm:py-16">
      <div className="mx-auto flex w-full max-w-md flex-col items-center">
        <BrandMark size="lg" className="mb-8" />

        <LoginForm />
      </div>
    </main>
  );
}
