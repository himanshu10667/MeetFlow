# MeetFlow

**Meet better. Work closer.**

MeetFlow is a real-time video conferencing web application built with React, Node.js, WebRTC, Socket.IO and MongoDB. It allows users to create and join meeting rooms, communicate through audio and video, share their screens, and exchange messages in real time.

## Features

- **Authentication:** User registration and login with bcrypt password hashing.
- **Video and audio calls:** Peer-to-peer communication using WebRTC.
- **Group meetings:** Multiple participants connected through a mesh topology.
- **Screen sharing:** Share your screen or application window.
- **Real-time chat:** Exchange messages with other meeting participants.
- **Participant identification:** Display names within meeting rooms.
- **Meeting history:** Store and retrieve a user's meeting activity.
- **Unread notifications:** Live unread message count in the chat interface.
- **Responsive UI:** Custom landing page, authentication, dashboard and meeting room.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 7, React Router 7 |
| UI | Material UI 7, Emotion, CSS Modules |
| Backend | Node.js, Express 5 |
| Real-time communication | Socket.IO 4, WebRTC |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | bcrypt, Node.js crypto |
| HTTP requests | Axios |
| Development tools | ESLint, Nodemon |

## Architecture

MeetFlow follows a client-server architecture.

- **React frontend:** Handles UI, navigation, authentication state, meeting controls and media rendering.
- **Express backend:** Provides REST API endpoints for authentication and meeting history.
- **Socket.IO:** Handles room coordination, WebRTC signaling and real-time messaging.
- **WebRTC:** Establishes peer-to-peer audio, video and screen-sharing connections.
- **MongoDB Atlas:** Stores user accounts, session tokens and meeting history.

### Communication Flow

~~~text
                 MEETFLOW CLIENT
                 (React + Vite)
                       |
            +----------+----------+
            |                     |
         REST API              Socket.IO
            |                     |
            v                     v
      Express Server        Socket.IO Server
            |                     |
            v                     |
       MongoDB Atlas              |
                                  |
                         Signaling information
                         (SDP and ICE candidates)
                                  |
                      +-----------+-----------+
                      |                       |
                    Peer A                  Peer B
                      <------ WebRTC -------->
                       Direct media streams
~~~

Socket.IO handles signaling and messaging. Actual audio and video streams are transmitted directly between peers using WebRTC.

### WebRTC Connection Model

MeetFlow currently uses a **mesh topology**, where each participant establishes a separate peer connection with every other participant.

For `N` participants, the total number of peer connections is:

~~~text
N × (N - 1) / 2
~~~

The application uses:

- `RTCPeerConnection` for peer connections.
- SDP offers and answers for session negotiation.
- ICE candidates for discovering network paths.
- Google's public STUN server for NAT traversal.
- `getUserMedia()` for camera and microphone access.
- `getDisplayMedia()` for screen capture.

A TURN server is not currently configured. Some restrictive network environments may therefore prevent direct peer-to-peer connections.

## Project Structure

~~~text
MeetFlow/
├── backend/
│   └── src/
│       ├── app.js
│       ├── controllers/
│       │   ├── user.controller.js
│       │   └── socketManager.js
│       ├── models/
│       │   ├── user.model.js
│       │   └── meeting.model.js
│       └── routes/
│           └── users.routes.js
│
├── frontend/
│   ├── public/
│   │   ├── background.jpg
│   │   └── group.png
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       ├── environment.js
│       ├── contexts/
│       │   └── AuthContext.jsx
│       ├── pages/
│       │   ├── landing.jsx
│       │   ├── authentication.jsx
│       │   ├── home.jsx
│       │   ├── history.jsx
│       │   └── VideoMeet.jsx
│       ├── shared-theme/
│       ├── styles/
│       │   └── videoComponent.module.css
│       └── utils/
│           └── withAuth.jsx
│
├── .env
├── .gitignore
└── README.md
~~~

## Getting Started

### Prerequisites

- Node.js 22 or a compatible modern release.
- npm.
- MongoDB Atlas account with a database deployment.
- A modern browser with camera and microphone support.

### 1. Clone the repository

~~~bash
git clone https://github.com/himanshu10667/MeetFlow.git
cd MeetFlow
~~~

### 2. Configure environment variables

Create a `.env` file in the project root:

~~~env
DB_USER=your_mongodb_username
DB_PASSWORD=your_mongodb_password
DB_CLUSTER=your_cluster_hostname
DB_NAME=meetflow
~~~

Replace the placeholder values with your MongoDB Atlas credentials and cluster hostname.

The cluster hostname has the following format:

~~~text
cluster0.xxxxx.mongodb.net
~~~

Keep your `.env` file private. Never commit database credentials to GitHub.

### 3. Install backend dependencies

~~~bash
npm install --prefix backend
~~~

### 4. Install frontend dependencies

~~~bash
npm install --prefix frontend
~~~

### 5. Start the backend

From the project root:

~~~bash
npm run dev --prefix backend
~~~

The backend runs on port `8080` by default.

### 6. Start the frontend

Open another terminal in the project root:

~~~bash
npm run dev --prefix frontend
~~~

Vite normally starts at:

~~~text
http://localhost:5173
~~~

