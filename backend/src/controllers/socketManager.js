import { Server } from "socket.io";

const connections = {};
const messages = {};
const participantNames = {};

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });

    const leaveRoom = (socket) => {
        const room = socket.data.meetflowRoom;
        if (!room) return;

        const members = connections[room] || [];

        // Notify everyone except the participant who is leaving.
        io.to(room).emit("user-left", socket.id);

        connections[room] = members.filter(id => id !== socket.id);

        if (participantNames[room]) {
            delete participantNames[room][socket.id];
        }

        socket.leave(room);
        socket.data.meetflowRoom = null;

        if (connections[room].length === 0) {
            delete connections[room];
            delete participantNames[room];
            delete messages[room];
        }
    };

    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id);

        socket.on("join-call", (path, displayName) => {
            if (typeof path !== "string" || !path.trim()) return;

            const room = path.trim();

            // Ignore duplicate join events for the same room.
            if (socket.data.meetflowRoom === room) return;

            // Leave an earlier room before joining another one.
            if (socket.data.meetflowRoom) {
                leaveRoom(socket);
            }

            if (!connections[room]) {
                connections[room] = [];
            }

            if (!participantNames[room]) {
                participantNames[room] = {};
            }

            // A socket ID must appear only once in a room.
            if (connections[room].includes(socket.id)) return;

            const name =
                typeof displayName === "string" && displayName.trim()
                    ? displayName.trim().slice(0, 40)
                    : "Guest";

            connections[room].push(socket.id);
            participantNames[room][socket.id] = name;

            socket.data.meetflowRoom = room;
            socket.join(room);

            const clients = [...connections[room]];
            const participants = { ...participantNames[room] };

            console.log(`Socket ${socket.id} (${name}) joined room. Participants: ${clients.length}`);

            clients.forEach((clientId) => {
                io.to(clientId).emit(
                    "user-joined",
                    socket.id,
                    clients,
                    participants
                );
            });

            (messages[room] || []).forEach((message) => {
                socket.emit(
                    "chat-message",
                    message.data,
                    message.sender,
                    message["socket-id-sender"]
                );
            });
        });

        socket.on("signal", (toId, message) => {
            if (typeof toId === "string" && typeof message === "string") {
                io.to(toId).emit("signal", socket.id, message);
            }
        });

        socket.on("screen-share-stopped", () => {
            const room = socket.data.meetflowRoom;
            if (!room) return;

            socket.to(room).emit("screen-share-stopped", socket.id);
        });

        socket.on("chat-message", (data, sender) => {
            const room = socket.data.meetflowRoom;
            if (!room || typeof data !== "string" || !data.trim()) return;

            const message = {
                sender: typeof sender === "string" ? sender : "Guest",
                data: data.trim(),
                "socket-id-sender": socket.id
            };

            if (!messages[room]) messages[room] = [];
            messages[room].push(message);

            io.to(room).emit(
                "chat-message",
                message.data,
                message.sender,
                socket.id
            );
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);
            leaveRoom(socket);
        });
    });

    return io;
};
