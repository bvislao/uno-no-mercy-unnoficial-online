# UNO No Mercy - Production Specification

## 1. Concept & Vision

**UNO No Mercy** is a high-stakes, real-time multiplayer card game that takes the classic UNO experience to new heights with brutal house rules designed to maximize chaos and tension. Unlike casual UNO games, "No Mercy" rewards strategic thinking under pressure while punishing mistakes severely. The experience should feel like a high-stakes poker game meets arcade intensity—every card played has weight, every turn matters, and victory requires both skill and nerve.

The visual aesthetic channels **neon arcade nostalgia**—deep blacks and rich purples with electric card colors that pop against dark backgrounds, punctuated by glowing effects and satisfying animations that make every interaction feel impactful.

## 2. Design Language

### Aesthetic Direction
**Neon Arcade Noir** — A fusion of 80s arcade aesthetics with modern dark mode sophistication. Think glowing neon signs in a smoky backroom, CRT monitor warmth, and the electric tension of a midnight poker game.

### Color Palette
```
Primary Background:    #0a0a0f (near-black with blue undertone)
Secondary Background:  #1a1a2e (dark purple-gray)
Surface:              #16213e (deep navy)
Card Red:             #ef4444 (bright red)
Card Blue:            #3b82f6 (electric blue)
Card Green:           #22c55e (neon green)
Card Yellow:          #eab308 (electric yellow)
Wild Purple:          #a855f7 (vivid purple)
Wild Gold:             #f59e0b (amber gold)
Accent Glow:          #06b6d4 (cyan glow)
Danger:               #dc2626 (blood red)
Success:              #10b981 (emerald)
Text Primary:         #f8fafc (off-white)
Text Secondary:       #94a3b8 (muted gray)
Text Muted:           #64748b (dim gray)
```

### Typography
- **Headings**: `Orbitron` (Google Font) — Futuristic, geometric, perfect for arcade aesthetic
- **Body**: `Inter` (Google Font) — Clean, highly legible, modern
- **Monospace/Codes**: `JetBrains Mono` (Google Font) — For room codes and technical elements

### Spatial System
- Base unit: 4px
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96
- Border radius: 4px (buttons), 8px (cards), 12px (panels), 16px (modals)
- Card dimensions: 80px × 112px (desktop), 60px × 84px (mobile)

### Motion Philosophy
- **Card plays**: Quick spring animation (200ms) with slight overshoot
- **Card draws**: Slide from deck with stagger (50ms between cards)
- **Turn transitions**: Smooth glow pulse on active player indicator
- **UNO alerts**: Screen shake + glow burst
- **Penalties**: Dramatic red pulse + screen vignette
- **Hover states**: Scale 1.05 + subtle glow lift
- **Page transitions**: Fade + slide (300ms ease-out)

### Visual Assets
- **Icons**: Lucide React (consistent, modern line icons)
- **Card backs**: Custom SVG pattern with geometric UNO logo
- **Decorative**: Subtle grid pattern overlay, ambient glow orbs, particle effects on major events

## 3. Layout & Structure

### Page Architecture

#### Landing/Home Page (`/`)
- Hero section with animated UNO No Mercy logo
- Quick action buttons: "Create Room" | "Join Room"
- Brief rule highlights with expandable accordion
- Ambient animated background (floating card silhouettes)

#### Lobby Page (`/room/[roomCode]`)
- Room code prominently displayed with copy functionality
- Player grid showing all connected players with status indicators
- Host controls panel (visible only to host)
- Chat sidebar for player communication
- "Ready" toggle for each player
- Start button (enabled when all players ready, minimum 2)

#### Game Page (`/game/[roomCode]`)
- Central discard pile (largest, most prominent)
- Current player indicator with glow effect
- Player hands arranged around the table (responsive to player count)
- Draw pile with stacked card visual
- Action bar showing current effect stack
- UNO button (flashing when player has 2 cards)
- Score/status sidebar
- Turn timer (if enabled)

#### Spectator Mode
- Read-only view of the game
- Player names visible but no controls
- Full game history visible

### Responsive Strategy
- **Desktop (1024px+)**: Full table layout, all players visible around board
- **Tablet (768px-1023px)**: Compact layout, horizontally scrollable player hands
- **Mobile (< 768px)**: Bottom sheet for own hand, swipe between player views

## 4. Features & Interactions

### Lobby System

#### Room Creation
- Generate unique 6-character alphanumeric code
- First player becomes host automatically
- Room settings: max players (2-6), turn timer (off/15/30/60s), rules variant
- Shareable link format: `/room/ABC123`

#### Room Joining
- Enter room code or use direct link
- Validate room exists and has space
- Assign random color avatar to player
- Notify all players of new arrival

#### Host Controls
- Kick players (with confirmation)
- Start game (when conditions met)
- Cancel game / return to lobby
- Adjust settings mid-game (before first card)

