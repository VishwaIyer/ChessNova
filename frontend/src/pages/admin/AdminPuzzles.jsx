import { useState } from 'react'
import { Download, Loader2, Search, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field } from '@/components/common/Form'
import ChessBoard from '@/components/board/ChessBoard'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'
import { errorMessage } from '@/lib/api'

/**
 * The puzzle bank that practice and assignments draw from. Puzzles come from Lichess (free to reuse):
 * upload a CSV slice of the Lichess puzzle database, or paste puzzle links one by one.
 */
export default function AdminPuzzles() {
  const [filters, setFilters] = useState({ minRating: 400, maxRating: 3200, theme: '' })
  const [page, setPage] = useState(0)
  const bank = useApi(() => admin.searchPuzzles({ ...filters, page, size: 20 }), [page])
  const [preview, setPreview] = useState(null)

  return (
    <div className="space-y-6">
      <PageHeader title="Puzzle bank" description={bank.data ? `${bank.data.page.totalElements} puzzles` : undefined} />
      <div className="grid gap-6 lg:grid-cols-2">
        <CsvImport onImported={() => bank.reload()} />
        <LichessImport onImported={() => bank.reload()} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">Browse</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <form className="flex flex-wrap gap-2 items-end" onSubmit={(e) => { e.preventDefault(); setPage(0); bank.reload() }}>
            <Field label="Min rating" htmlFor="p-min"><Input id="p-min" type="number" className="w-28" value={filters.minRating} onChange={(e) => setFilters({ ...filters, minRating: e.target.value })} /></Field>
            <Field label="Max rating" htmlFor="p-max"><Input id="p-max" type="number" className="w-28" value={filters.maxRating} onChange={(e) => setFilters({ ...filters, maxRating: e.target.value })} /></Field>
            <Field label="Theme" htmlFor="p-theme"><Input id="p-theme" className="w-40" placeholder="e.g. fork" value={filters.theme} onChange={(e) => setFilters({ ...filters, theme: e.target.value })} /></Field>
            <Button type="submit" variant="outline"><Search className="w-4 h-4 mr-1" /> Search</Button>
          </form>
          {bank.loading && !bank.data ? <Loading /> : bank.error ? <ErrorState message={bank.error} onRetry={bank.reload} /> : (
            <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
              <div>
                <ul className="divide-y divide-border">
                  {bank.data.content.map((p) => (
                    <li key={p.id} className={`py-2 flex items-center justify-between gap-2 ${preview?.id === p.id ? 'bg-secondary/50' : ''}`}>
                      <button type="button" className="text-left flex-1" onClick={() => setPreview(p)}>
                        <span className="font-medium">{p.rating}</span>
                        <span className="ml-2 space-x-1">{p.themes.slice(0, 4).map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}</span>
                        <span className="block text-xs text-muted-foreground">{p.playerColor} to move · {Math.ceil(p.solution.length / 2)} move(s)</span>
                      </button>
                      <Button size="sm" variant="ghost" aria-label="Delete puzzle"
                        onClick={async () => { if (window.confirm('Delete this puzzle?')) { await admin.deletePuzzle(p.id); bank.reload() } }}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </li>
                  ))}
                  {bank.data.content.length === 0 && <p className="text-sm text-muted-foreground py-4">No puzzles match.</p>}
                </ul>
                <div className="flex items-center gap-2 mt-3">
                  <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                  <span className="text-sm text-muted-foreground">Page {page + 1} of {Math.max(1, bank.data.page.totalPages)}</span>
                  <Button size="sm" variant="outline" disabled={page + 1 >= bank.data.page.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
              </div>
              {preview && (
                <div className="space-y-2">
                  <ChessBoard id="puzzle-preview" fen={preview.fen} orientation={preview.playerColor}
                    lastMove={preview.lastMove ? [preview.lastMove.slice(0, 2), preview.lastMove.slice(2, 4)] : null} />
                  <p className="text-xs text-muted-foreground break-all">Solution: {preview.solution.join(' ')}</p>
                  <p className="text-xs text-muted-foreground break-all">ID (for assignments): {preview.id}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function CsvImport({ onImported }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  async function upload() {
    setBusy(true)
    setError('')
    try {
      setResult(await admin.importPuzzleCsv(file))
      onImported()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Upload className="w-5 h-5" /> Import a CSV</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Download the free <a className="text-primary hover:underline" href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener noreferrer">Lichess puzzle database</a>,
          take a slice (up to 20,000 rows, keep the header line) and upload it. Duplicates are skipped.
        </p>
        <Input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] || null)} aria-label="CSV file" />
        <Button onClick={upload} disabled={!file || busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Upload'}</Button>
        {result && <ImportSummary result={result} />}
        <Notice kind="error">{error}</Notice>
      </CardContent>
    </Card>
  )
}

function LichessImport({ onImported }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  async function run() {
    setBusy(true)
    setError('')
    try {
      const ids = text.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 50)
      setResult(await admin.importLichessPuzzles(ids))
      onImported()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Download className="w-5 h-5" /> Import from Lichess</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">Paste up to 50 puzzle links or ids, e.g. https://lichess.org/training/00sHx</p>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="https://lichess.org/training/00sHx" />
        <Button onClick={run} disabled={!text.trim() || busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Import'}</Button>
        {result && <ImportSummary result={result} />}
        <Notice kind="error">{error}</Notice>
      </CardContent>
    </Card>
  )
}

function ImportSummary({ result }) {
  return (
    <div className="rounded border border-border p-2">
      <p>Imported <strong>{result.imported}</strong>, skipped {result.skipped} duplicate(s), {result.failed} failed.</p>
      {result.errors.slice(0, 5).map((e) => <p key={e} className="text-xs text-red-400">{e}</p>)}
    </div>
  )
}
