
export interface MockUser {
  id: string;
  fullName: string;
  email: string | null;
  accountType: "student" | "guest";
}

interface MockAccount {
  fullName: string;
  email: string;
  password: string;
}

let mockAccounts: MockAccount[] = [
  {
    fullName: "Demo Student",
    email: "student@pharmedu.demo",
    password: "PharmEdu123!",
  },
];

export async function mockSignIn(
  email: string,
  password: string
): Promise<MockUser> {
  await new Promise((resolve) => setTimeout(resolve, 600));

  const account = mockAccounts.find(
    (user) =>
      user.email.toLowerCase() === email.trim().toLowerCase() &&
      user.password === password
  );

  if (!account) {
    throw new Error("Incorrect email address or password.");
  }

  return {
    id: `student_${account.email}`,
    fullName: account.fullName,
    email: account.email,
    accountType: "student",
  };
}

export async function mockSignUp(
  fullName: string,
  email: string,
  password: string
): Promise<MockUser> {
  await new Promise((resolve) => setTimeout(resolve, 600));

  const normalizedEmail = email.trim().toLowerCase();

  const exists = mockAccounts.some(
    (user) => user.email.toLowerCase() === normalizedEmail
  );

  if (exists) {
    throw new Error("An account with this email already exists.");
  }

  const newAccount: MockAccount = {
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
  };

  mockAccounts.push(newAccount);

  return {
    id: `student_${normalizedEmail}`,
    fullName: newAccount.fullName,
    email: normalizedEmail,
    accountType: "student",
  };
}

export async function mockGuestLogin(): Promise<MockUser> {
  await new Promise((resolve) => setTimeout(resolve, 400));

  return {
    id: `guest_${Date.now()}`,
    fullName: "Guest Student",
    email: null,
    accountType: "guest",
  };
}
