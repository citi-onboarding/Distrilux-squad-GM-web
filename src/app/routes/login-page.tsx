import { useNavigate } from "react-router-dom";

import { useLoginMutation } from "@/features/auth/api/auth-queries";
import { LoginForm } from "@/features/auth/components/login-form";
import {
  getHomeRouteForRole,
  type LoginCredentials,
} from "@/features/auth/types/auth";
import { ApiError } from "@/shared/lib/api/errors";

import { useApiClient } from "../api-client";

function resolveLoginErrorMessage(error: unknown): string | null {
  if (!error) {
    return null;
  }

  if (error instanceof ApiError && error.status === 401) {
    return error.message;
  }

  return "Não foi possível entrar agora. Verifique sua conexão e tente novamente.";
}

export function LoginPage() {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const loginMutation = useLoginMutation(apiClient);

  function handleSubmit(credentials: LoginCredentials) {
    loginMutation.mutate(credentials, {
      onSuccess: (user) => {
        void navigate(getHomeRouteForRole(user.papel), { replace: true });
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
