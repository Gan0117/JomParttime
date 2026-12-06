import { BrandMark } from "@/frontend/components/layout/BrandMark";
import { RegisterForm } from "@/frontend/components/profile/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-white px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-lg flex-col items-center">
        <BrandMark size="lg" className="mb-8" />

        <RegisterForm />
      </div>
    </main>
  );
}
