import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

const createRoomSchema = z.object({
  playerName: z.string().min(1).max(50),
  settings: z.object({
    maxPlayers: z.number().min(2).max(6).optional(),
    turnTimer: z.number().nullable().optional(),
    noMercyRules: z.boolean().optional(),
    sevenZeroRule: z.boolean().optional(),
  }).optional(),
});

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

const rooms = new Map<string, any>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = createRoomSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { playerName, settings } = result.data;
    const roomCode = generateRoomCode();
    const playerId = uuidv4();

    const room = {
      id: uuidv4(),
      code: roomCode,
      hostId: playerId,
      settings: {
        maxPlayers: settings?.maxPlayers || 6,
        turnTimer: settings?.turnTimer ?? null,
        noMercyRules: settings?.noMercyRules ?? true,
        sevenZeroRule: settings?.sevenZeroRule ?? true,
      },
      status: 'waiting',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const player = {
      id: playerId,
      roomId: room.id,
      name: playerName,
      color: '#ef4444',
      isHost: true,
      isReady: false,
      isConnected: true,
      lastSeen: new Date().toISOString(),
    };

    rooms.set(roomCode, {
      room,
      players: [player],
    });

    return NextResponse.json({
      success: true,
      data: {
        roomCode,
        playerId,
        playerToken: uuidv4(),
      },
    });
  } catch (error) {
    console.error('Error creating room:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create room' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const roomCode = searchParams.get('code');

  if (!roomCode) {
    return NextResponse.json(
      { success: false, error: 'Room code required' },
      { status: 400 }
    );
  }

  const roomData = rooms.get(roomCode);

  if (!roomData) {
    return NextResponse.json(
      { success: false, error: 'Room not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      room: roomData.room,
      players: roomData.players,
      settings: roomData.room.settings,
    },
  });
}
