import { CalendarDays, ClipboardList, MessagesSquare, Puzzle, ShieldCheck, Trophy, UserCog, Users } from 'lucide-react'
import AppShell from '@/components/layout/AppShell'

const NAV = [
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/classes', label: 'Classes & Recordings', icon: CalendarDays },
  { to: '/admin/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/admin/puzzles', label: 'Puzzle Bank', icon: Puzzle },
  { to: '/admin/tournaments', label: 'Tournaments', icon: Trophy },
  { to: '/admin/games', label: 'Games & Fair Play', icon: ShieldCheck },
  { to: '/admin/chat', label: 'Batch Chats', icon: MessagesSquare },
  { to: '/admin/staff', label: 'Staff Accounts', icon: UserCog },
]

export default function AdminShell() {
  return <AppShell nav={NAV} subtitle="Administrator" />
}
