# UNO No Mercy

A real-time multiplayer UNO card game with brutal "No Mercy" house rules, built with Next.js, TypeScript, Socket.io, and TailwindCSS.

![Next.js](https://img.shields.io/badge/Next.js-16.2-black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)
![Socket.io](https://img.shields.io/badge/Socket.io-4.x-green)

## Features

### Core Gameplay
- **Real-time Multiplayer**: Up to 6 players per match
- **WebSocket Communication**: Low-latency bidirectional sync via Socket.io
- **Server-Authoritative**: All game logic runs on server to prevent cheating
- **Deterministic Engine**: Pure functions for deck generation, shuffling, and turn resolution

### No Mercy Rules
- **Stackable Penalties**: +2 and +4 cards can be stacked
- **Chainable Effects**: Skip and Reverse cards can chain
- **Reverse as Skip**: In 2-player mode, Reverse acts as Skip
- **Forced Draw**: Draw until playable card found
- **Strict UNO**: Must declare UNO, or draw 4 cards penalty
- **7-0 Rule**: 7 swaps hands, 0 passes to left

### Technical Features
- **State Machine**: WAITING → STARTED → IN_TURN → RESOLVING_EFFECTS → FINISHED
- **Optimistic UI**: Immediate feedback with server reconciliation
- **Zustand State Management**: Efficient client-side state
- **Framer Motion Animations**: Smooth card interactions
- **Responsive Design**: Desktop-first, mobile-friendly

## Prerequisites

- Node.js 18+
- npm or yarn

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd new-uno-online

# Install dependencies for main app
npm install

# Install dependencies for Socket.io server
cd server && npm install
cd ..
```

## Environment Setup

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

For local development without Supabase, you can use placeholder values.

## Running the Application

The application requires **two servers** running simultaneously:

### Terminal 1: Socket.io Server (WebSocket)

```bash
cd server
npm run dev
```

The Socket.io server will start on port **3001**.

### Terminal 2: Next.js Application

```bash
npm run dev
```

The Next.js application will start on port **3000**.

### Access the Application

Open your browser and navigate to: **http://localhost:3000**

## Quick Start Script

Create a `start.sh` script for convenience:

```bash
#!/bin/bash
echo "Starting UNO No Mercy servers..."

# Start Socket.io server in background
cd server && npm run dev &
SERVER_PID=$!

# Wait for server to start
sleep 2

# Start Next.js dev server
cd .. && npm run dev

# Cleanup on exit
trap "kill $SERVER_PID 2>/dev/null" EXIT
```

Make it executable and run:

```bash
chmod +x start.sh
./start.sh
```

## Project Structure

```
new-uno-online/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx           # Landing page
│   │   ├── room/[roomCode]/   # Lobby page
│   │   ├── game/[roomCode]/   # Game page
│   │   └── api/               # REST API endpoints
│   ├── components/
│   │   ├── ui/               # Reusable UI (Button, Input)
│   │   ├── game/             # Game components (Card, GameBoard)
│   │   └── lobby/            # Lobby components (PlayerList)
│   ├── lib/
│   │   ├── game-engine/      # Pure function game logic
│   │   ├── socket/           # Socket.io client
│   │   └── supabase/         # Database client & schema
│   ├── store/                 # Zustand stores
│   ├── hooks/                 # Custom React hooks
│   └── types/                 # TypeScript definitions
├── server/
│   ├── src/index.ts           # Socket.io server
│   └── package.json
├── SPEC.md                   # Full design specification
└── README.md
```

## Architecture

### WebSocket Event Flow

#### Client → Server Events
| Event | Description |
|-------|-------------|
| `join_room` | Player joins a room |
| `leave_room` | Player leaves a room |
| `start_game` | Host starts the game |
| `play_card` | Player plays a card |
| `draw_card` | Player draws a card |
| `declare_uno` | Player declares UNO |
| `challenge_uno` | Challenge another's UNO |
| `ready_up` | Toggle ready state |
| `kick_player` | Host kicks a player |

#### Server → Client Events
| Event | Description |
|-------|-------------|
| `room_joined` | Successfully joined room |
| `player_joined` | New player joined |
| `player_left` | Player left/disconnected |
| `game_started` | Game has started |
| `state_updated` | Game state changed |
| `card_played` | Card was played |
| `cards_drawn` | Cards were drawn |
| `turn_changed` | Turn changed |
| `uno_called` | UNO was declared |
| `uno_failed` | UNO penalty applied |
| `game_over` | Game finished |

### Game State Machine

```
WAITING ─────────► STARTED ─────────► IN_TURN
   │                  │                  │
   │                  │                  ▼
   │                  │           RESOLVING_EFFECTS
   │                  │                  │
   │                  │                  ▼
   │                  └──────────────────┤
   │                                     │
   ▼                                     ▼
FINISHED ◄──────────────────────────────┘
```

## Database Setup (Optional)

For persistence, set up Supabase:

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the schema from `src/lib/supabase/schema.sql` in the Supabase SQL Editor
3. Copy your project URL and anon key to `.env.local`

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/rooms` | POST | Create a new room |
| `/api/rooms` | GET | Get room info |
| `/api/rooms/join` | POST | Join a room |
| `/api/game/start` | POST | Start the game |
| `/api/game/play-card` | POST | Play a card |
| `/api/game/draw` | POST | Draw a card |
| `/api/game/declare-uno` | POST | Declare UNO |

## Building for Production

```bash
# Build the Next.js app
npm run build

# Start production server
npm start
```

For production WebSocket support, deploy the Socket.io server separately:

```bash
cd server
npm run build
npm start
```

## Deployment

### Vercel (Frontend)

```bash
vercel deploy
```

Note: Vercel doesn't support persistent WebSocket connections natively. For production, consider:
- Deploy Socket.io server to a VPS or cloud service
- Use a service like Pusher or Ably for WebSockets
- Use Vercel's Edge Functions with WebSocket support (Beta)

## Troubleshooting

### WebSocket Connection Errors

If you see "websocket error":
1. Make sure the Socket.io server is running on port 3001
2. Check that `NEXT_PUBLIC_SOCKET_URL` in `.env.local` points to the correct address
3. Verify CORS settings in `server/src/index.ts` match your frontend URL

### Port Already in Use

If port 3001 is already in use:

```bash
# Find and kill the process
lsof -ti :3001 | xargs kill -9
```

### Supabase Connection Issues

1. Verify your Supabase URL and anon key are correct
2. Check that RLS policies allow public access (for development)
3. Ensure your Supabase project is not paused

## Future Enhancements

- [ ] AI players with difficulty levels
- [ ] Ranking/ELO system
- [ ] Match history
- [ ] Sound effects and music
- [ ] Dark/Light theme toggle
- [ ] Spectator mode
- [ ] Mobile native app
- [ ] Tournament mode

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - See LICENSE file for details.

## Acknowledgments

- UNO® is a registered trademark of Mattel, Inc.
- Built with Next.js, Socket.io, and Framer Motion
- Design inspired by neon arcade aesthetics