#### Player List Updates
- Real-time via WebSocket
- Join animation: player card slides in
- Leave animation: player card fades out with notification
- Reconnection: player card pulses to indicate reconnected

### Game Rules - "No Mercy" Variant

#### Standard Rules
- Match card by color, number, or symbol
- First player to empty hand wins
- Last place player becomes "Mercy King" (loses, gets shame badge)

#### No Mercy Special Rules

**1. Stackable Penalties**
- +2 cards can be stacked: if player has +2, they can play it instead of drawing
- Chain continues until someone can't stack
- Last player who couldn't stack draws all accumulated cards
- +4 follows same rules but requires valid hand (at least one +4)

**2. Chainable Effects**
- Skip and Reverse can chain: play skip → next player can play skip → etc.
- Chain ends when someone plays a non-effect card
- Maximum chain length: unlimited (strategic chaos)

**3. Reverse as Skip (2 Players)**
- When only 2 players remain, Reverse acts as Skip
- Both players see clear indicator of this rule

**4. Forced Draw Rule**
- If no playable card in hand, must draw until playable card found
- Drawn cards that are unplayable are added to hand (no choice)
- Only one pass allowed per turn (if first drawn card playable, must play it)

**5. UNO Penalty (Strict)**
- Must declare "UNO" immediately when playing second-to-last card
- Failure to declare results in drawing 4 cards
- Calling false UNO (having more than one card) = 4 cards
- Other players can "challenge" UNO call (if they suspect false call)

**6. Turn Timers (Optional)**
- Configurable: 15s, 30s, 60s, or unlimited
- Timeout = auto-play first valid card or draw
- 3 consecutive timeouts = auto-forfeit

**7. 7-0 Rule**
- When a 7 is played, swap hands with another player
- When a 0 is played, everyone passes cards to left
- Swap partners are randomized if odd number of players

#### Move Validation
- Server-authoritative: all moves validated server-side
- Client-side preview for immediate feedback
- Invalid moves show clear error toast
- Prevent rapid-fire clicks (cooldown after action)

### Interaction Details

#### Card Selection
- **Click**: Select card for play (highlight)
- **Double-click**: Auto-play if valid
- **Drag**: Drag card to discard pile
- **Hover**: Card lifts slightly, shows enlarged preview
- **Invalid hover**: Subtle red tint, cursor change

#### Card Playing
- Valid play: Card animates to discard pile, satisfying "whoosh"
- Invalid play: Card snaps back, error shake, red flash
- Effect cards: Additional animation for effect (skip zap, reverse swirl, +2/4 pile grows)

#### Drawing Cards
- Click draw pile
- Cards animate from deck to hand (staggered)
- If forced draw: red overlay, "FORCED DRAW" text

#### UNO Button
- Appears when hand = 2 cards
- Pulses with warning glow
- Must click to confirm UNO call
- Failure: 4-card penalty with dramatic effect

### Edge Cases & Error Handling
- Player disconnect: 60s grace period, then AI takes over or forfeit
- Network hiccup: Optimistic UI with server reconciliation
- Invalid game state: Auto-recovery to last known good state
- Browser close: Attempt reconnect, graceful handling

## 5. Component Inventory

### Core Components

#### `<Card />`
- **States**: in-deck, in-hand, in-hand-hovered, selected, playing, in-discard, disabled
- **Variants**: numbered (0-9), skip, reverse, +2, +4, wild, wild-shuffle
- **Props**: card data, onClick, onDrag, isSelected, isPlayable, isCurrentPlayer
- **Visual**: 3D transform on hover, glow effect when playable

#### `<CardHand />`
- **Props**: cards array, playerId, isCurrentPlayer, orientation
- **Layout**: Fanned card arrangement, centered
- **States**: normal, active (can play), frozen (skip turn), winning

#### `<PlayerAvatar />`
- **Props**: player data, isHost, isCurrentTurn, isReady, cardCount
- **States**: waiting, ready, playing, winner, loser, disconnected
- **Shows**: Avatar color, name, card count badge, turn indicator

#### `<DiscardPile />`
- **Shows**: Top card (prominent), stack depth indicator
- **Animations**: Card landing, effect flash
- **Shows**: Current color requirement prominently

#### `<DrawPile />`
- **Shows**: Stacked card visual (depth = cards remaining)
- **Click**: Triggers draw action
- **Shows**: Cards remaining count

#### `<GameBoard />`
- **Layout**: Central discard, draw pile, player hands arranged around
- **Responsive**: Adapts to player count (2-6)
- **Shows**: Turn indicator, effect stack, score

#### `<Lobby />`
- **Room code display** with copy button
- **Player list** with ready states
- **Chat panel** for player messages
- **Host controls** (conditional)
- **Start button** (conditional)

