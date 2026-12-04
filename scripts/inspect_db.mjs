import postgres from 'postgres'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL não configurada no ambiente.')
  process.exit(1)
}
const sql = postgres(url, { max: 1 })

const check = async () => {
  try {
    const authUsers = await sql`SELECT id, email, created_at FROM auth.users`
    console.log('auth.users count:', authUsers.length, authUsers)
    const pubUsers = await sql`SELECT id, email, created_at FROM public.users`
    console.log('public.users count:', pubUsers.length, pubUsers)
    const acc = await sql`SELECT * FROM public.accounts`
    console.log('public.accounts count:', acc.length, acc)
    const cat = await sql`SELECT * FROM public.categories`
    console.log('public.categories count:', cat.length, cat)
    const tx = await sql`SELECT * FROM public.transactions`
    console.log('public.transactions count:', tx.length, tx)
    const ins = await sql`SELECT to_regclass('public.insights') as exists`
    console.log('public.insights table exists:', ins[0].exists)
  } catch (e) {
    console.error('Error:', e.message)
  } finally {
    await sql.end()
  }
}
check()
