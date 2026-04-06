import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

const joinRoomSchema = z.object({
  roomCode: z.string().length(6),
  playerName: z.string().min(1).max(50),
});

const rooms = new Map<string, any>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = joinRoomSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { roomCode, playerName } = result.data;
    const roomData = rooms.get(roomCode);

    if (!roomData) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      );
    }

    if (roomData.players.length >= roomData.room.settings.maxPlayers) {
      return NextResponse.json(
        { success: false, error: 'Room is full' },
        { status: 400 }
      );
    }

    if (roomData.room.status !== 'waiting') {
      return NextResponse.json(
        { success: false, error: 'Game already started' },
        { status: 400 }
      );
    }

    const playerId = uuidv4();
    const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f59e0b'];
    const usedColors = new Set(roomData.players.map((p: any) => p.color));
    const availableColor = colors.find((c) => !usedColors.has(c)) || colors[0];

    const player = {
      id: playerId,
      roomId: roomData.room.id,
      name: playerName,
      color: availableColor,
      isHost: false,
      isReady: false,
      isConnected: true,
      lastSeen: new Date().toISOString(),
    };

    roomData.players.push(player);

    return NextResponse.json({
      success: true,
      data: {
        playerId,
        playerToken: uuidv4(),
        room: roomData.room,
        players: roomData.players,
        settings: roomData.room.settings,
      },
    });
  } catch (error) {
    console.error('Error joining room:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to join room' },
      { status: 500 }
    );
  }
}
