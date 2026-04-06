import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const declareUnoSchema = z.object({
  roomCode: z.string().length(6),
  playerId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = declareUnoSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { roomCode, playerId } = result.data;

    return NextResponse.json({
      success: true,
      data: {
        message: 'UNO declared successfully',
      },
    });
  } catch (error) {
    console.error('Error declaring UNO:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to declare UNO' },
      { status: 500 }
    );
  }
}
