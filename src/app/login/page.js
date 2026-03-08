import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] p-6 bg-gray-50">
            <AuthForm />
        </div>
    );
}
