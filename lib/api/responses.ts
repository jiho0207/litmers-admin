import { NextResponse } from 'next/server';

export const success = <T>(data: T, init?: ResponseInit) => {
  return NextResponse.json(
    {
      data,
    },
    {
      status: init?.status ?? 200,
      headers: init?.headers,
    }
  );
};

export const failure = (status: number, message: string, details?: unknown) => {
  return NextResponse.json(
    {
      error: {
        message,
        details,
      },
    },
    { status }
  );
};