#### `<UNOButton />`
- **States**: hidden, visible (pulsing), pressed, confirmed
- **Position**: Fixed near player's hand
- **Animation**: Pulsing glow, satisfying click feedback

#### `<TurnTimer />`
- **Visual**: Circular progress indicator
- **States**: running, warning (< 5s), timeout
- **Animation**: Smooth countdown, color change at warning

#### `<EffectStack />`
- **Shows**: Accumulated +2/+4 cards pending
- **Visual**: Growing stack near discard pile
- **Animation**: Cards added with impact effect

#### `<Toast />`
- **Types**: info, success, warning, error
- **Animation**: Slide in from top-right, auto-dismiss
- **Stacking**: Multiple toasts stack vertically

### Form Components

#### `<Button />`
- **Variants**: primary, secondary, danger, ghost
- **Sizes**: sm, md, lg
- **States**: default, hover, active, disabled, loading
- **Loading**: Spinner replaces text

#### `<Input />`
- **States**: default, focus, error, disabled
- **Variants**: text, code (monospace), search
- **Validation**: Real-time error messages

#### `<Modal />`
- **Variants**: default, confirm, alert
- **Animations**: Backdrop fade, modal scale-in
- **Close**: Click outside, X button, escape key

## 6. Technical Approach

### Framework & Architecture

#### Frontend Stack
- **Next.js 14+** (App Router)
- **TypeScript** (strict mode)
- **TailwindCSS** (custom config with design tokens)
- **Framer Motion** (animations)
- **Zustand** (state management)
- **Socket.io Client** (real-time communication)
- **React DnD** or custom drag-drop (card interactions)

#### Backend Stack
- **Next.js API Routes** (REST endpoints)
- **Socket.io Server** (WebSocket layer)
- **Supabase** (PostgreSQL database)
- **Custom Node server** for Socket.io (runs alongside Next.js)

#### Deployment Architecture
```
Vercel (Frontend + API Routes)
├── next.config.js with standalone output
└── Custom server for Socket.io
    └── Socket.io Server (WebSocket)
        └── Supabase (Database)
```

### API Design

#### REST Endpoints

**Room Management**
```
POST /api/rooms/create
  Request: { playerName: string, settings?: RoomSettings }
  Response: { roomCode: string, playerId: string, playerToken: string }

POST /api/rooms/join
  Request: { roomCode: string, playerName: string }
  Response: { playerId: string, playerToken: string, gameState: GameState }

GET /api/rooms/[roomCode]
  Response: { room: Room, players: Player[], settings: RoomSettings }

DELETE /api/rooms/[roomCode]/leave
  Request: { playerId: string }
  Response: { success: boolean }
```

**Game Actions**
```
POST /api/game/start
  Request: { roomCode: string, playerId: string }
  Response: { gameState: GameState }

POST /api/game/play-card
  Request: { roomCode: string, playerId: string, cardId: string, chosenColor?: Color }
  Response: { gameState: GameState }

POST /api/game/draw
  Request: { roomCode: string, playerId: string }
  Response: { gameState: GameState, cardsDrawn: Card[] }

POST /api/game/declare-uno
  Request: { roomCode: string, playerId: string }
  Response: { success: boolean }

POST /api/game/challenge-uno
  Request: { roomCode: string, challengerId: string, targetId: string }
  Response: { success: boolean, cardsDrawn?: number }
```

#### WebSocket Events

**Client → Server**
```
join_room { roomCode, playerId }
leave_room { roomCode, playerId }
start_game { roomCode, playerId }
play_card { roomCode, playerId, cardId, chosenColor? }
draw_card { roomCode, playerId }
declare_uno { roomCode, playerId }
challenge_uno { roomCode, challengerId, targetId }
ready_up { roomCode, playerId, isReady }
kick_player { roomCode, hostId, targetId }
```

**Server → Client**
```
room_joined { room, players, settings }
room_updated { players, settings }
player_joined { player }
player_left { playerId, reason }
player_ready { playerId, isReady }
game_started { gameState }
state_updated { gameState, event }
card_played { playerId, card, gameState }
cards_drawn { playerId, count, cards, gameState }
turn_changed { nextPlayerId, timeRemaining }
uno_called { playerId }
uno_challenged { challengerId, targetId, success }
uno_failed { playerId, penalty }
effect_stacked { effect, stackCount }
reverse_chain { chainLength }
game_over { winnerId, rankings, finalState }
error { code, message }
```

### Data Model

