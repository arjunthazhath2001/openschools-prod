import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Accept either { path: string } or { paths: string[] }
    const paths: string[] = body.paths ?? (body.path ? [body.path] : []);
    if (!paths.length) {
      return NextResponse.json({ error: "path or paths required" }, { status: 400 });
    }
    for (const p of paths) {
      if (typeof p === "string") revalidatePath(p);
    }
    return NextResponse.json({ revalidated: true, paths });
  } catch {
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }
}
