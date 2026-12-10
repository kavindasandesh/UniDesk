import {
  loginSchema,
  signUpSchema,
  type LoginFormValues,
  type SignUpFormValues,
} from "@/lib/validation/auth";
import {
  findMockUserByIdentifier,
  findMockUserConflict,
  insertMockUser,
  toPublicMockUser,
  verifyMockUserSecret,
  type MockUserPublic,
} from "@/lib/mock/users";

export const GENERIC_LOGIN_ERROR =
  "University ID/email or password is incorrect.";

export const TAKEN_UNIVERSITY_ID_ERROR =
  "This university ID is already registered. If it is yours, log in or reset your password.";

const MOCK_NETWORK_DELAY_MS = 600;

export type AuthFieldErrors<TFields extends string> = Partial<
  Record<TFields, string>
>;

export type AuthResult<TFields extends string = string> =
  | {
      ok: true;
      user: MockUserPublic;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: AuthFieldErrors<TFields>;
    };

export type SignUpField =
  | "fullName"
  | "universityId"
  | "email"
  | "password"
  | "confirmPassword"
  | "acceptTerms";

export type LoginField = "identifier" | "password";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function signUp(
  input: SignUpFormValues,
): Promise<AuthResult<SignUpField>> {
  await wait(MOCK_NETWORK_DELAY_MS);

  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: AuthFieldErrors<SignUpField> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as SignUpField | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: "Please fix the highlighted fields and try again.",
      fieldErrors,
    };
  }

  const { fullName, universityId, email, password } = parsed.data;
  const conflict = findMockUserConflict({ universityId, email });

  if (conflict === "universityId") {
    return {
      ok: false,
      error: TAKEN_UNIVERSITY_ID_ERROR,
      fieldErrors: {
        universityId: TAKEN_UNIVERSITY_ID_ERROR,
      },
    };
  }

  if (conflict === "email") {
    return {
      ok: false,
      error: "An account with this email address already exists.",
      fieldErrors: {
        email: "This email address is already registered.",
      },
    };
  }

  const user = insertMockUser({
    fullName,
    universityId,
    email,
    secret: password,
  });

  return {
    ok: true,
    user,
  };
}

export async function logIn(
  input: LoginFormValues,
): Promise<AuthResult<LoginField>> {
  await wait(MOCK_NETWORK_DELAY_MS);

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  const user = findMockUserByIdentifier(parsed.data.identifier);
  if (!user || !verifyMockUserSecret(user, parsed.data.password)) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  return {
    ok: true,
    user: toPublicMockUser(user),
  };
}
