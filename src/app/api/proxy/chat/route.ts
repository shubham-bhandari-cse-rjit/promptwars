import { NextRequest, NextResponse } from "next/server";
import {
  executeFirewallChat,
  FirewallApiError,
  formatGeminiError,
} from "@/lib/firewall";
import { ProxyChatRequest } from "@/types/firewall";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ProxyChatRequest>;

    if (!body || typeof body.prompt !== "string" || !body.prompt.trim()) {
      return NextResponse.json(
        { error: "Request body must include a non-empty 'prompt' string." },
        { status: 400 }
      );
    }

    const mode = body.mode === "unprotected" ? "unprotected" : "protected";

    const result = await executeFirewallChat({
      prompt: body.prompt,
      mode,
      customSystemPrompt:
        typeof body.customSystemPrompt === "string"
          ? body.customSystemPrompt
          : undefined,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof FirewallApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const formatted = formatGeminiError(error);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