Open the URL printed by Vite in your browser.

### Local Network Testing

The frontend development configuration uses the browser's hostname to connect to the backend on port `8080`.

To test from another device, ensure both devices are on a reachable network and the required ports are accessible.

Camera and microphone access generally require HTTPS or localhost. Use a secure development setup when testing from another device if your browser blocks media permissions.

## API Reference

The REST API is mounted at:

~~~text
/api/v1/users
~~~

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Register a new user |
| POST | `/login` | Authenticate an existing user |
| POST | `/add_to_activity` | Add a meeting to user history |
| GET | `/get_all_activity` | Retrieve meeting history |

### Example Request Payloads

**Register**

~~~json
{
  "name": "Alex",
  "username": "alex",
  "password": "your-password"
}
~~~

**Login**

~~~json
{
  "username": "alex",
  "password": "your-password"
}
~~~

**Add meeting to history**

~~~json
{
  "token": "your-session-token",
  "meeting_code": "meeting-room-id"
}
~~~

**Retrieve meeting history**

~~~text
GET /api/v1/users/get_all_activity?token=your-session-token
~~~

## Socket.IO Events

Socket.IO coordinates meeting rooms, WebRTC signaling and real-time chat.

| Event | Direction | Purpose |
|---|---|---|
| `join-call` | Client → Server | Join a meeting room with a display name |
| `user-joined` | Server → Client | Notify participants about room membership |
| `user-left` | Server → Client | Notify participants when someone leaves |
| `signal` | Client ↔ Server ↔ Client | Relay WebRTC SDP and ICE information |
| `chat-message` | Client ↔ Server | Send and receive meeting messages |
| `screen-share-stopped` | Client → Server → Room | Notify other participants when screen sharing stops |
| `disconnect` | Client → Server | Handle socket disconnection and room cleanup |

### Room Management

The Socket.IO server maintains in-memory data structures for:

- **Connections:** Tracks socket IDs belonging to each meeting room.
- **Participant names:** Maps participant socket IDs to their display names.
- **Messages:** Temporarily stores chat messages for participants joining an active room.

When a participant leaves, the server notifies the remaining participants and updates room membership. When the room becomes empty, its in-memory data is cleaned up.

Chat messages are not permanently stored in MongoDB.

## Authentication

MeetFlow uses bcrypt for password hashing and a custom database-backed session-token mechanism.

### Registration Flow

1. The client submits a name, username and password.
2. The backend checks whether the username already exists.
3. The password is hashed using bcrypt with 10 salt rounds.
4. A random session token is generated using Node.js `crypto`.
5. The user record is saved in MongoDB.

### Login Flow

1. The backend finds the user using their username.
2. bcrypt compares the submitted password with the stored password hash.
3. A new random token is generated after successful authentication.
4. The token is saved in the user's database record and returned to the client.

**Important:** Authentication is not JWT-based. MeetFlow uses random tokens stored in MongoDB and supplied with relevant API requests.

## Database Models

### User Collection

| Field | Type | Description |
|---|---|---|
| `name` | String | User's display name |
| `username` | String | Unique login identifier |
| `password` | String | bcrypt password hash |
| `token` | String | Session token |

### Meeting Collection

| Field | Type | Description |
|---|---|---|
| `user_id` | String | Username associated with the meeting |
| `meetingCode` | String | Meeting room identifier |
| `date` | Date | Meeting activity timestamp |

## Production Build

Build the frontend:

~~~bash
npm run build --prefix frontend
~~~

The production files are generated in:

~~~text
frontend/dist/
~~~

The backend is configured to serve these static files.

In production, the frontend uses the current page origin as its backend URL. This allows the frontend, REST API and Socket.IO server to operate on the same domain.

Start the backend:

~~~bash
npm start --prefix backend
~~~

## Deployment

MeetFlow is structured for deployment as a single Node.js web service, for example on Render, with MongoDB Atlas as its database.

Suggested Render configuration:

| Setting | Value |
|---|---|
| Runtime | Node |
| Root directory | Leave blank |
| Build command | `npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend` |
| Start command | `npm start --prefix backend` |

Configure the following environment variables in the hosting provider's dashboard:

- `DB_USER`
- `DB_PASSWORD`
- `DB_CLUSTER`
- `DB_NAME`

The hosting platform supplies the `PORT` environment variable.

The deployment should be tested before adding a live application URL to this README.

## Current Limitations

- **Mesh scalability:** Every participant maintains a connection to every other participant. This becomes resource-intensive as meeting size increases.
- **No TURN server:** Direct peer-to-peer connectivity may fail on restrictive networks.
- **Temporary chat storage:** Chat messages exist in server memory and are lost when the server restarts or the room is cleaned up.
- **Session management:** Authentication uses custom database-backed tokens rather than a dedicated JWT or session-management framework.

## Future Improvements

- Add TURN server support for improved connectivity across restrictive networks.
- Introduce an SFU architecture for larger meetings.
- Persist meeting chat and support chat history.
- Improve session expiry and token invalidation.
- Add automated tests and stronger request validation.
- Improve production monitoring and performance optimization.

## License

ISC

---

**MeetFlow — Meet better. Work closer.**
