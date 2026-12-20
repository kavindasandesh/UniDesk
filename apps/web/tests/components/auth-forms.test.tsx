import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mockRouterPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/lib/api/auth", () => ({
  signUp: vi.fn(),
  logIn: vi.fn(),
}));

import { LoginForm } from "@/components/auth/LoginForm";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { PasswordField } from "@unidesk/ui/PasswordField";
import {
  GENERIC_LOGIN_ERROR,
  TAKEN_UNIVERSITY_ID_ERROR,
  type AuthServiceResult as AuthResult,
  type LoginField,
  type SignUpField,
} from "@/lib/auth/service";

describe("SignUpForm & LoginForm component behaviour", () => {
  it("accepts 'en121' on sign-up without validation error", async () => {
    const user = userEvent.setup();
    const mockRegister = vi.fn(
      async (): Promise<AuthResult<SignUpField>> => ({
        ok: true,
        user: {
          id: "mock-student-3",
          fullName: "Nethmi Silva",
          universityId: "EN121",
          email: "nethmi@uom.lk",
          role: "student",
        },
      }),
    );

    render(<SignUpForm onRegister={mockRegister} />);

    await user.type(screen.getByLabelText("Full name"), "Nethmi Silva");
    await user.type(screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i), "en121");
    await user.type(screen.getByLabelText("Email address"), "nethmi@uom.lk");
    await user.type(screen.getByLabelText("Password"), "SecurePass1");
    await user.type(screen.getByLabelText("Confirm password"), "SecurePass1");
    await user.click(
      screen.getByRole("checkbox", {
        name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
      }),
    );
    await user.click(screen.getByRole("button", { name: /Create account/i }));

    expect(
      await screen.findByRole("status"),
    ).toHaveTextContent("Account created for Nethmi Silva (EN121).");
    expect(mockRegister).toHaveBeenCalledWith(
      expect.objectContaining({ universityId: "EN121" }),
    );
  });

  it("normalises 'EN121', 'en121', and 'En121' to 'EN121' on login", async () => {
    const user = userEvent.setup();
    const mockAuth = vi.fn(
      async (): Promise<AuthResult<LoginField>> => ({
        ok: true,
        user: {
          id: "mock-student-2",
          fullName: "Amaya Fernando",
          universityId: "EN121",
          email: "amaya@unidesk.lk",
          role: "student",
        },
      }),
    );

    render(<LoginForm onAuthenticate={mockAuth} />);

    const identifierInput = screen.getByLabelText("University ID or email");
    const passwordInput = screen.getByLabelText("Password");
    const submitButton = screen.getByRole("button", { name: /Log in/i });

    for (const variant of ["EN121", "en121", "En121"]) {
      await user.clear(identifierInput);
      await user.clear(passwordInput);
      await user.type(identifierInput, variant);
      await user.type(passwordInput, "UniDesk2026");
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockAuth).toHaveBeenLastCalledWith({
          identifier: "EN121",
          password: "UniDesk2026",
        });
      });
    }
  });

  it("shows the taken ID message on sign-up and generic error on login failure", async () => {
    const user = userEvent.setup();

    const mockTakenRegister = vi.fn(
      async (): Promise<AuthResult<SignUpField>> => ({
        ok: false,
        error: TAKEN_UNIVERSITY_ID_ERROR,
        fieldErrors: { universityId: TAKEN_UNIVERSITY_ID_ERROR },
      }),
    );

    const { unmount } = render(<SignUpForm onRegister={mockTakenRegister} />);
    await user.type(screen.getByLabelText("Full name"), "Kavinda Perera");
    await user.type(screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i), "en121385");
    await user.type(screen.getByLabelText("Email address"), "new@uom.lk");
    await user.type(screen.getByLabelText("Password"), "SecurePass1");
    await user.type(screen.getByLabelText("Confirm password"), "SecurePass1");
    await user.click(
      screen.getByRole("checkbox", {
        name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
      }),
    );
    await user.click(screen.getByRole("button", { name: /Create account/i }));

    const alert = await screen.findByRole("alert", {}, { timeout: 2500 });
    expect(alert).toHaveTextContent(TAKEN_UNIVERSITY_ID_ERROR);
    expect(screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i)).toHaveFocus();
    unmount();

    const mockFailedLogin = vi.fn(
      async (): Promise<AuthResult<LoginField>> => ({
        ok: false,
        error: GENERIC_LOGIN_ERROR,
      }),
    );

    render(<LoginForm onAuthenticate={mockFailedLogin} />);
    await user.type(
      screen.getByLabelText("University ID or email"),
      "unknown999",
    );
    await user.type(screen.getByLabelText("Password"), "WrongPass1");
    await user.click(screen.getByRole("button", { name: /Log in/i }));

    const loginAlert = await screen.findByRole("alert", {}, { timeout: 2500 });
    expect(loginAlert).toHaveTextContent(GENERIC_LOGIN_ERROR);
    expect(screen.getByLabelText("University ID or email")).toHaveFocus();
  });

  it("moves focus to the first invalid field after a failed submit", async () => {
    const user = userEvent.setup();
    const mockKeyboardRegister = vi.fn(
      async (): Promise<AuthResult<SignUpField>> => ({
        ok: true,
        user: {
          id: "u-kb-1",
          fullName: "Kasun Jayawardena",
          universityId: "EN999",
          email: "kasun@uom.lk",
          role: "student",
        },
      }),
    );

    render(<SignUpForm onRegister={mockKeyboardRegister} />);

    // Leave fullName empty and submit -> focus moves to fullName
    await user.click(screen.getByRole("button", { name: /Create account/i }));
    await waitFor(() => {
      expect(screen.getByLabelText("Full name")).toHaveFocus();
    });

    // Fill fullName, leave universityId empty -> focus moves to universityId
    await user.type(screen.getByLabelText("Full name"), "Kasun Jayawardena");
    await user.click(screen.getByRole("button", { name: /Create account/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i)).toHaveFocus();
    });
  });

  it("toggles password visibility and completes sign-up with keyboard only", async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <PasswordField label="Password" defaultValue="Secret123" />,
    );
    const input = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(input).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toHaveAttribute("aria-pressed", "true");
    unmount();

    const mockKeyboardRegister = vi.fn(
      async (): Promise<AuthResult<SignUpField>> => ({
        ok: true,
        user: {
          id: "u-kb-1",
          fullName: "Kasun Jayawardena",
          universityId: "EN999",
          email: "kasun@uom.lk",
          role: "student",
        },
      }),
    );

    render(<SignUpForm onRegister={mockKeyboardRegister} />);
    await user.tab();
    expect(screen.getByRole("radio", { name: "Student" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("radio", { name: "Lecturer" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("radio", { name: "Mentor" })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Full name")).toHaveFocus();
    await user.keyboard("Kasun Jayawardena");

    await user.tab();
    expect(screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i)).toHaveFocus();
    await user.keyboard("en-999");

    await user.tab();
    expect(screen.getByLabelText("Email address")).toHaveFocus();
    await user.keyboard("kasun@uom.lk");

    await user.tab();
    expect(screen.getByLabelText("Password")).toHaveFocus();
    await user.keyboard("CampusPass9");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Show password" }),
    ).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText("Confirm password")).toHaveFocus();
    await user.keyboard("CampusPass9");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Show confirm password" }),
    ).toHaveFocus();

    await user.tab();
    const termsCheckbox = screen.getByRole("checkbox", {
      name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
    });
    expect(termsCheckbox).toHaveFocus();
    await user.keyboard(" ");
    expect(termsCheckbox).toBeChecked();

    await user.tab();
    expect(
      screen.getByRole("button", { name: /Create account/i }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(
      await screen.findByRole("status", {}, { timeout: 2500 }),
    ).toHaveTextContent("Account created for Kasun Jayawardena (EN999).");
    expect(mockRouterPush).toHaveBeenCalledWith("/check-email");
  });

  it("hides University ID for lecturer and mentor roles and submits with email only", async () => {
    const user = userEvent.setup();
    const mockRoleRegister = vi.fn(
      async (): Promise<AuthResult<SignUpField>> => ({
        ok: true,
        user: {
          id: "u-lec-1",
          fullName: "Dr. Nimal Silva",
          universityId: null,
          email: "nimal@uom.lk",
          role: "lecturer",
        },
      }),
    );

    render(<SignUpForm onRegister={mockRoleRegister} />);
    expect(
      screen.getByLabelText(/^University ID(?: \/ Registration No)?$/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Lecturer" }));
    expect(
      screen.queryByLabelText(/^University ID(?: \/ Registration No)?$/i),
    ).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Full name"), "Dr. Nimal Silva");
    await user.type(screen.getByLabelText("Email address"), "nimal@uom.lk");
    await user.type(screen.getByLabelText("Password"), "CampusPass9");
    await user.type(screen.getByLabelText("Confirm password"), "CampusPass9");
    await user.click(
      screen.getByRole("checkbox", {
        name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
      }),
    );
    await user.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockRoleRegister).toHaveBeenCalledWith(
        expect.objectContaining({
          role: "lecturer",
          fullName: "Dr. Nimal Silva",
          universityId: "",
          email: "nimal@uom.lk",
        }),
      );
    });
  });
});
