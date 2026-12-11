import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { LoginForm } from "@/components/auth/LoginForm";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { PasswordField } from "@/components/ui/PasswordField";
import type { AuthResult, SignUpField } from "@/lib/api/auth";

describe("SignUpForm & LoginForm component behaviour", () => {
  it("shows an inline validation error for every invalid field on empty sign-up", async () => {
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("Full name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your university ID.")).toBeInTheDocument();
    expect(
      screen.getByText("Enter your email address."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters."),
    ).toBeInTheDocument();
    expect(screen.getByText("Confirm your password.")).toBeInTheDocument();
    expect(
      screen.getByText("You must accept the terms and privacy policy."),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Full name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("University ID")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Email address")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(
      screen.getByRole("checkbox", {
        name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
      }),
    ).toHaveAttribute("aria-invalid", "true");
  });

  it("disables submit and shows a loading state while the mock call is pending", async () => {
    const user = userEvent.setup();
    let resolvePending!: (result: AuthResult<SignUpField>) => void;

    const controlledRegister = () =>
      new Promise<AuthResult<SignUpField>>((resolve) => {
        resolvePending = resolve;
      });

    render(<SignUpForm onRegister={controlledRegister} />);

    await user.type(screen.getByLabelText("Full name"), "Nethmi Silva");
    await user.type(screen.getByLabelText("University ID"), "EN122401");
    await user.type(screen.getByLabelText("Email address"), "nethmi@uom.lk");
    await user.type(screen.getByLabelText("Password"), "SecurePass1");
    await user.type(screen.getByLabelText("Confirm password"), "SecurePass1");
    await user.click(
      screen.getByRole("checkbox", {
        name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
      }),
    );

    await user.click(screen.getByRole("button", { name: "Create account" }));

    const pendingButton = await screen.findByRole("button", {
      name: "Creating account…",
    });
    expect(pendingButton).toBeDisabled();
    expect(pendingButton).toHaveAttribute("aria-busy", "true");

    resolvePending({
      ok: true,
      user: {
        id: "mock-student-99",
        fullName: "Nethmi Silva",
        universityId: "EN122401",
        email: "nethmi@uom.lk",
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Account created for Nethmi Silva (EN122401).",
      );
    });
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).not.toBeDisabled();
  });

  it("accepts both a university ID and an email address on login", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const identifierInput = screen.getByLabelText("University ID or email");
    const passwordInput = screen.getByLabelText("Password");

    // 1. Log in with university ID
    await user.type(identifierInput, "en121385");
    await user.type(passwordInput, "UniDesk2026");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("status", {}, { timeout: 2500 }),
    ).toHaveTextContent("Signed in as Kavinda Perera (EN121385).");

    // 2. Log in with email address
    await user.clear(identifierInput);
    await user.clear(passwordInput);
    await user.type(identifierInput, "STUDENT@unidesk.lk");
    await user.type(passwordInput, "UniDesk2026");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("status", {}, { timeout: 2500 }),
    ).toHaveTextContent("Signed in as Kavinda Perera (EN121385).");
  });

  it("toggles password input type and updates aria-pressed on PasswordField", async () => {
    const user = userEvent.setup();
    render(<PasswordField label="Password" defaultValue="Secret123" />);

    const input = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Show password" });

    expect(input).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);

    const hideToggle = screen.getByRole("button", { name: "Hide password" });
    expect(input).toHaveAttribute("type", "text");
    expect(hideToggle).toHaveAttribute("aria-pressed", "true");

    await user.click(hideToggle);
    expect(input).toHaveAttribute("type", "password");
    expect(
      screen.getByRole("button", { name: "Show password" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("completes the full sign-up flow using the keyboard only", async () => {
    const user = userEvent.setup();
    render(<SignUpForm />);

    // 1. Full name
    await user.tab();
    expect(screen.getByLabelText("Full name")).toHaveFocus();
    await user.keyboard("Kasun Jayawardena");

    // 2. University ID
    await user.tab();
    expect(screen.getByLabelText("University ID")).toHaveFocus();
    await user.keyboard("en124509");

    // 3. Email address
    await user.tab();
    expect(screen.getByLabelText("Email address")).toHaveFocus();
    await user.keyboard("kasun@uom.lk");

    // 4. Password + skip password toggle
    await user.tab();
    expect(screen.getByLabelText("Password")).toHaveFocus();
    await user.keyboard("CampusPass9");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Show password" }),
    ).toHaveFocus();

    // 5. Confirm password + skip confirm password toggle
    await user.tab();
    expect(screen.getByLabelText("Confirm password")).toHaveFocus();
    await user.keyboard("CampusPass9");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Show confirm password" }),
    ).toHaveFocus();

    // 6. Terms checkbox via Spacebar
    await user.tab();
    const termsCheckbox = screen.getByRole("checkbox", {
      name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
    });
    expect(termsCheckbox).toHaveFocus();
    await user.keyboard(" ");
    expect(termsCheckbox).toBeChecked();

    // 7. Submit button via Enter
    await user.tab();
    const submitButton = screen.getByRole("button", { name: "Create account" });
    expect(submitButton).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(
      await screen.findByRole("status", {}, { timeout: 2500 }),
    ).toHaveTextContent("Account created for Kasun Jayawardena (EN124509).");
  });
});
