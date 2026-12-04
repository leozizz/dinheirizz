import postgres from 'postgres'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL não configurada no ambiente.')
  process.exit(1)
}
const sql = postgres(url, { max: 1 })

const clean = async () => {
  try {
    console.log('Limpando dados de teste do banco...')
    // Limpar tabelas da aplicação
    await sql`TRUNCATE TABLE transactions, accounts, categories, pix_keys, users CASCADE`
    console.log('Tabelas public.* limpas com sucesso.')

    // Limpar auth.users
    const deletedAuth = await sql`DELETE FROM auth.users RETURNING id, email`
    console.log(`auth.users limpo com sucesso: ${deletedAuth.length} usuário(s) removido(s).`, deletedAuth)
  } catch (e) {
    console.error('Erro ao limpar banco:', e.message)
  } finally {
    await sql.end()
  }
}
clean()
