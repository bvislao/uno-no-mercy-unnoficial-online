import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'UNO No Mercy API is running',
    timestamp: new Date().toISOString(),
    endpoints: {
      'POST /api/rooms': 'Create a new room',
      'GET /api/rooms?code=XXXXXX': 'Get room info',
      'POST /api/rooms/join': 'Join a room',
      'POST /api/game/start': 'Start the game',
      'POST /api/game/play-card': 'Play a card',
      'POST /api/game/draw': 'Draw a card',
      'POST /api/game/declare-uno': 'Declare UNO',
      'GET /api/test': 'This endpoint',
    },
    websocket: {
      status: 'running',
      port: 3001,
      url: process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001',
    },
  });
}
