import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import { BrandMark } from "@/shared/ui/brand-mark";
import { PowerGridScene } from "@/shared/ui/power-grid-scene";

import { AuthScreenLayout } from "../components/auth-screen-layout";
import { EnergizedBrandMark } from "../components/energized-brand-mark";
import { InitialPasswordStep } from "../components/initial-password-step";
import { LoginForm } from "../components/login-form";
import { RecoveryCodesNotice } from "../components/recovery-codes-notice";
import { TwoFactorCodeForm } from "../components/two-factor-code-form";
import { TwoFactorEnrollment } from "../components/two-factor-enrollment";

const noop = () => undefined;

const EYEBROWS = [
  "Acesso ao portal",
  "Primeiro acesso",
  "Verificação em duas etapas",
];

const STEPS: ReadonlyArray<readonly [string, string, () => ReactElement]> = [
  [
    "password",
    "Entrar",
    () => (
      <AuthScreenLayout>
        <LoginForm onSubmit={noop} />
      </AuthScreenLayout>
    ),
  ],
  [
    "first-access password",
    "Crie sua nova senha",
    () => (
      <AuthScreenLayout>
        <InitialPasswordStep
          onSubmit={noop}
          onBack={noop}
          isSubmitting={false}
          errorMessage={null}
        />
      </AuthScreenLayout>
    ),
  ],
  [
    "authenticator enrollment",
    "Cadastre o app autenticador",
    () => (
      <AuthScreenLayout>
        <TwoFactorEnrollment
          setup={{
            otpauthUri:
              "otpauth://totp/DistriLux:teste?secret=JBSWY3DPEHPK3PXP",
            secret: "JBSWY3DPEHPK3PXP",
          }}
          setupFailed={false}
          onRetrySetup={noop}
          onSubmit={noop}
          onBack={noop}
        />
      </AuthScreenLayout>
    ),
  ],
  [
    "code",
    "Digite o código",
    () => (
      <AuthScreenLayout>
        <TwoFactorCodeForm onSubmit={noop} onBack={noop} />
      </AuthScreenLayout>
    ),
  ],
  [
    "recovery codes",
    "Guarde seus códigos de recuperação",
    () => (
      <AuthScreenLayout>
        <RecoveryCodesNotice codes={["AAAA-BBBB"]} onContinue={noop} />
      </AuthScreenLayout>
    ),
  ],
];

describe("energized sign-in scene (visual v2)", () => {
  it("keeps the page heading for screen readers only and drops the marketing column", () => {
    render(
      <AuthScreenLayout>
        <LoginForm onSubmit={noop} />
      </AuthScreenLayout>,
    );

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Portal DistriLux: pedidos, crédito e carteira no mesmo lugar.",
    });
    expect(heading).toHaveClass("sr-only");
    for (const text of [
      /O portal lê o ERP/,
      /Limite de crédito calculado/,
      /Dados sincronizados com o ERP/,
      /Documentos dos clientes lidos/,
      /Distribuidora de materiais elétricos/,
    ]) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
  });

  it("draws the scene and the mark as decoration", () => {
    const { container } = render(
      <AuthScreenLayout>
        <LoginForm onSubmit={noop} />
      </AuthScreenLayout>,
    );

    const scene = container.querySelector("[data-power-grid]");
    expect(scene).not.toBeNull();
    expect(scene).toHaveAttribute("aria-hidden", "true");

    const mark = container.querySelector("[data-energized-mark]");
    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark?.querySelector("[data-mark-layer='dim']")).not.toBeNull();
    expect(mark?.querySelector("[data-mark-layer='lit']")).not.toBeNull();
  });

  it("lights the same drawing as the menu mark", () => {
    const menu = render(<BrandMark />).container.querySelector("svg");
    const lit = render(<EnergizedBrandMark />).container.querySelector(
      "[data-mark-layer='lit']",
    );

    expect(lit?.innerHTML).toBe(menu?.innerHTML);
  });

  it.each(STEPS)(
    "shows the mark and DistriLux above the %s heading, without an eyebrow",
    (_step, title, renderStep) => {
      const { container } = render(renderStep());

      const card = container.querySelector<HTMLElement>("[data-sign-in-card]");
      if (!card) throw new Error("No sign-in card");
      expect(within(card).getByText("DistriLux")).toBeInTheDocument();
      expect(
        within(card).getByRole("heading", { level: 2, name: title }),
      ).toBeInTheDocument();
      for (const eyebrow of EYEBROWS) {
        expect(screen.queryByText(eyebrow)).not.toBeInTheDocument();
      }
    },
  );
});

describe("power grid scene streaks (prototype middle ground)", () => {
  it("runs light on all three cables and two streaks on the floor", () => {
    const { container } = render(<PowerGridScene />);

    expect(container.querySelectorAll(".ds-grid-pulse")).toHaveLength(3);
    expect(container.querySelectorAll(".ds-grid-streak")).toHaveLength(2);
  });
});
