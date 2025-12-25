const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" } // Allow connections from your website
});

let players = {}; // Store players: { socketId: { x, y, userId, name } }

io.on('connection', (socket) => {
    console.log('A user connected: ' + socket.id);

    // 1. Send the new player the list of current players
    socket.emit('currentPlayers', players);

    // 2. Broadcast to others that a new player joined
    socket.on('joinGame', (userData) => {
        players[socket.id] = {
            x: 400, // Starting X position in the "Hall"
            y: 300, // Starting Y position
            ...userData // Name, email, etc. from Firebase
        };
        socket.broadcast.emit('newPlayer', { playerId: socket.id, playerInfo: players[socket.id] });
        io.emit('updateOnlineCount', Object.keys(players).length);
    });

    // 3. Handle Movement
    socket.on('playerMovement', (movementData) => {
        if (players[socket.id]) {
            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            // Tell everyone else this player moved
            socket.broadcast.emit('playerMoved', { playerId: socket.id, x: players[socket.id].x, y: players[socket.id].y });
        }
    });

    // 4. Handle Chat
    socket.on('chatMessage', (msg) => {
         io.emit('chatMessage', { user: players[socket.id].name, text: msg });
    });

    // 5. Disconnect
    socket.on('disconnect', () => {
        delete players[socket.id];
        io.emit('disconnect', socket.id);
        io.emit('updateOnlineCount', Object.keys(players).length);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
