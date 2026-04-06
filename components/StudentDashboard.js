'use client'

import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { 
  Trophy, Brain, Lightbulb, Crown, BookOpen, Zap, Target, Flame, Award, Star,
  Medal, Flag, Clock, Rocket, Sparkles, TrendingUp, Check, Eye, GraduationCap,
  ClipboardCheck, Download, TrendingDown, Calendar
} from 'lucide-react'
import { useChessStore } from '@/store/useChessStore'
import {
  getStudentProfile,
  getRatingHistory,
  getPuzzleAccuracy,
  getRecentGames,
  getCoachNotes,
  getStudentAchievements
} from '@/lib/supabase/dashboard'
import jsPDF from 'jspdf'

const iconMap = {
  Trophy, Brain, Lightbulb, Crown, BookOpen, Zap, Target, Flame, Award, Star,
  Medal, Flag, Clock, Rocket, Sparkles, TrendingUp, Check, Eye, GraduationCap,
  ClipboardCheck
}

export default function StudentDashboard() {
  const { currentUser } = useChessStore()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [ratingHistory, setRatingHistory] = useState([])
  const [puzzleAccuracy, setPuzzleAccuracy] = useState([])
  const [recentGames, setRecentGames] = useState([])
  const [coachNotes, setCoachNotes] = useState([])
  const [achievements, setAchievements] = useState([])

  useEffect(() => {
    if (currentUser?.id) {
      loadDashboardData()
    }
  }, [currentUser])

  async function loadDashboardData() {
    try {
      setLoading(true)
      
      // Load all dashboard data
      const profileData = await getStudentProfile(currentUser.id)
      setProfile(profileData)
      
      if (profileData?.id) {
        const [history, accuracy, games, notes, studentAchievements] = await Promise.all([
          getRatingHistory(profileData.id),
          getPuzzleAccuracy(profileData.id),
          getRecentGames(profileData.id),
          getCoachNotes(profileData.id),
          getStudentAchievements(profileData.id)
        ])
        
        setRatingHistory(history)
        setPuzzleAccuracy(accuracy)
        setRecentGames(games)
        setCoachNotes(notes)
        setAchievements(studentAchievements)
      }
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  function exportToPDF() {
    const pdf = new jsPDF()
    let yPos = 20

    // Header
    pdf.setFontSize(20)
    pdf.text('Student Report', 20, yPos)
    yPos += 10

    // Profile section
    pdf.setFontSize(12)
    pdf.text(`Name: ${currentUser?.email || 'N/A'}`, 20, yPos)
    yPos += 7
    pdf.text(`Club Rating: ${profile?.club_rating || 'N/A'}`, 20, yPos)
    yPos += 7
    pdf.text(`Games Played: ${profile?.games_played || 0}`, 20, yPos)
    yPos += 7
    pdf.text(`W/L/D: ${profile?.wins || 0}/${profile?.losses || 0}/${profile?.draws || 0}`, 20, yPos)
    yPos += 12

    // Win rate
    const totalGames = (profile?.wins || 0) + (profile?.losses || 0) + (profile?.draws || 0)
    const winRate = totalGames > 0 ? ((profile?.wins || 0) / totalGames * 100).toFixed(1) : 0
    pdf.text(`Win Rate: ${winRate}%`, 20, yPos)
    yPos += 12

    // Rating History
    pdf.setFontSize(14)
    pdf.text('30-Day Rating Progress', 20, yPos)
    yPos += 7
    pdf.setFontSize(10)
    if (ratingHistory.length > 0) {
      const firstRating = ratingHistory[0]?.rating || 0
      const lastRating = ratingHistory[ratingHistory.length - 1]?.rating || 0
      const change = lastRating - firstRating
      pdf.text(`Rating Change: ${change > 0 ? '+' : ''}${change}`, 20, yPos)
    } else {
      pdf.text('No rating history available', 20, yPos)
    }
    yPos += 12

    // Puzzle Accuracy
    pdf.setFontSize(14)
    pdf.text('Puzzle Accuracy by Theme', 20, yPos)
    yPos += 7
    pdf.setFontSize(10)
    puzzleAccuracy.slice(0, 5).forEach(puzzle => {
      const accuracy = puzzle.total_count > 0 
        ? ((puzzle.correct_count / puzzle.total_count) * 100).toFixed(1)
        : 0
      pdf.text(`${puzzle.theme}: ${accuracy}% (${puzzle.correct_count}/${puzzle.total_count})`, 20, yPos)
      yPos += 6
    })
    yPos += 10

    // Recent Games
    pdf.setFontSize(14)
    pdf.text('Recent Games', 20, yPos)
    yPos += 7
    pdf.setFontSize(10)
    recentGames.slice(0, 5).forEach(game => {
      pdf.text(`vs ${game.opponent_name}: ${game.result} (${game.accuracy_percent}% accuracy)`, 20, yPos)
      yPos += 6
    })
    yPos += 10

    // Coach Notes
    if (coachNotes.length > 0) {
      pdf.setFontSize(14)
      pdf.text('Coach Notes', 20, yPos)
      yPos += 7
      pdf.setFontSize(10)
      coachNotes.slice(0, 3).forEach(note => {
        const lines = pdf.splitTextToSize(note.note_content, 170)
        lines.forEach(line => {
          if (yPos > 270) {
            pdf.addPage()
            yPos = 20
          }
          pdf.text(line, 20, yPos)
          yPos += 6
        })
        yPos += 4
      })
      yPos += 10
    }

    // Achievements
    pdf.setFontSize(14)
    pdf.text(`Achievements Earned: ${achievements.length}`, 20, yPos)
    yPos += 7
    pdf.setFontSize(10)
    achievements.slice(0, 10).forEach(ach => {
      pdf.text(`- ${ach.achievement?.badge_name || 'Unknown'}`, 20, yPos)
      yPos += 6
    })

    // Save
    pdf.save(`student-report-${new Date().toISOString().split('T')[0]}.pdf`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-muted-foreground">Loading dashboard...</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <div className="text-xl text-muted-foreground">No student profile found</div>
        <div className="text-sm text-muted-foreground">
          Please ensure you have run the Supabase migration and created a profile.
        </div>
      </div>
    )
  }

  const totalGames = (profile?.wins || 0) + (profile?.losses || 0) + (profile?.draws || 0)
  const winRate = totalGames > 0 ? ((profile?.wins || 0) / totalGames * 100).toFixed(1) : 0

  // Format rating history for chart
  const chartData = ratingHistory.map(r => ({
    date: new Date(r.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    rating: r.rating
  }))

  return (
    <div className="space-y-6">
      {/* Header with Export Button */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
          Student Dashboard
        </h1>
        <Button onClick={exportToPDF} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Export PDF Report
        </Button>
      </div>

      {/* Profile Card */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Student Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={profile.avatar_url} alt="Profile" />
              <AvatarFallback className="text-2xl">
                {currentUser?.email?.charAt(0).toUpperCase() || 'S'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">Club Rating</div>
                <div className="text-2xl font-bold text-[#f0c040]">{profile.club_rating}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Games Played</div>
                <div className="text-2xl font-bold">{profile.games_played}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Win Rate</div>
                <div className="text-2xl font-bold text-green-500">{winRate}%</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">W / L / D</div>
                <div className="text-lg font-bold">
                  {profile.wins} / {profile.losses} / {profile.draws}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Performance Curve */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>30-Day Rating Progress</CardTitle>
          <CardDescription>Your rating trajectory over the last month</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  labelStyle={{ color: '#f0c040' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="rating" 
                  stroke="#f0c040" 
                  strokeWidth={2}
                  dot={{ fill: '#f0c040' }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No rating history available yet
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Puzzle Accuracy Heatmap */}
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>Puzzle Accuracy by Theme</CardTitle>
            <CardDescription>Your performance across different tactical patterns</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {puzzleAccuracy.length > 0 ? (
                  puzzleAccuracy.map(puzzle => {
                    const accuracy = puzzle.total_count > 0 
                      ? ((puzzle.correct_count / puzzle.total_count) * 100).toFixed(1)
                      : 0
                    return (
                      <div key={puzzle.id} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium capitalize">{puzzle.theme}</span>
                          <span className="text-muted-foreground">
                            {puzzle.correct_count}/{puzzle.total_count} ({accuracy}%)
                          </span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#f0c040] transition-all"
                            style={{ width: `${accuracy}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center text-muted-foreground py-12">
                    No puzzle data available yet
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Recent Games */}
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>Recent Games</CardTitle>
            <CardDescription>Your last 10 games</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {recentGames.length > 0 ? (
                  recentGames.map(game => (
                    <div key={game.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">vs {game.opponent_name}</div>
                        <div className="text-sm text-muted-foreground">{game.opening_name || 'Unknown Opening'}</div>
                      </div>
                      <div className="text-right space-y-1">
                        <Badge 
                          variant={game.result === 'win' ? 'default' : game.result === 'loss' ? 'destructive' : 'secondary'}
                          className={game.result === 'win' ? 'bg-green-600' : ''}
                        >
                          {game.result.toUpperCase()}
                        </Badge>
                        <div className="text-xs text-muted-foreground">
                          {game.accuracy_percent}% accuracy
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-muted-foreground py-12">
                    No games recorded yet
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Coach Notes */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Coach Notes</CardTitle>
          <CardDescription>Feedback and guidance from your coach</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[200px]">
            {coachNotes.length > 0 ? (
              <div className="space-y-4">
                {coachNotes.map(note => (
                  <div key={note.id} className="p-4 bg-secondary/30 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-2">
                      {new Date(note.created_at).toLocaleDateString('en-US', { 
                        month: 'long', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {note.note_content}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-12">
                No coach notes available yet
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Achievements</CardTitle>
          <CardDescription>Badges you've earned on your chess journey</CardDescription>
        </CardHeader>
        <CardContent>
          {achievements.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {achievements.map(ach => {
                const IconComponent = iconMap[ach.achievement?.badge_icon] || Trophy
                return (
                  <div 
                    key={ach.id}
                    className="flex flex-col items-center p-4 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
                  >
                    <div className="h-12 w-12 rounded-full bg-[#f0c040]/20 flex items-center justify-center mb-2">
                      <IconComponent className="h-6 w-6 text-[#f0c040]" />
                    </div>
                    <div className="text-xs font-medium text-center">
                      {ach.achievement?.badge_name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(ach.earned_at).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-12">
              No achievements earned yet. Keep practicing!
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
