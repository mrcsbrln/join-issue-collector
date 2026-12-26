import { NextRequest, NextResponse } from "next/server";
import { hasValidApiKey } from "@/lib/apiKey";
import { reserveTicketSlot } from "@/lib/dailyLimit";

// The workflow calls this once per mail, before the AI call. Every mail uses up a
// slot, also one that never becomes a ticket.
export async function POST(request: NextRequest) {
  if (!hasValidApiKey(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await reserveTicketSlot());
  } catch {
    return NextResponse.json(
      { error: "Failed to reserve a slot" },
      { status: 500 },
    );
  }
}
