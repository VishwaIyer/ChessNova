// SM-2 Spaced Repetition Algorithm Implementation
// Based on the SuperMemo SM-2 algorithm

// Quality ratings:
// 0 - Complete failure
// 1 - Incorrect, but remembered upon seeing correct answer
// 2 - Incorrect, but easy to recall
// 3 - Correct with difficulty
// 4 - Correct with hesitation
// 5 - Perfect recall

export function calculateSM2(item, quality) {
  // Default values for new items
  const defaults = {
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReview: new Date()
  }
  
  const current = {
    easeFactor: item?.easeFactor ?? defaults.easeFactor,
    interval: item?.interval ?? defaults.interval,
    repetitions: item?.repetitions ?? defaults.repetitions
  }
  
  let { easeFactor, interval, repetitions } = current
  
  // Calculate new ease factor
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  
  // Ease factor cannot go below 1.3
  if (easeFactor < 1.3) easeFactor = 1.3
  
  if (quality >= 3) {
    // Correct response
    if (repetitions === 0) {
      interval = 1
    } else if (repetitions === 1) {
      interval = 6
    } else {
      interval = Math.round(interval * easeFactor)
    }
    repetitions++
  } else {
    // Incorrect response - reset
    repetitions = 0
    interval = 1
  }
  
  // Calculate next review date
  const nextReview = new Date()
  nextReview.setDate(nextReview.getDate() + interval)
  
  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    interval,
    repetitions,
    nextReview: nextReview.toISOString(),
    lastReview: new Date().toISOString()
  }
}

// Check if an item is due for review
export function isDueForReview(item) {
  if (!item || !item.nextReview) return true
  return new Date(item.nextReview) <= new Date()
}

// Get items due for review, sorted by urgency
export function getDueItems(items) {
  const now = new Date()
  return items
    .filter(item => {
      if (!item.nextReview) return true
      return new Date(item.nextReview) <= now
    })
    .sort((a, b) => {
      const aDate = a.nextReview ? new Date(a.nextReview) : new Date(0)
      const bDate = b.nextReview ? new Date(b.nextReview) : new Date(0)
      return aDate - bDate
    })
}

// Get items not practiced in X days
export function getStaleItems(items, days = 7) {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  
  return items.filter(item => {
    if (!item.lastReview) return true
    return new Date(item.lastReview) < cutoff
  })
}

// Calculate memory score (% correct over last N attempts)
export function calculateMemoryScore(attempts, n = 5) {
  if (!attempts || attempts.length === 0) return 0
  
  const recentAttempts = attempts.slice(-n)
  const correct = recentAttempts.filter(a => a.correct).length
  return Math.round((correct / recentAttempts.length) * 100)
}
