import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthScreenLayout } from "../components/auth-screen-layout";
import { LoginForm } from "../components/login-form";

describe("LoginForm (Entrar screen)", () => {
  it("renders the power grid scene with the mark and DistriLux, labelled fields, password visibility toggle, and primary submit button without quick-login shortcuts", () => {
    render(
      <AuthScreenLayout>
        <LoginForm onSubmit={() => undefined} />
      </AuthScreenLayout>,
    );
    expect(screen.getByText("DistriLux")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { level: 1, name: /portal distrilux/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /e-mail/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^senha/i)).toHaveAttribute(
      "type",
      "password",
    );
    expect(
      screen.getByRole("button", { name: "Mostrar senha" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();

    // No quick-fill developer user buttons
    expect(screen.queryByText(/patricia\.lins@distrilux\.dev/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /preencher/i })).toBeNull();
  });

  it("labels the fields exactly E-mail and Senha, still required, without the instruction sentence, as in the prototype", () => {
    render(
      <AuthScreenLayout>
        <LoginForm onSubmit={() => undefined} />
      </AuthScreenLayout>,
    );

    expect(screen.getByRole("textbox", { name: "E-mail" })).toBeRequired();
    expect(screen.getByLabelText("Senha")).toBeRequired();
    expect(
      screen.queryByText(
        "Informe seu e-mail corporativo e senha para acessar sua área.",
      ),
    ).toBeNull();
  });

  it("toggles password visibility accessibly between password and text", async () => {
    const user = userEvent.setup();

    render(<LoginForm onSubmit={() => undefined} />);

    const passwordInput = screen.getByLabelText(/^senha/i);
    await user.type(passwordInput, "MinhaSenha#123");

    const showButton = screen.getByRole("button", { name: "Mostrar senha" });
    await user.click(showButton);

    expect(passwordInput).toHaveAttribute("type", "text");
    const hideButton = screen.getByRole("button", { name: "Ocultar senha" });
    expect(hideButton).toHaveAttribute("aria-pressed", "true");

    await user.click(hideButton);
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("validates empty and malformed fields inline without submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<LoginForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: /e-mail/i })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText(/^senha/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await user.type(
      screen.getByRole("textbox", { name: /e-mail/i }),
      "email-invalido",
    );
    await user.type(screen.getByLabelText(/^senha/i), "123456");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/informe um e-mail válido/i)).toBeInTheDocument();
  });

  it("submits trimmed email and password, reflects loading state, and renders server error alert", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    const { rerender } = render(<LoginForm onSubmit={onSubmit} />);

    await user.type(
      screen.getByRole("textbox", { name: /e-mail/i }),
      "  patricia.lins@distrilux.dev  ",
    );
    await user.type(screen.getByLabelText(/^senha/i), "DistriluxDev#2026");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: "patricia.lins@distrilux.dev",
      password: "DistriluxDev#2026",
    });

    rerender(
      <LoginForm
        onSubmit={onSubmit}
        isSubmitting
        errorMessage="E-mail ou senha incorretos"
      />,
    );

    expect(screen.getByRole("button", { name: /entrando/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /entrando/i })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "E-mail ou senha incorretos",
    );
  });
});