#### Room
```typescript
{
  id: string
  code: string (unique, 6 chars)
  hostId: string
  settings: RoomSettings
  status: 'waiting' | 'starting' | 'playing' | 'finished'
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Player
```typescript
{
  id: string
  roomId: string
  name: string
  color: string (avatar color)
  isHost: boolean
  isReady: boolean
  isConnected: boolean
  lastSeen: timestamp
}
```

#### GameState
```typescript
{
  id: string
  roomId: string
  status: GameStatus
  deck: Card[]
  discardPile: Card[]
  players: GamePlayer[]
  currentPlayerIndex: number
  direction: 1 | -1
  effectStack: { type: '+2' | '+4', count: number }
  unoCalls: { playerId: string, timestamp: number }[]
  turnStartTime: number
  turnDuration: number | null
  winner: string | null
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Card
```typescript
{
  id: string (unique)
  color: 'red' | 'blue' | 'green' | 'yellow' | 'wild'
  value: '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | '+2' | '+4' | 'wild'
}
```

### Database Schema (Supabase)

```sql
-- Rooms table
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id VARCHAR(255) NOT NULL,
  settings JSONB DEFAULT '{}',
  status VARCHAR(20) DEFAULT 'waiting',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Players table
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  color VARCHAR(20) NOT NULL,
  is_host BOOLEAN DEFAULT FALSE,
  is_ready BOOLEAN DEFAULT FALSE,
  is_connected BOOLEAN DEFAULT TRUE,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Games table
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'waiting',
  deck JSONB NOT NULL,
  discard_pile JSONB NOT NULL,
  players JSONB NOT NULL,
  current_player_index INTEGER DEFAULT 0,
  direction INTEGER DEFAULT 1,
  effect_stack JSONB DEFAULT '{"type": null, "count": 0}',
  winner_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Game history for replay
CREATE TABLE game_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id),
  game_id UUID REFERENCES games(id),
  event_type VARCHAR(50) NOT NULL,
  event_data JSONB NOT NULL,
  player_id VARCHAR(255),
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_players_room ON players(room_id);
CREATE INDEX idx_games_room ON games(room_id);
```

### State Machine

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

**State Transitions:**
- `WAITING` → `STARTED`: Host starts game (min 2 players)
- `STARTED` → `IN_TURN`: Game initialized, first turn begins
- `IN_TURN` → `RESOLVING_EFFECTS`: Effect card played
- `RESOLVING_EFFECTS` → `IN_TURN`: Effects resolved, next turn
- `IN_TURN` → `IN_TURN`: Normal card played, next player
- `IN_TURN` → `FINISHED`: Player empties hand
- `RESOLVING_EFFECTS` → `FINISHED`: Player empties hand during effect

### Folder Structure
```
/app
  /page.tsx (landing)
  /room/[roomCode]/page.tsx (lobby)
  /game/[roomCode]/page.tsx (game)
  /api/rooms/route.ts
  /api/rooms/[code]/route.ts
  /api/game/route.ts
/components
  /ui (Button, Input, Modal, Toast, etc.)
  /game (Card, CardHand, DiscardPile, GameBoard, etc.)
  /lobby (PlayerList, HostControls, ChatPanel, etc.)
/lib
  /game-engine (pure functions)
    /deck.ts
    /shuffle.ts
    /validation.ts
    /effects.ts
    /turn.ts
    /state-machine.ts
  /socket
    /server.ts
    /client.ts
    /events.ts
  /supabase
    /client.ts
    /server.ts
    /schema.sql
/store
  /game-store.ts (Zustand)
  /ui-store.ts
/hooks
  /useSocket.ts
  /useGame.ts
  /useCards.ts
/types
  /index.ts (all TypeScript types)
/server
  /index.ts (custom Socket.io server)
/public
  /sounds (audio files)
  /images
```

## 7. Performance Considerations

- **Optimistic updates**: Update UI immediately, reconcile with server
- **Selective re-renders**: Zustand selectors to prevent unnecessary renders
- **Lazy loading**: Game board components loaded dynamically
- **Card virtualization**: For hands with many cards, use virtualized list
- **Debounced actions**: Prevent rapid-fire clicks on cards
- **WebSocket compression**: Enable per-message deflate
- **Database pooling**: Use Supabase connection pooling

## 8. Security

- **Player authentication**: JWT-like tokens for WebSocket auth
- **Rate limiting**: Prevent spam on all endpoints
- **Input validation**: Zod schemas for all API inputs
- **Move validation**: Server-side only, never trust client
- **Room isolation**: Strict room-based access control
- **Anti-cheat**: Server-authoritative state, client is view-only

## 9. Testing Strategy

- **Unit tests**: Game engine pure functions (Jest)
- **Integration tests**: API routes (Supertest)
- **E2E tests**: Playwright for full game flow
- **Load testing**: k6 for WebSocket scaling
- **Manual testing**: BrowserStack for cross-browser

## 10. Future Enhancements (Optional)

- AI players with varying difficulty
- Ranking/ELO system
- Match history and statistics
- Sound effects and music
- Dark/light theme toggle
- Spectator mode
- Mobile native app
- Tournament mode
- Custom rule sets
