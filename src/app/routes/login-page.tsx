import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  startSession,
  useChangeInitialPasswordMutation,
  useConfirmTwoFactorMutation,
  useLoginMutation,
  useTwoFactorSetupMutation,
  useVerifyTwoFactorMutation,
} from "@/features/auth/api/auth-queries";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { InitialPasswordStep } from "@/features/auth/components/initial-password-step";
import { LoginForm } from "@/features/auth/components/login-form";
import { RecoveryCodesNotice } from "@/features/auth/components/recovery-codes-notice";
import {
  TwoFactorCodeForm,
  type TwoFactorCodeInput,
} from "@/features/auth/components/two-factor-code-form";
import { TwoFactorEnrollment } from "@/features/auth/components/two-factor-enrollment";
import {
  TWO_FACTOR_MESSAGES,
  twoFactorFailure,
} from "@/features/auth/lib/two-factor-failure";
import type {
  AuthenticatedUser,
  LoginCredentials,
} from "@/features/auth/types/auth";
import { ApiError } from "@/shared/lib/api/errors";

import { useApiClient } from "../api-client";
import { useSignInDestination } from "../use-sign-in-destination";

/**
 * Where the sign-in is. The challenge and the recovery codes live only here,
 * in memory: never in the URL or in web storage (S3-02, design decision 1).
 */
type SignInStep =
  | { name: "password"; notice: string | null }
  | { name: "change-password"; challenge: string }
  | { name: "verify"; challenge: string }
  | { name: "enroll"; challenge: string }
  | {
      name: "recovery-codes";
      user: AuthenticatedUser;
      recoveryCodes: string[];
    };

function hasProblemType(error: ApiError, suffix: string): boolean {
  const { body } = error;
  return (
    body !== null &&
    typeof body === "object" &&
    "type" in body &&
    typeof body.type === "string" &&
    body.type.endsWith(suffix)
  );
}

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
  const changePasswordMutation = useChangeInitialPasswordMutation(apiClient);
  const verifyMutation = useVerifyTwoFactorMutation(apiClient);
  const setupMutation = useTwoFactorSetupMutation(apiClient);
  const confirmMutation = useConfirmTwoFactorMutation(apiClient);
  const queryClient = useQueryClient();
  const [step, setStep] = useState<SignInStep>({
    name: "password",
    notice: null,
  });
  const [codeError, setCodeError] = useState<string | null>(null);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(
    null,
  );
  const [failureCount, setFailureCount] = useState(0);

  function backToPassword(notice: string | null) {
    loginMutation.reset();
    changePasswordMutation.reset();
    verifyMutation.reset();
    setupMutation.reset();
    confirmMutation.reset();
    setCodeError(null);
    setPasswordChangeError(null);
    setStep({ name: "password", notice });
  }

  function advanceFromChallenge(
    challenge: string,
    next: "change-password" | "enroll" | "verify",
  ) {
    setCodeError(null);
    setPasswordChangeError(null);
    if (next === "change-password") {
      setStep({ name: "change-password", challenge });
    } else if (next === "enroll") {
      setStep({ name: "enroll", challenge });
      prepareEnrollment(challenge);
    } else {
      setStep({ name: "verify", challenge });
    }
  }

  function handlePassword(credentials: LoginCredentials) {
    setStep({ name: "password", notice: null });
    loginMutation.mutate(credentials, {
      onSuccess: ({ challenge, next }) => {
        advanceFromChallenge(challenge, next);
      },
    });
  }

  function handleInitialPasswordChange(challenge: string, newPassword: string) {
    setPasswordChangeError(null);
    changePasswordMutation.mutate(
      { challenge, newPassword },
      {
        onSuccess: ({ challenge: nextChallenge, next }) => {
          advanceFromChallenge(nextChallenge, next);
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            if (
              error.status === 409 &&
              hasProblemType(error, "/problems/password-unchanged")
            ) {
              setPasswordChangeError(
                "A nova senha deve ser diferente da senha inicial.",
              );
              return;
            }
            if (error.status === 400) {
              setPasswordChangeError(
                "A nova senha deve ter pelo menos 8 caracteres.",
              );
              return;
            }
            if (error.status === 401) {
              backToPassword(TWO_FACTOR_MESSAGES.challengeEnded);
              return;
            }
            if (error.status === 409) {
              backToPassword(TWO_FACTOR_MESSAGES.wrongStep);
              return;
            }
          }
          setPasswordChangeError(
            "Não foi possível salvar a nova senha agora. Tente novamente.",
          );
        },
      },
    );
  }

  /** Asks the key; an ended challenge returns to the password (design decision 6). */
  function prepareEnrollment(challenge: string) {
    setupMutation.mutate(challenge, {
      onError: (error) => {
        const failure = twoFactorFailure(error);
        if (failure === "challenge-ended" || failure === "wrong-step") {
          handleCodeError(error);
        }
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
        onError: handleCodeError,
      },
    );
  }

  function handleCodeError(error: unknown) {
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
  }

  function handleEnrollment(challenge: string, code: string) {
    confirmMutation.mutate(
      { challenge, code },
      {
        onSuccess: ({ user, recoveryCodes }) => {
          setCodeError(null);
          setStep({ name: "recovery-codes", user, recoveryCodes });
        },
        onError: handleCodeError,
      },
    );
  }

  function handleCodesKept(user: AuthenticatedUser) {
    startSession(queryClient, user);
    void navigate(signInDestination(user.papel), { replace: true });
  }

  if (step.name === "change-password") {
    return (
      <AuthScreenLayout>
        <InitialPasswordStep
          onSubmit={(newPassword) =>
            handleInitialPasswordChange(step.challenge, newPassword)
          }
          onBack={() => backToPassword(null)}
          isSubmitting={changePasswordMutation.isPending}
          errorMessage={passwordChangeError}
        />
      </AuthScreenLayout>
    );
  }

  if (step.name === "enroll") {
    return (
      <AuthScreenLayout>
        <TwoFactorEnrollment
          setup={setupMutation.data}
          setupFailed={setupMutation.isError}
          onRetrySetup={() => prepareEnrollment(step.challenge)}
          onSubmit={(code) => handleEnrollment(step.challenge, code)}
          onBack={() => backToPassword(null)}
          isSubmitting={confirmMutation.isPending}
          errorMessage={codeError}
          failureCount={failureCount}
        />
      </AuthScreenLayout>
    );
  }

  if (step.name === "recovery-codes") {
    return (
      <AuthScreenLayout>
        <RecoveryCodesNotice
          codes={step.recoveryCodes}
          onContinue={() => handleCodesKept(step.user)}
        />
      </AuthScreenLayout>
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

  // Every step sits in the same layout, so the scene (and the lit mark) stays
  // in place from step to step (energize-sign-in-screen).
  return (
    <AuthScreenLayout>
      <LoginForm
        onSubmit={handlePassword}
        isSubmitting={loginMutation.isPending}
        errorMessage={
          resolveLoginErrorMessage(loginMutation.error) ?? step.notice
        }
      />
    </AuthScreenLayout>
  );
}
