import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  useLoginMutation,
  useVerifyTwoFactorMutation,
} from "@/features/auth/api/auth-queries";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { LoginForm } from "@/features/auth/components/login-form";
import {
  TwoFactorCodeForm,
  type TwoFactorCodeInput,
} from "@/features/auth/components/two-factor-code-form";
import {
  TWO_FACTOR_MESSAGES,
  twoFactorFailure,
} from "@/features/auth/lib/two-factor-failure";
import type { LoginCredentials } from "@/features/auth/types/auth";
import { ApiError } from "@/shared/lib/api/errors";

import { useApiClient } from "../api-client";
import { useSignInDestination } from "../use-sign-in-destination";

/**
 * Where the sign-in is. The challenge lives only here, in memory: never in
 * the URL or in web storage (S3-02, design decision 1).
 */
type SignInStep =
  | { name: "password"; notice: string | null }
  | { name: "verify"; challenge: string };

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
  const verifyMutation = useVerifyTwoFactorMutation(apiClient);
  const [step, setStep] = useState<SignInStep>({
    name: "password",
    notice: null,
  });
  const [codeError, setCodeError] = useState<string | null>(null);
  const [failureCount, setFailureCount] = useState(0);

  function backToPassword(notice: string | null) {
    loginMutation.reset();
    verifyMutation.reset();
    setCodeError(null);
    setStep({ name: "password", notice });
  }

  function handlePassword(credentials: LoginCredentials) {
    setStep({ name: "password", notice: null });
    loginMutation.mutate(credentials, {
      onSuccess: ({ challenge }) => {
        setCodeError(null);
        setStep({ name: "verify", challenge });
      },
    });
  }

  function handleCode(challenge: string, input: TwoFactorCodeInput) {
    verifyMutation.mutate(
      { challenge, ...input },
      {
        onSuccess: (user) => {
          void navigate(signInDestination(user.papel), { replace: true });
        },
        onError: (error) => {
          const failure = twoFactorFailure(error);
          if (failure === "invalid-code") {
            setCodeError(TWO_FACTOR_MESSAGES.invalidCode);
            setFailureCount((count) => count + 1);
          } else if (failure === "unavailable") {
            setCodeError(TWO_FACTOR_MESSAGES.unavailable);
          } else {
            backToPassword(
              failure === "wrong-step"
                ? TWO_FACTOR_MESSAGES.wrongStep
                : TWO_FACTOR_MESSAGES.challengeEnded,
            );
          }
        },
      },
    );
  }

  if (step.name === "verify") {
    return (
      <AuthScreenLayout>
        <TwoFactorCodeForm
          onSubmit={(input) => handleCode(step.challenge, input)}
          onBack={() => backToPassword(null)}
          isSubmitting={verifyMutation.isPending}
          errorMessage={codeError}
          failureCount={failureCount}
        />
      </AuthScreenLayout>
    );
  }

  return (
    <LoginForm
      onSubmit={handlePassword}
      isSubmitting={loginMutation.isPending}
      errorMessage={
        resolveLoginErrorMessage(loginMutation.error) ?? step.notice
      }
    />
  );
}
