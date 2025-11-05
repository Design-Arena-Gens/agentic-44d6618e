import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";

type Credentials = {
  apiKey: string;
  apiSecret: string;
};

type AccountResponse = {
  makerCommission: number;
  takerCommission: number;
  buyerCommission: number;
  sellerCommission: number;
  canTrade: boolean;
  canWithdraw: boolean;
  canDeposit: boolean;
  accountType: string;
  balances: Array<{
    asset: string;
    free: string;
    locked: string;
  }>;
  updateTime: number;
};

const BINANCE_API_URL = "https://api.binance.com";

function resolveCredentials(body?: Partial<Credentials>): Credentials | null {
  const envApiKey = process.env.BINANCE_API_KEY;
  const envApiSecret = process.env.BINANCE_API_SECRET;

  if (body?.apiKey && body?.apiSecret) {
    return {
      apiKey: body.apiKey.trim(),
      apiSecret: body.apiSecret.trim(),
    };
  }

  if (envApiKey && envApiSecret) {
    return {
      apiKey: envApiKey,
      apiSecret: envApiSecret,
    };
  }

  return null;
}

async function fetchAccount(credentials: Credentials) {
  const timestamp = Date.now();
  const searchParams = new URLSearchParams({
    timestamp: timestamp.toString(),
    recvWindow: "5000",
  });

  const signature = crypto
    .createHmac("sha256", credentials.apiSecret)
    .update(searchParams.toString())
    .digest("hex");

  searchParams.append("signature", signature);

  const response = await fetch(
    `${BINANCE_API_URL}/api/v3/account?${searchParams.toString()}`,
    {
      headers: {
        "Content-Type": "application/json",
        "X-MBX-APIKEY": credentials.apiKey,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const raw = await response.text();
    let message = raw;
    try {
      const parsed = JSON.parse(raw) as { msg?: string; code?: number };
      message = parsed.msg ?? raw;
      if (parsed.code) {
        message = `[${parsed.code}] ${message}`;
      }
    } catch {
      // response wasn't JSON, fall back to raw string
    }

    throw new Error(message || "Unable to retrieve Binance account data.");
  }

  return (await response.json()) as AccountResponse;
}

export async function GET() {
  try {
    const credentials = resolveCredentials();
    if (!credentials) {
      return NextResponse.json(
        {
          error:
            "Server-side credentials are not configured. Provide API keys or set BINANCE_API_KEY and BINANCE_API_SECRET.",
        },
        { status: 400 },
      );
    }

    const account = await fetchAccount(credentials);
    return NextResponse.json({ account });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected error fetching Binance account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<Credentials>;
    const credentials = resolveCredentials(body);

    if (!credentials) {
      return NextResponse.json(
        {
          error:
            "API key and secret are required in the request body when no server credentials are configured.",
        },
        { status: 400 },
      );
    }

    const account = await fetchAccount(credentials);
    return NextResponse.json({ account });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected error fetching Binance account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
