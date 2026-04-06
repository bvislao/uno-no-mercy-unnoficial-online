import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const playCardSchema = z.object({
  roomCode: z.string().length(6),
  playerId: z.string(),
  cardId: z.string(),
  chosenColor: z.enum(['red', 'blue', 'green', 'yellow']).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = playCardSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { roomCode, playerId, cardId, chosenColor } = result.data;

    return NextResponse.json({
      success: true,
      data: {
        message: 'Card played successfully',
        cardId,
        chosenColor,
      },
    });
  } catch (error) {
    console.error('Error playing card:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to play card' },
      { status: 500 }
    );
  }
}
