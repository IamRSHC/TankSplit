// Supabase Edge Function — sends Telegram notifications when an expense
// or settlement is created. Called from a Postgres trigger via
// `supabase functions invoke` webhook (pg_net) or directly from the client
// after a successful insert (simpler for a free-tier college project).
//
// Secrets needed: TELEGRAM_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')!
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function sendMessage(chatId: string, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
  })
}

interface Payload {
  type: 'expense' | 'settlement'
  groupId: string
  actorId: string
  amount: number
  description?: string
}

Deno.serve(async (req) => {
  const payload: Payload = await req.json()

  const { data: members } = await supabase
    .from('group_members')
    .select('profiles(id, full_name, telegram_chat_id)')
    .eq('group_id', payload.groupId)

  const { data: group } = await supabase.from('groups').select('name').eq('id', payload.groupId).single()
  const { data: actor } = await supabase.from('profiles').select('full_name').eq('id', payload.actorId).single()

  const text =
    payload.type === 'expense'
      ? `⛽ *${actor?.full_name}* logged ₹${payload.amount.toFixed(2)} in *${group?.name}*${
          payload.description ? ` — ${payload.description}` : ''
        }`
      : `💸 *${actor?.full_name}* settled up ₹${payload.amount.toFixed(2)} in *${group?.name}*`

  for (const row of members ?? []) {
    // @ts-expect-error joined shape
    const profile = row.profiles
    if (profile?.telegram_chat_id && profile.id !== payload.actorId) {
      await sendMessage(profile.telegram_chat_id, text)
    }
  }

  return new Response('ok')
})
