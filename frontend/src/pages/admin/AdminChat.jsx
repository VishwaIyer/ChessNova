import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/common/States'
import BatchChat from '@/components/chat/BatchChat'
import { admin, BATCHES } from '@/lib/admin'

/** Both batch chats side by side: admins can post (shown as "Coach") and remove messages. */
export default function AdminChat() {
  return (
    <div className="space-y-6">
      <PageHeader title="Batch chats" description="Messages you post appear with a Coach label. Removed messages are hidden for everyone." />
      <div className="grid gap-6 xl:grid-cols-2">
        {BATCHES.map((b) => (
          <Card key={b.value}>
            <CardHeader><CardTitle className="text-lg">{b.label}</CardTitle></CardHeader>
            <CardContent>
              <BatchChat batch={b.value} height="h-[480px]" onDelete={(id) => admin.deleteChatMessage(id)} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
