export function sessionStart(b) { return new Date(`${b.bookingDate}T${String(b.startTime).slice(0,5)}:00+05:00`); }
export function upcomingSessions(bookings, now = new Date()) { return bookings.filter(b => b.status === 'Accepted' && new Date(`${b.bookingDate}T${String(b.endTime).slice(0,5)}:00+05:00`) >= now).sort((a,b)=>sessionStart(a)-sessionStart(b)); }
const esc = v => String(v ?? '').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
export function calendarFile(b, now = new Date()) {
  const stamp = (day,time) => new Date(`${day}T${String(time).slice(0,5)}:00+05:00`).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SkillSwap//Study Sessions//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:booking-${b.bookingId}@skillswap.local`,`DTSTAMP:${now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART:${stamp(b.bookingDate,b.startTime)}`,`DTEND:${stamp(b.bookingDate,b.endTime)}`,`SUMMARY:${esc('SkillSwap: '+b.subjectName)}`,`DESCRIPTION:${esc('Peer tutoring session. Open My Bookings in SkillSwap to join.')}`,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function downloadCalendar(b) { const url=URL.createObjectURL(new Blob([calendarFile(b)],{type:'text/calendar;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download=`skillswap-session-${b.bookingId}.ics`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
