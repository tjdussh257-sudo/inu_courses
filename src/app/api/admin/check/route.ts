import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUserAdminAllowed } from "@/lib/adminAuth";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ isAdmin: false }, { status: 200 });
    }

    const isAdmin = isUserAdminAllowed(user.id);
    return NextResponse.json({ isAdmin }, { status: 200 });
  } catch (error) {
    console.error("Admin check error:", error);
    return NextResponse.json({ isAdmin: false }, { status: 200 });
  }
}
