import { createServer } from 'http';
import { Server } from 'socket.io';
const PORT = process.env.SOCKET_PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
const rooms = new Map();
const connectedUsers = new Map();
function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}
function generatePlayerId() {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
const httpServer = createServer();
const io = new Server(httpServer, {
    cors: {
        origin: true,
        credentials: true,
    },
    transports: ['polling', 'websocket'],
    pingTimeout: 60000,
    pingInterval: 25000,
});
console.log(`[Socket.io] Server starting on port ${PORT}...`);
console.log(`[Socket.io] CORS: enabled (origin: true)`);
io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);
    socket.on('create_room', ({ playerName, settings }) => {
        console.log(`[Socket.io] Creating room for: ${playerName}`);
        const roomCode = generateRoomCode();
        const playerId = generatePlayerId();
        const room = {
            id: generatePlayerId(),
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
            name: playerName,
            color: '#ef4444',
            isHost: true,
            isReady: false,
            isConnected: true,
            lastSeen: new Date().toISOString(),
        };
        const roomData = {
            room,
            players: new Map([[playerId, player]]),
            settings: room.settings,
        };
        rooms.set(roomCode, roomData);
        socket.join(roomCode);
        connectedUsers.set(socket.id, { socketId: socket.id, playerId, roomCode });
        socket.emit('room_created', {
            roomCode,
            playerId,
            room: roomData.room,
            players: [player],
            settings: roomData.settings,
        });
        console.log(`[Socket.io] Room ${roomCode} created by ${playerName}`);
    });
    socket.on('join_room', ({ roomCode, playerName, playerId }) => {
        console.log(`[Socket.io] ${socket.id} joining room: ${roomCode}`);
        const roomData = rooms.get(roomCode);
        if (!roomData) {
            socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room does not exist' });
            return;
        }
        let player;
        let actualPlayerId = playerId;
        if (playerId) {
            player = roomData.players.get(playerId);
        }
        else if (playerName) {
            if (roomData.players.size >= roomData.settings.maxPlayers) {
                socket.emit('error', { code: 'ROOM_FULL', message: 'Room is full' });
                return;
            }
            actualPlayerId = generatePlayerId();
            const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f59e0b'];
            const usedColors = new Set(Array.from(roomData.players.values()).map((p) => p.color));
            const availableColor = colors.find(c => !usedColors.has(c)) || colors[0];
            player = {
                id: actualPlayerId,
                name: playerName,
                color: availableColor,
                isHost: false,
                isReady: false,
                isConnected: true,
                lastSeen: new Date().toISOString(),
            };
            roomData.players.set(actualPlayerId, player);
            io.to(roomCode).emit('player_joined', { player });
        }
        if (!player) {
            socket.emit('error', { code: 'PLAYER_NOT_FOUND', message: 'Player not in this room' });
            return;
        }
        socket.join(roomCode);
        player.isConnected = true;
        player.lastSeen = new Date().toISOString();
        connectedUsers.set(socket.id, { socketId: socket.id, playerId: actualPlayerId, roomCode });
        io.to(roomCode).emit('room_updated', {
            players: Array.from(roomData.players.values()),
            settings: roomData.settings,
        });
        socket.emit('room_joined', {
            room: roomData.room,
            players: Array.from(roomData.players.values()),
            playerId: actualPlayerId,
            settings: roomData.settings,
        });
        console.log(`[Socket.io] Player ${player.name} joined room ${roomCode}`);
    });
    socket.on('leave_room', ({ roomCode, playerId }) => {
        handlePlayerLeave(socket, roomCode, playerId, 'left');
    });
    socket.on('start_game', ({ roomCode, playerId }) => {
        console.log(`[Socket.io] Start game request: ${roomCode}`);
        const roomData = rooms.get(roomCode);
        if (!roomData) {
            socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
            return;
        }
        const player = roomData.players.get(playerId);
        if (!player?.isHost) {
            socket.emit('error', { code: 'NOT_HOST', message: 'Only the host can start the game' });
            return;
        }
        if (roomData.players.size < 2) {
            socket.emit('error', { code: 'NOT_ENOUGH_PLAYERS', message: 'Need at least 2 players to start' });
            return;
        }
        const players = Array.from(roomData.players.values());
        const allReady = players.every(p => p.isReady) || players.length <= 2;
        if (!allReady) {
            socket.emit('error', { code: 'NOT_ALL_READY', message: 'All players must be ready' });
            return;
        }
        roomData.room.status = 'playing';
        const gameState = {
            id: generatePlayerId(),
            roomId: roomData.room.id,
            status: 'STARTED',
            deck: [],
            discardPile: [],
            players: players.map(p => ({ ...p, hand: [], hasDeclaredUno: false, consecutiveTimeouts: 0 })),
            currentPlayerIndex: 0,
            direction: 1,
            currentColor: 'red',
            effectStack: { type: null, count: 0 },
            unoCalls: [],
            turnStartTime: Date.now(),
            turnDuration: roomData.settings.turnTimer,
            winner: null,
            rankings: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        io.to(roomCode).emit('game_started', { gameState });
        console.log(`[Socket.io] Game started in room ${roomCode}`);
    });
    socket.on('play_card', ({ roomCode, playerId, cardId, chosenColor }) => {
        console.log(`[Socket.io] Play card: ${cardId} by ${playerId}`);
        socket.emit('state_updated', {
            gameState: null,
            event: 'card_played',
        });
    });
    socket.on('draw_card', ({ roomCode, playerId }) => {
        console.log(`[Socket.io] Draw card: ${playerId}`);
    });
    socket.on('declare_uno', ({ roomCode, playerId }) => {
        console.log(`[Socket.io] UNO declared: ${playerId}`);
        io.to(roomCode).emit('uno_called', { playerId });
    });
    socket.on('ready_up', ({ roomCode, playerId, isReady }) => {
        const roomData = rooms.get(roomCode);
        if (!roomData)
            return;
        const player = roomData.players.get(playerId);
        if (!player)
            return;
        player.isReady = isReady;
        io.to(roomCode).emit('player_ready', { playerId, isReady });
    });
    socket.on('kick_player', ({ roomCode, hostId, targetId }) => {
        const roomData = rooms.get(roomCode);
        if (!roomData)
            return;
        const host = roomData.players.get(hostId);
        if (!host?.isHost) {
            socket.emit('error', { code: 'NOT_HOST', message: 'Only the host can kick players' });
            return;
        }
        roomData.players.delete(targetId);
        io.to(roomCode).emit('room_updated', {
            players: Array.from(roomData.players.values()),
            settings: roomData.settings,
        });
        io.to(roomCode).emit('player_left', { playerId: targetId, reason: 'kicked' });
    });
    socket.on('send_message', ({ roomCode, playerId, message }) => {
        const roomData = rooms.get(roomCode);
        if (!roomData)
            return;
        const player = roomData.players.get(playerId);
        if (!player)
            return;
        io.to(roomCode).emit('message_received', {
            playerId,
            playerName: player.name,
            message,
            timestamp: new Date().toISOString(),
        });
    });
    socket.on('disconnect', () => {
        console.log(`[Socket.io] Client disconnected: ${socket.id}`);
        const user = connectedUsers.get(socket.id);
        if (user) {
            handlePlayerLeave(socket, user.roomCode, user.playerId, 'disconnected');
            connectedUsers.delete(socket.id);
        }
    });
});
function handlePlayerLeave(socket, roomCode, playerId, reason) {
    const roomData = rooms.get(roomCode);
    if (!roomData)
        return;
    const player = roomData.players.get(playerId);
    if (!player)
        return;
    player.isConnected = false;
    player.isReady = false;
    player.lastSeen = new Date().toISOString();
    socket.leave(roomCode);
    io.to(roomCode).emit('player_left', { playerId, reason });
    io.to(roomCode).emit('room_updated', {
        players: Array.from(roomData.players.values()),
        settings: roomData.settings,
    });
    if (roomData.players.size === 0) {
        rooms.delete(roomCode);
        console.log(`[Socket.io] Room ${roomCode} deleted - no players`);
    }
    else if (player.isHost) {
        const newHost = Array.from(roomData.players.values())[0];
        newHost.isHost = true;
        roomData.room.hostId = newHost.id;
        io.to(roomCode).emit('room_updated', {
            players: Array.from(roomData.players.values()),
            settings: roomData.settings,
        });
    }
}
httpServer.on('request', (req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            timestamp: new Date().toISOString(),
            connections: io.engine.clientsCount,
            rooms: rooms.size,
        }));
    }
});
httpServer.listen(PORT, () => {
    console.log(`[Socket.io] Server running on http://localhost:${PORT}`);
    console.log(`[Socket.io] Health check: http://localhost:${PORT}/health`);
    console.log(`[Socket.io] Ready for connections`);
});
export { io, rooms };
