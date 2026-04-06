'use client'

import { useMemo } from 'react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function StreakCalendar({ data = [] }) {
  // Generate last 365 days grid (GitHub-style)
  const calendarData = useMemo(() => {
    const days = []
    const today = new Date()
    const dataMap = new Map(data.map(d => [d.date, d.count]))
    
    // Start from 364 days ago
    for (let i = 364; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const count = dataMap.get(dateStr) || 0
      
      days.push({
        date: dateStr,
        count,
        dayOfWeek: date.getDay()
      })
    }
    
    return days
  }, [data])

  // Group by weeks
  const weeks = useMemo(() => {
    const result = []
    let currentWeek = []
    
    // Pad the first week if needed
    if (calendarData.length > 0) {
      const firstDayOfWeek = calendarData[0].dayOfWeek
      for (let i = 0; i < firstDayOfWeek; i++) {
        currentWeek.push(null)
      }
    }
    
    calendarData.forEach((day, index) => {
      currentWeek.push(day)
      
      if (day.dayOfWeek === 6 || index === calendarData.length - 1) {
        // Pad the last week if needed
        while (currentWeek.length < 7) {
          currentWeek.push(null)
        }
        result.push(currentWeek)
        currentWeek = []
      }
    })
    
    return result
  }, [calendarData])

  const getColorForCount = (count) => {
    if (count === 0) return 'bg-[#0d1117]'
    if (count <= 2) return 'bg-[#0e4429]'
    if (count <= 5) return 'bg-[#006d32]'
    if (count <= 10) return 'bg-[#26a641]'
    return 'bg-[#39d353]'
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  // Get month labels
  const monthLabels = useMemo(() => {
    const labels = []
    let lastMonth = -1
    
    weeks.forEach((week, weekIndex) => {
      const firstDayOfWeek = week.find(d => d !== null)
      if (firstDayOfWeek) {
        const month = new Date(firstDayOfWeek.date).getMonth()
        if (month !== lastMonth) {
          labels.push({
            weekIndex,
            label: new Date(firstDayOfWeek.date).toLocaleDateString('en-US', { month: 'short' })
          })
          lastMonth = month
        }
      }
    })
    
    return labels
  }, [weeks])

  const totalPuzzles = useMemo(() => 
    data.reduce((sum, d) => sum + d.count, 0)
  , [data])

  const currentStreak = useMemo(() => {
    let streak = 0
    const today = new Date().toISOString().split('T')[0]
    const sortedDays = [...calendarData].reverse()
    
    for (const day of sortedDays) {
      if (day.count > 0) {
        streak++
      } else if (day.date !== today) {
        break
      }
    }
    
    return streak
  }, [calendarData])

  return (
    <TooltipProvider>
      <div className="space-y-3">
        {/* Summary Stats */}
        <div className="flex justify-between text-sm">
          <span className="text-[#8b949e]">{totalPuzzles} puzzles this year</span>
          <span className="text-[#f0c040]">{currentStreak} day streak</span>
        </div>
        
        {/* Calendar Grid */}
        <div className="overflow-x-auto">
          {/* Month Labels */}
          <div className="flex text-xs text-[#8b949e] mb-1 pl-4">
            {monthLabels.map((label, i) => (
              <span 
                key={i} 
                className="absolute"
                style={{ marginLeft: `${label.weekIndex * 12}px` }}
              >
                {label.label}
              </span>
            ))}
          </div>
          
          <div className="flex gap-[2px] mt-4">
            {/* Day labels */}
            <div className="flex flex-col gap-[2px] text-[10px] text-[#8b949e] pr-1">
              <span className="h-[10px]"></span>
              <span className="h-[10px]">Mon</span>
              <span className="h-[10px]"></span>
              <span className="h-[10px]">Wed</span>
              <span className="h-[10px]"></span>
              <span className="h-[10px]">Fri</span>
              <span className="h-[10px]"></span>
            </div>
            
            {/* Weeks */}
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-[2px]">
                {week.map((day, dayIndex) => (
                  day ? (
                    <Tooltip key={dayIndex}>
                      <TooltipTrigger asChild>
                        <div
                          className={`w-[10px] h-[10px] rounded-sm ${getColorForCount(day.count)} border border-[#1b1f23] hover:border-[#8b949e] cursor-pointer`}
                        />
                      </TooltipTrigger>
                      <TooltipContent className="bg-[#161b22] border-[#30363d] text-[#f5f0e8]">
                        <p className="font-semibold">{day.count} puzzle{day.count !== 1 ? 's' : ''}</p>
                        <p className="text-[#8b949e] text-xs">{formatDate(day.date)}</p>
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <div key={dayIndex} className="w-[10px] h-[10px]" />
                  )
                ))}
              </div>
            ))}
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex items-center justify-end gap-1 text-xs text-[#8b949e]">
          <span>Less</span>
          <div className="w-[10px] h-[10px] rounded-sm bg-[#0d1117] border border-[#1b1f23]" />
          <div className="w-[10px] h-[10px] rounded-sm bg-[#0e4429] border border-[#1b1f23]" />
          <div className="w-[10px] h-[10px] rounded-sm bg-[#006d32] border border-[#1b1f23]" />
          <div className="w-[10px] h-[10px] rounded-sm bg-[#26a641] border border-[#1b1f23]" />
          <div className="w-[10px] h-[10px] rounded-sm bg-[#39d353] border border-[#1b1f23]" />
          <span>More</span>
        </div>
      </div>
    </TooltipProvider>
  )
}
