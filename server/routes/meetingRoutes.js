const express = require('express');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { getPool, sql } = require('../config/db');
const rooms = require('../services/meetingRooms');
const {validBoardMessage}=require('../services/whiteboard');
const router = express.Router();
const {createHmac} = require('node:crypto');
function iceServers(uid) {
  const servers = [{urls:process.env.STUN_URL || 'stun:stun.l.google.com:19302'}];
  if (process.env.TURN_URL && process.env.TURN_SHARED_SECRET) {
    const username = `${Math.floor(Date.now()/1000)+7200}:${uid}`;
    servers.push({urls:process.env.TURN_URL, username, credential:createHmac('sha1',process.env.TURN_SHARED_SECRET).update(username).digest('base64')});
  }
  return servers;
}
router.use(authenticate, requireRole('Student'));
router.use('/:id', asyncHandler(async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) throw new AppError('Invalid booking.', 400);
  const pool = await getPool();
  const { recordset } = await pool.request().input('id', sql.Int, id).input('uid', sql.Int, req.user.userId).query(`
    SELECT BookingID, TutorID, LearnerID, SubjectName, TutorName, LearnerName, Status,
      CONVERT(varchar(10), BookingDate, 120) AS Day, StartTime, EndTime,
      CASE WHEN DATEADD(minute, 300, SYSUTCDATETIME()) BETWEEN DATEADD(minute, -15, DATEADD(second, DATEDIFF(second, CAST('00:00:00' AS time), CAST(StartTime AS time)), CAST(CAST(BookingDate AS date) AS datetime)))
      AND DATEADD(minute, 30, DATEADD(second, DATEDIFF(second, CAST('00:00:00' AS time), CAST(EndTime AS time)), CAST(CAST(BookingDate AS date) AS datetime))) THEN 1 ELSE 0 END AS IsOpen
    FROM dbo.vw_BookingDetails WHERE BookingID=@id AND (TutorID=@uid OR LearnerID=@uid)`);
  const booking = recordset[0];
  if (!booking) throw new AppError('Meeting not found.', 404);
  req.meeting = booking; req.meetingId = id;
  res.set('Cache-Control', 'no-store'); next();
}));
router.get('/:id', (req,res) => { const b=req.meeting; res.json({ subject:b.SubjectName, peer: b.TutorID===req.user.userId?b.LearnerName:b.TutorName, date:b.Day, start:b.StartTime, end:b.EndTime, status:b.Status, open:b.Status==='Accepted' && Boolean(b.IsOpen), initiator:b.TutorID===req.user.userId }); });
router.post('/:id/:action', (req,res,next) => {
  try {
    const { action }=req.params; const { token, epoch, cursor=0, type, payload }=req.body || {}; const id=req.meetingId, uid=req.user.userId;
    if (typeof token!=='string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(token)) throw new AppError('Invalid connection token.',400);
    if (action==='leave') { rooms.leave(id,uid,token); return res.json({ok:true}); }
    if (req.meeting.Status!=='Accepted' || !req.meeting.IsOpen) throw new AppError('Room opens 15 minutes before the accepted session and closes 30 minutes after it ends.',403);
    if (action==='join') return res.json({...rooms.join(id,uid,token), iceServers:iceServers(uid), expiresAt:Date.parse(`${req.meeting.Day}T${req.meeting.EndTime.slice(0,5)}:00+05:00`)+30*60000});
    if (action==='restart') { if(req.meeting.TutorID!==uid) throw new AppError('Only the tutor can restart negotiation.',403); return res.json(rooms.restart(id,uid,token,epoch)); }
    if (action==='poll') { if (!Number.isSafeInteger(cursor)||cursor<0) throw new AppError('Invalid cursor.',400); return res.json(rooms.poll(id,uid,token,epoch,cursor)); }
    if (action==='signal') {
      if (!['offer','answer','ice','chat','board'].includes(type) || !payload || JSON.stringify(payload).length>24000) throw new AppError('Invalid meeting message.',400);
      if(type==='board'&&!validBoardMessage(payload))throw new AppError('Invalid whiteboard message.',400);
      if (type==='chat' && (typeof payload.text!=='string'||!payload.text.trim()||payload.text.length>1000)) throw new AppError('Invalid chat message.',400);
      if (['offer','answer'].includes(type) && (payload.type!==type||typeof payload.sdp!=='string'||(type==='offer')!==(req.meeting.TutorID===uid))) throw new AppError('Invalid session description.',400);
      if (type==='ice' && typeof payload.candidate!=='string') throw new AppError('Invalid ICE candidate.',400);
      rooms.send(id,uid,token,epoch,type,payload); return res.json({ok:true});
    }
    throw new AppError('Unknown meeting action.',404);
  } catch(error) { next(error); }
});
module.exports=router;
