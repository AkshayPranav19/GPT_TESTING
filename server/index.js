// Express + Socket.IO signaling server
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors());
app.use(express.json());

// ---- tiny JSON file DB ----
const dbPath = path.join(__dirname, 'data.json');
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, JSON.stringify({
    candidates: [
      { id: 'c1', name: 'Rohit Sharma', email: 'rohit@example.com', role: 'Frontend Intern' },
      { id: 'c2', name: 'Smriti Mandhana', email: 'smriti@example.com', role: 'Backend Intern' }
    ],
    interviews: []
  }, null, 2));
}
const readDB = () => JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const writeDB = (data) => fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));

// ---- REST API ----
app.get('/api/health', (_, res) => res.json({ ok: true }));

app.get('/api/candidates', (_, res) => res.json(readDB().candidates));

app.post('/api/candidates', (req, res) => {
  const { name, email, role } = req.body || {};
  if (!name || !email) return res.status(400).json({ error: 'name and email required' });
  const db = readDB();
  const cand = { id: 'c' + Date.now().toString(36), name, email, role: role || '' };
  db.candidates.push(cand);
  writeDB(db);
  res.json(cand);
});

app.get('/api/interviews', (_, res) => res.json(readDB().interviews));

app.post('/api/interviews', (req, res) => {
  const { candidateId, datetime, notes } = req.body || {};
  if (!candidateId || !datetime) return res.status(400).json({ error: 'candidateId and datetime required' });
  const db = readDB();
  const interview = {
    id: 'i' + Date.now().toString(36),
    candidateId,
    datetime,
    notes: notes || '',
    roomId: 'room-' + Date.now().toString(36),
    status: 'scheduled'
  };
  db.interviews.push(interview);
  writeDB(db);
  res.json(interview);
});

// ---- Socket.IO signaling for WebRTC ----
const serverHttp = http.createServer(app);
const io = new Server(serverHttp, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  socket.on('join', ({ roomId, user }) => {
    socket.join(roomId);
    socket.to(roomId).emit('peer-joined', { id: socket.id, user });
  });

  socket.on('offer', ({ roomId, sdp }) => {
    socket.to(roomId).emit('offer', { from: socket.id, sdp });
  });

  socket.on('answer', ({ roomId, sdp }) => {
    socket.to(roomId).emit('answer', { from: socket.id, sdp });
  });

  socket.on('ice-candidate', ({ roomId, candidate }) => {
    socket.to(roomId).emit('ice-candidate', { from: socket.id, candidate });
  });

  socket.on('leave', ({ roomId }) => {
    socket.leave(roomId);
    socket.to(roomId).emit('peer-left', { id: socket.id });
  });
});

serverHttp.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
