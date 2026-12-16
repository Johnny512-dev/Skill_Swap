import { Link } from 'react-router-dom';
import { Video, CalendarPlus } from 'lucide-react';
import { downloadCalendar } from '../utils/sessionTools';
export default function SessionActions({booking}) {
  if (booking.status !== 'Accepted') return null;
  return <div className="flex flex-wrap gap-2"><Link className="btn-primary text-xs px-3 py-2" to={`/dashboard/meeting/${booking.bookingId}`}><Video size={16}/> Meeting room</Link><button type="button" className="btn-secondary text-xs px-3 py-2" onClick={()=>downloadCalendar(booking)}><CalendarPlus size={16}/> Calendar</button></div>;
}
