const { randomUUID } = require('node:crypto');
const { AppError } = require('../middleware/errorMiddleware');
const TTL = 45000;
const rooms = new Map();
function prune(now = Date.now()) {
  for (const [id, room] of rooms) {
    for (const [uid, member] of room.members) if (now - member.seen > TTL) { room.members.delete(uid); reset(room); }
    if (!room.members.size) rooms.delete(id);
  }
}
function reset(room) { room.epoch = randomUUID(); room.messages = []; room.seq = 0; for (const member of room.members.values()) member.ack = 0; }
function roomFor(id) { if (!rooms.has(id)) { const room = { members: new Map() }; reset(room); rooms.set(id, room); } return rooms.get(id); }
function memberFor(room, uid, token) {
  const member = room?.members.get(uid);
  if (!member || member.token !== token) throw new AppError('Meeting connection expired. Rejoin the room.', 409);
  member.seen = Date.now(); return member;
}
function join(id, uid, token) {
  prune(); const room = roomFor(id); const old = room.members.get(uid);
  if (!old && room.members.size >= 2) throw new AppError('Meeting is full.', 409);
  if (!old || old.token !== token) { room.members.set(uid, { token, seen: Date.now() }); reset(room); }
  else old.seen = Date.now();
  return { epoch: room.epoch, ready: room.members.size === 2 };
}
function poll(id, uid, token, epoch, cursor) {
  prune(); const room = rooms.get(id); const member = memberFor(room, uid, token);
  if (epoch === room.epoch) {
    if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > room.seq) throw new AppError('Invalid meeting cursor.', 400);
    member.ack = Math.max(member.ack || 0, cursor);
    room.messages = room.messages.filter(m => m.from === uid || m.seq > member.ack);
  }
  return { epoch: room.epoch, ready: room.members.size === 2, messages: room.messages.filter(m => m.from !== uid && m.seq > (epoch === room.epoch ? cursor : 0)) };
}
function send(id, uid, token, epoch, type, payload) {
  prune(); const room = rooms.get(id); const member = memberFor(room, uid, token);
  if (room.epoch !== epoch || room.members.size !== 2) throw new AppError('Peer connection changed. Reconnecting.', 409);
  const now = Date.now(); if (!member.rateStart || now - member.rateStart > 10000) { member.rateStart = now; member.count = 0; }
  if (++member.count > 150 || room.messages.length >= 1000) throw new AppError('Meeting message limit reached. Rejoin if needed.', 429);
  room.messages.push({ seq: ++room.seq, from: uid, type, payload });
}
function restart(id, uid, token, epoch) { prune(); const room = rooms.get(id); memberFor(room, uid, token); if (room.epoch === epoch) reset(room); return {epoch:room.epoch}; }
function leave(id, uid, token) { const room = rooms.get(id); if (room?.members.get(uid)?.token === token) { room.members.delete(uid); reset(room); if (!room.members.size) rooms.delete(id); } }
const timer = setInterval(() => prune(), TTL); timer.unref();
module.exports = { join, poll, send, leave, prune, restart };
