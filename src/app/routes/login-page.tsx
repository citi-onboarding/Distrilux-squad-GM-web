import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  startSession,
  twoFactorSetupQueryOptions,
  useConfirmTwoFactorMutation,
  useLoginMutation,
  useVerifyTwoFactorMutation,
} from "@/features/auth/api/auth-queries";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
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
  | { name: "verify"; challenge: string }
  | { name: "enroll"; challenge: string }
  | {
      name: "recovery-codes";
      user: AuthenticatedUser;
      recoveryCodes: string[];
    };

type EnrollmentProps = {
  challenge: string;
  onConfirm: (code: string) => void;
  onBack: () => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  failureCount: number;
};

/** The first access: asks the key once and shows the QR code. */
function EnrollmentStep({ challenge, onConfirm, ...props }: EnrollmentProps) {
  const apiClient = useApiClient();
  const setupQuery = useQuery(twoFactorSetupQueryOptions(apiClient, challenge));

  return (
    <AuthScreenLayout>
      <TwoFactorEnrollment
        {...props}
        setup={setupQuery.data}
        setupError={setupErrorOf(setupQuery.error)}
        onRetrySetup={() => void setupQuery.refetch()}
        onSubmit={onConfirm}
      />
    </AuthScreenLayout>
  );
}

/** A challenge that is over can only go back to the password; anything else can retry. */
function setupErrorOf(
  error: unknown,
): "unavailable" | "challenge-ended" | null {
  if (!error) {
    return null;
  }
  const failure = twoFactorFailure(error);
  return failure === "challenge-ended" || failure === "wrong-step"
    ? "challenge-ended"
    : "unavailable";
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
  const verifyMutation = useVerifyTwoFactorMutation(apiClient);
  const confirmMutation = useConfirmTwoFactorMutation(apiClient);
  const queryClient = useQueryClient();
  const [step, setStep] = useState<SignInStep>({
    name: "password",
    notice: null,
  });
  const [codeError, setCodeError] = useState<string | null>(null);
  const [failureCount, setFailureCount] = useState(0);

  function backToPassword(notice: string | null) {
    loginMutation.reset();
    verifyMutation.reset();
    confirmMutation.reset();
    setCodeError(null);
    setStep({ name: "password", notice });
  }

  function handlePassword(credentials: LoginCredentials) {
    setStep({ name: "password", notice: null });
    loginMutation.mutate(credentials, {
      onSuccess: ({ challenge, next }) => {
        setCodeError(null);
        setStep(
          next === "enroll"
            ? { name: "enroll", challenge }
            : { name: "verify", challenge },
        );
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

  if (step.name === "enroll") {
    return (
      <EnrollmentStep
        challenge={step.challenge}
        onConfirm={(code) => handleEnrollment(step.challenge, code)}
        onBack={() => backToPassword(null)}
        isSubmitting={confirmMutation.isPending}
        errorMessage={codeError}
        failureCount={failureCount}
      />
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
