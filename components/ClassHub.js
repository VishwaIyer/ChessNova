'use client'

import { useEffect, useState, useRef } from 'react'
import { Calendar, momentLocalizer } from 'react-big-calendar'
import moment from 'moment'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Video, Clock, Play, CheckCircle2, Circle, Send, ExternalLink } from 'lucide-react'
import { useChessStore } from '@/store/useChessStore'
import {
  getUpcomingClasses,
  getAllClassSessions,
  getClassRecordings,
  getHomework,
  markHomeworkComplete,
  getChatMessages,
  sendChatMessage,
  subscribeToChatMessages
} from '@/lib/supabase/classes'
import { getStudentProfile } from '@/lib/supabase/dashboard'

const localizer = momentLocalizer(moment)

export default function ClassHub() {
  const { currentUser } = useChessStore()
  const [loading, setLoading] = useState(true)
  const [nextClass, setNextClass] = useState(null)
  const [countdown, setCountdown] = useState('')
  const [allSessions, setAllSessions] = useState([])
  const [recordings, setRecordings] = useState([])
  const [homework, setHomework] = useState([])
  const [chatMessages, setChatMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [studentProfile, setStudentProfile] = useState(null)
  const chatScrollRef = useRef(null)

  useEffect(() => {
    if (currentUser?.id) {
      loadClassData()
      loadStudentProfile()
    }
  }, [currentUser])

  useEffect(() => {
    // Subscribe to realtime chat
    const channel = subscribeToChatMessages((payload) => {
      setChatMessages(prev => [...prev, payload.new])
      scrollToBottom()
    })

    return () => {
      channel.unsubscribe()
    }
  }, [])

  useEffect(() => {
    // Countdown timer for next class
    if (nextClass) {
      const interval = setInterval(() => {
        const now = new Date()
        const classTime = new Date(nextClass.scheduled_at)
        const diff = classTime - now

        if (diff <= 0) {
          setCountdown('Class is starting now!')
          clearInterval(interval)
        } else {
          const days = Math.floor(diff / (1000 * 60 * 60 * 24))
          const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
          const seconds = Math.floor((diff % (1000 * 60)) / 1000)

          if (days > 0) {
            setCountdown(`${days}d ${hours}h ${minutes}m`)
          } else if (hours > 0) {
            setCountdown(`${hours}h ${minutes}m ${seconds}s`)
          } else {
            setCountdown(`${minutes}m ${seconds}s`)
          }
        }
      }, 1000)

      return () => clearInterval(interval)
    }
  }, [nextClass])

  async function loadStudentProfile() {
    try {
      const profile = await getStudentProfile(currentUser.id)
      setStudentProfile(profile)
    } catch (error) {
      console.error('Error loading student profile:', error)
    }
  }

  async function loadClassData() {
    try {
      setLoading(true)
      
      const [upcomingClasses, sessions, recordingsList, messages] = await Promise.all([
        getUpcomingClasses(1),
        getAllClassSessions(),
        getClassRecordings(),
        getChatMessages()
      ])
      
      setNextClass(upcomingClasses[0] || null)
      setAllSessions(sessions)
      setRecordings(recordingsList)
      setChatMessages(messages)

      if (studentProfile?.id) {
        const homeworkList = await getHomework(studentProfile.id)
        setHomework(homeworkList)
      }
    } catch (error) {
      console.error('Error loading class data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleHomeworkToggle(homeworkId, isCompleted) {
    if (!studentProfile?.id) return
    
    if (!isCompleted) {
      try {
        await markHomeworkComplete(homeworkId, studentProfile.id)
        // Reload homework
        const updated = await getHomework(studentProfile.id)
        setHomework(updated)
      } catch (error) {
        console.error('Error marking homework complete:', error)
      }
    }
  }

  async function handleSendMessage() {
    if (!newMessage.trim() || !studentProfile?.id) return

    try {
      const studentName = currentUser?.email?.split('@')[0] || 'Student'
      await sendChatMessage(studentProfile.id, studentName, newMessage.trim())
      setNewMessage('')
      scrollToBottom()
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  function scrollToBottom() {
    setTimeout(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
      }
    }, 100)
  }

  // Format sessions for calendar
  const calendarEvents = allSessions.map(session => ({
    id: session.id,
    title: session.title,
    start: new Date(session.scheduled_at),
    end: new Date(new Date(session.scheduled_at).getTime() + session.duration_minutes * 60000)
  }))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-muted-foreground">Loading class hub...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
        Class Hub
      </h1>

      {/* Live Class Card */}
      <Card className="bg-gradient-to-r from-[#0d1117] to-[#1a1f2e] border-[#f0c040]/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5 text-[#f0c040]" />
            Next Live Class
          </CardTitle>
        </CardHeader>
        <CardContent>
          {nextClass ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-2xl font-bold mb-2">{nextClass.title}</h3>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {new Date(nextClass.scheduled_at).toLocaleString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit'
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-[#f0c040]">{countdown}</div>
                <Button 
                  size="lg" 
                  className="bg-[#f0c040] text-[#0d1117] hover:bg-[#f0c040]/90"
                  onClick={() => window.open(nextClass.zoom_link, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Join Zoom
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No upcoming classes scheduled
            </div>
          )}
        </CardContent>
      </Card>

      {/* Schedule Calendar */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Class Schedule</CardTitle>
          <CardDescription>All your chess classes at a glance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-background rounded-lg p-4" style={{ height: 500 }}>
            <Calendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              views={['month', 'week', 'day']}
              defaultView="month"
              eventPropGetter={() => ({
                style: {
                  backgroundColor: '#f0c040',
                  color: '#0d1117',
                  border: 'none',
                  borderRadius: '4px'
                }
              })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recordings Archive */}
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>Recordings Archive</CardTitle>
            <CardDescription>Review past class sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {recordings.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  {recordings.map(recording => (
                    <div
                      key={recording.id}
                      className="group cursor-pointer rounded-lg overflow-hidden bg-secondary/30 hover:bg-secondary/50 transition-colors"
                      onClick={() => window.open(recording.video_url, '_blank')}
                    >
                      <div className="aspect-video bg-secondary/50 flex items-center justify-center relative">
                        {recording.thumbnail_url ? (
                          <img 
                            src={recording.thumbnail_url} 
                            alt={recording.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Play className="h-12 w-12 text-muted-foreground" />
                        )}
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="h-12 w-12 text-white" />
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="font-medium text-sm mb-1 line-clamp-2">
                          {recording.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(recording.recorded_at).toLocaleDateString()} • {recording.duration || 'N/A'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  No recordings available yet
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Homework */}
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>Homework</CardTitle>
            <CardDescription>Assignments and practice tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {homework.length > 0 ? (
                <div className="space-y-3">
                  {homework.map(hw => {
                    const isOverdue = new Date(hw.due_date) < new Date() && !hw.isCompleted
                    return (
                      <div
                        key={hw.id}
                        className={`p-4 rounded-lg border-l-4 ${
                          hw.isCompleted 
                            ? 'bg-green-500/10 border-green-500' 
                            : isOverdue
                            ? 'bg-red-500/10 border-red-500'
                            : 'bg-secondary/30 border-[#f0c040]'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium mb-1">{hw.title}</h4>
                            {hw.description && (
                              <p className="text-sm text-muted-foreground mb-2">
                                {hw.description}
                              </p>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant={hw.isCompleted ? 'default' : 'outline'}
                            onClick={() => handleHomeworkToggle(hw.id, hw.isCompleted)}
                            disabled={hw.isCompleted}
                          >
                            {hw.isCompleted ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <div className="text-muted-foreground">
                            Due: {new Date(hw.due_date).toLocaleDateString()}
                          </div>
                          {hw.puzzle_ids && hw.puzzle_ids.length > 0 && (
                            <Badge variant="secondary">
                              {hw.puzzle_ids.length} puzzles
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  No homework assigned yet
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Class Chat */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Class Chat</CardTitle>
          <CardDescription>Discuss with classmates and coaches</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <ScrollArea className="h-[300px] border rounded-lg p-4" ref={chatScrollRef}>
              <div className="space-y-3">
                {chatMessages.map(msg => (
                  <div key={msg.id} className="space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-sm text-[#f0c040]">
                        {msg.student_name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(msg.sent_at).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <div className="text-sm">{msg.message}</div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="flex gap-2">
              <Input
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage()
                  }
                }}
              />
              <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
