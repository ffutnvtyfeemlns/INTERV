import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

export async function GET() {
  try {
    const cookieStore = cookies();
    const session = cookieStore.get("session")?.value;
    if (!session) return NextResponse.json({ success: true, user: null });

    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const users = JSON.parse(raw || "[]");

    const user = users.find((u: any) => u.id === session);
    if (!user) return NextResponse.json({ success: true, user: null });

    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Failed to fetch current user." }, { status: 500 });
  }
}
