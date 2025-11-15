"use server";

import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

async function readUsers() {
  const raw = await fs.readFile(USERS_FILE, "utf-8");
  return JSON.parse(raw || "[]");
}

async function writeUsers(users: any[]) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

// Session duration (1 week)
const SESSION_DURATION = 60 * 60 * 24 * 7;

export async function setSessionCookie(userId: string) {
  const cookieStore = cookies();
  cookieStore.set("session", userId, {
    maxAge: SESSION_DURATION,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
}

export async function signUp(params: SignUpParams | any) {
  // Accept old shape (uid) but prefer name/email/password
  const name = params.name || "";
  const email = params.email;
  const password = params.password || "";

  try {
    const users = await readUsers();
    if (users.find((u: any) => u.email === email)) {
      return { success: false, message: "User already exists. Please sign in." };
    }

    const id = params.uid || Date.now().toString();
    users.push({ id, name, email, password });
    await writeUsers(users);

    return { success: true, message: "Account created successfully. Please sign in.", user: { id, name, email } };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Failed to create account. Please try again." };
  }
}

export async function signIn(params: SignInParams | any) {
  const email = params.email;
  const password = params.password || params.idToken || "";

  try {
    const users = await readUsers();
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) return { success: false, message: "User does not exist or invalid credentials." };

    await setSessionCookie(user.id);
    return { success: true, user: { id: user.id, name: user.name, email: user.email } };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Failed to log into account. Please try again." };
  }
}

export async function signOut() {
  const cookieStore = cookies();
  cookieStore.delete("session");
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;

  try {
    const users = await readUsers();
    const user = users.find((u: any) => u.id === session);
    if (!user) return null;
    return { id: user.id, name: user.name, email: user.email } as User;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function isAuthenticated() {
  const user = await getCurrentUser();
  return !!user;
}
