'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Trophy, Users, Calendar, Award, Target, CheckCircle2, XCircle } from 'lucide-react'
import { useChessStore } from '@/store/useChessStore'
import {
  getTournaments,
  getTournamentDetails,
  registerForTournament,
  withdrawFromTournament,
  isStudentRegistered,
  getTournamentPairings,
  getTournamentStandings
} from '@/lib/supabase/tournaments'
import { getStudentProfile } from '@/lib/supabase/dashboard'

export default function Tournaments() {
  const { currentUser } = useChessStore()
  const [loading, setLoading] = useState(true)
  const [activeStatus, setActiveStatus] = useState('upcoming')
  const [tournaments, setTournaments] = useState([])
  const [selectedTournament, setSelectedTournament] = useState(null)
  const [pairings, setPairings] = useState([])
  const [standings, setStandings] = useState([])
  const [registrationStatus, setRegistrationStatus] = useState({})
  const [studentProfile, setStudentProfile] = useState(null)
  const [selectedRound, setSelectedRound] = useState(1)

  useEffect(() => {
    if (currentUser?.id) {
      loadStudentProfile()
    }
  }, [currentUser])

  useEffect(() => {
    if (studentProfile?.id) {
      loadTournaments()
    }
  }, [activeStatus, studentProfile])

  useEffect(() => {
    if (selectedTournament?.id) {
      loadTournamentDetails()
    }
  }, [selectedTournament, selectedRound])

  async function loadStudentProfile() {
    try {
      const profile = await getStudentProfile(currentUser.id)
      setStudentProfile(profile)
    } catch (error) {
      console.error('Error loading student profile:', error)
    }
  }

  async function loadTournaments() {
    try {
      setLoading(true)
      const data = await getTournaments(activeStatus)
      setTournaments(data)

      // Check registration status for each tournament
      const statusMap = {}
      for (const tournament of data) {
        const isRegistered = await isStudentRegistered(tournament.id, studentProfile.id)
        statusMap[tournament.id] = isRegistered
      }
      setRegistrationStatus(statusMap)
    } catch (error) {
      console.error('Error loading tournaments:', error)
    } finally {
      setLoading(false)
    }
  }

  async function loadTournamentDetails() {
    try {
      const [pairingsData, standingsData] = await Promise.all([
        getTournamentPairings(selectedTournament.id, selectedRound),
        getTournamentStandings(selectedTournament.id)
      ])
      setPairings(pairingsData)
      setStandings(standingsData)
    } catch (error) {
      console.error('Error loading tournament details:', error)
    }
  }

  async function handleRegistration(tournamentId) {
    if (!studentProfile?.id) return

    try {
      const isRegistered = registrationStatus[tournamentId]
      
      if (isRegistered) {
        await withdrawFromTournament(tournamentId, studentProfile.id)
      } else {
        await registerForTournament(tournamentId, studentProfile.id)
      }

      // Reload tournaments to update counts
      await loadTournaments()
    } catch (error) {
      console.error('Error toggling registration:', error)
    }
  }

  function getPlayerCount(tournament) {
    return tournament.registrations?.[0]?.count || 0
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-muted-foreground">Loading tournaments...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
          Tournaments
        </h1>
        {selectedTournament && (
          <Button variant="outline" onClick={() => setSelectedTournament(null)}>
            ← Back to Lobby
          </Button>
        )}
      </div>

      {!selectedTournament ? (
        // Tournament Lobby
        <Tabs value={activeStatus} onValueChange={setActiveStatus}>
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          <TabsContent value={activeStatus} className="mt-6">
            {tournaments.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tournaments.map(tournament => {
                  const isRegistered = registrationStatus[tournament.id]
                  const playerCount = getPlayerCount(tournament)
                  
                  return (
                    <Card 
                      key={tournament.id}
                      className="bg-card/50 backdrop-blur hover:bg-card/70 transition-colors cursor-pointer"
                      onClick={() => setSelectedTournament(tournament)}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <Trophy className="h-8 w-8 text-[#f0c040]" />
                          <Badge variant={
                            tournament.status === 'upcoming' ? 'secondary' :
                            tournament.status === 'ongoing' ? 'default' : 'outline'
                          }>
                            {tournament.status}
                          </Badge>
                        </div>
                        <CardTitle className="mt-2">{tournament.name}</CardTitle>
                        <CardDescription>
                          {tournament.format} • {tournament.rounds} rounds
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {new Date(tournament.start_date).toLocaleDateString('en-US', {
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit'
                            })}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Users className="h-4 w-4" />
                            {playerCount} players registered
                          </div>
                          {tournament.status === 'upcoming' && (
                            <Button
                              className="w-full"
                              variant={isRegistered ? 'destructive' : 'default'}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleRegistration(tournament.id)
                              }}
                            >
                              {isRegistered ? (
                                <>
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Withdraw
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Register
                                </>
                              )}
                            </Button>
                          )}
                          {tournament.status !== 'upcoming' && (
                            <Button
                              className="w-full"
                              variant="outline"
                              onClick={() => setSelectedTournament(tournament)}
                            >
                              View Details
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card className="bg-card/50 backdrop-blur">
                <CardContent className="pt-12 pb-12">
                  <div className="text-center text-muted-foreground">
                    <Trophy className="h-16 w-16 mx-auto mb-4 opacity-20" />
                    <p>No {activeStatus} tournaments</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        // Tournament Details View
        <div className="space-y-6">
          {/* Tournament Header */}
          <Card className="bg-gradient-to-r from-[#0d1117] to-[#1a1f2e] border-[#f0c040]/30">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="text-2xl">{selectedTournament.name}</CardTitle>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Target className="h-4 w-4" />
                      {selectedTournament.format}
                    </div>
                    <div className="flex items-center gap-1">
                      <Award className="h-4 w-4" />
                      {selectedTournament.rounds} rounds
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {getPlayerCount(selectedTournament)} players
                    </div>
                  </div>
                </div>
                <Badge variant={
                  selectedTournament.status === 'upcoming' ? 'secondary' :
                  selectedTournament.status === 'ongoing' ? 'default' : 'outline'
                }>
                  {selectedTournament.status}
                </Badge>
              </div>
            </CardHeader>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Standings */}
            <Card className="bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle>Standings</CardTitle>
                <CardDescription>Current tournament rankings</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Rank</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead className="text-right">Points</TableHead>
                        <TableHead className="text-right">Buchholz</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {standings.length > 0 ? (
                        standings.map((standing, index) => (
                          <TableRow key={standing.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell>
                              Player {standing.student_id?.slice(0, 8)}
                            </TableCell>
                            <TableCell className="text-right font-bold">
                              {standing.points}
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {standing.buchholz_score.toFixed(1)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground">
                            No standings available yet
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Pairings */}
            <Card className="bg-card/50 backdrop-blur">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Pairings</CardTitle>
                    <CardDescription>Round {selectedRound} matchups</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {Array.from({ length: selectedTournament.rounds }, (_, i) => i + 1).map(round => (
                      <Button
                        key={round}
                        size="sm"
                        variant={selectedRound === round ? 'default' : 'outline'}
                        onClick={() => setSelectedRound(round)}
                      >
                        R{round}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-3">
                    {pairings.length > 0 ? (
                      pairings.map(pairing => (
                        <div 
                          key={pairing.id}
                          className="p-4 bg-secondary/30 rounded-lg"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-muted-foreground">
                              Board {pairing.board_number}
                            </span>
                            {pairing.result && (
                              <Badge variant="secondary">{pairing.result}</Badge>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-white rounded-sm" />
                                <span className="font-medium">
                                  Player {pairing.white_player_id?.slice(0, 8)}
                                </span>
                              </div>
                              {pairing.result === '1-0' && <Trophy className="h-4 w-4 text-[#f0c040]" />}
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-black border border-white/20 rounded-sm" />
                                <span className="font-medium">
                                  Player {pairing.black_player_id?.slice(0, 8)}
                                </span>
                              </div>
                              {pairing.result === '0-1' && <Trophy className="h-4 w-4 text-[#f0c040]" />}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-muted-foreground py-12">
                        No pairings for this round yet
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
