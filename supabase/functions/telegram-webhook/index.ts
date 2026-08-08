// Supabase Edge Function — receives Telegram bot updates (webhook).
// Deploy: supabase functions deploy telegram-webhook
// Set webhook: curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=<this-function-url>"
//
// Secrets needed (supabase secrets set):
//   TELEGRAM_BOT_TOKEN
//   SUPABASE_URL (auto-provided)
//   SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')!
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function sendMessage(chatId: string | number, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
  })
}

Deno.serve(async (req) => {
  const update = await req.json()
  const message = update.message
  if (!message?.text) return new Response('ok')

  const chatId = message.chat.id
  const text: string = message.text.trim()

  if (text.startsWith('/start')) {
    const parts = text.split(' ')
    const code = parts[1]

    if (!code) {
      await sendMessage(
        chatId,
        "Hi! I'm the TankSplit bot. Generate a link code in the app, then send /start <code> here."
      )
      return new Response('ok')
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('telegram_link_code', code)
      .maybeSingle()

    if (!profile) {
      await sendMessage(chatId, "That code doesn't look right — generate a fresh one in the app and try again.")
      return new Response('ok')
    }

    await supabase
      .from('profiles')
      .update({ telegram_chat_id: String(chatId), telegram_link_code: null })
      .eq('id', profile.id)

    await sendMessage(chatId, `✅ Linked! Hey ${profile.full_name}, you'll get fuel expense updates here.`)
  }

  return new Response('ok')
})
