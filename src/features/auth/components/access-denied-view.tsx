import { Link } from "react-router-dom";

import { Card } from "@/shared/ui/card";

export type AccessDeniedViewProps = {
  homeRoute: string;
};

export function AccessDeniedView({ homeRoute }: AccessDeniedViewProps) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full min-w-0 items-center justify-center py-8">
      <Card
        className="ds-fade w-full max-w-[560px] p-6 text-center sm:p-10"
        padding="none"
      >
        <div
          aria-hidden="true"
          className="bg-danger-subtle text-danger mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>
        <p className="text-brand font-mono text-xs font-bold tracking-[0.08em] uppercase">
          403
        </p>
        <h1 className="font-display text-ink-strong mt-2 text-3xl font-bold">
          Você não tem acesso a esta página
        </h1>
        <p className="text-ink-muted mt-3 text-sm leading-relaxed">
          O seu perfil atual não tem permissão para visualizar esta área do
          portal.
        </p>
        <Link
          className="ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover mt-6 inline-flex min-h-10 items-center justify-center rounded-md border px-5 text-sm font-bold no-underline transition-[background-color,border-color,box-shadow,transform]"
          to={homeRoute}
        >
          Voltar para minha página inicial
        </Link>
      </Card>
    </div>
  );
}
