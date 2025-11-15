import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const users = JSON.parse(raw || "[]");

    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid credentials." }, { status: 401 });
    }

    const cookieStore = cookies();
    cookieStore.set("session", user.id, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Sign in failed." }, { status: 500 });
  }
}
