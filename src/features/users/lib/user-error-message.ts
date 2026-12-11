import { ApiError } from "@/shared/lib/api/errors";

function problemTypeOf(body: unknown): string | null {
  if (body !== null && typeof body === "object" && "type" in body) {
    return typeof body.type === "string" ? body.type : null;
  }
  return null;
}

/** Maps API errors to fixed Brazilian Portuguese copy without trusting server text. */
export function resolveUserMutationError(
  error: unknown,
  fallback: string,
): string {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  const type = problemTypeOf(error.body);
  if (error.status === 409) {
    if (type?.endsWith("/problems/email-already-in-use")) {
      return "Já existe um usuário cadastrado com este e-mail.";
    }
    if (type?.endsWith("/problems/erp-seller-already-linked")) {
      return "Já existe um vendedor vinculado a este nome do ERP.";
    }
    if (type?.endsWith("/problems/self-lockout")) {
      return "Você não pode desativar ou remover o próprio papel de administrador.";
    }
  }

  if (error.status === 404 && type?.endsWith("/problems/user-not-found")) {
    return "Usuário não encontrado. Atualize a lista e tente novamente.";
  }

  if (error.status === 400) {
    return "Confira os dados informados e tente novamente.";
  }

  if (error.status === 403) {
    return "Apenas administradores podem gerenciar usuários.";
  }

  return fallback;
}
