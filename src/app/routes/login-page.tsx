import { useNavigate } from "react-router-dom";

import { useLoginMutation } from "@/features/auth/api/auth-queries";
import { LoginForm } from "@/features/auth/components/login-form";
import type { LoginCredentials } from "@/features/auth/types/auth";
import { ApiError } from "@/shared/lib/api/errors";

import { useApiClient } from "../api-client";
import { useSignInDestination } from "../use-sign-in-destination";

function resolveLoginErrorMessage(error: unknown): string | null {
  if (!error) {
    return null;
  }

  // One fixed text: never the server's, never which field is wrong.
  if (error instanceof ApiError && error.status === 401) {
    return "E-mail ou senha incorretos.";
  }

  return "Não foi possível entrar agora. Verifique sua conexão e tente novamente.";
}

export function LoginPage() {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const signInDestination = useSignInDestination();
  const loginMutation = useLoginMutation(apiClient);

  function handleSubmit(credentials: LoginCredentials) {
    loginMutation.mutate(credentials, {
      onSuccess: (user) => {
        void navigate(signInDestination(user.papel), { replace: true });
      },
    });
  }

  return (
    <LoginForm
      onSubmit={handleSubmit}
      isSubmitting={loginMutation.isPending}
      errorMessage={resolveLoginErrorMessage(loginMutation.error)}
    />
  );
}
