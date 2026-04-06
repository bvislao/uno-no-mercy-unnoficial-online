import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const startGameSchema = z.object({
  roomCode: z.string().length(6),
  playerId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = startGameSchema.safeParse(body);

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
        message: 'Game started successfully',
      },
    });
  } catch (error) {
    console.error('Error starting game:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to start game' },
      { status: 500 }
    );
  }
}
