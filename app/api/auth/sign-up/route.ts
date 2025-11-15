import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();

    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const users = JSON.parse(raw || "[]");

    const exists = users.find((u: any) => u.email === email);
    if (exists) {
      return NextResponse.json({ success: false, message: "User already exists." }, { status: 400 });
    }

    const id = Date.now().toString();
    const newUser = { id, name, email, password };

    users.push(newUser);
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");

    return NextResponse.json({ success: true, user: { id, name, email } }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Failed to create user." }, { status: 500 });
  }
}
