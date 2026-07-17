// Script de configuração inicial: cria o usuário administrador
// definido no .env (ADMIN_NOME, ADMIN_EMAIL, ADMIN_SENHA) caso ele
// ainda não exista no banco.
//
// Uso:  node src/utils/criarAdmin.js

require('dotenv').config();
const bcrypt = require('bcryptjs');
const supabase = require('../config/supabaseClient');

async function criarAdmin() {
  const nome = process.env.ADMIN_NOME || 'Administrador';
  const email = (process.env.ADMIN_EMAIL || 'admin@escola.com').toLowerCase().trim();
  const senha = process.env.ADMIN_SENHA || 'admin123';

  const { data: existente } = await supabase
    .from('usuarios')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existente) {
    console.log(`ℹ️  Usuário admin "${email}" já existe. Nenhuma ação necessária.`);
    return;
  }

  const senha_hash = await bcrypt.hash(senha, 10);

  const { error } = await supabase.from('usuarios').insert({ nome, email, senha_hash });

  if (error) {
    console.error('❌ Erro ao criar admin:', error.message);
    process.exit(1);
  }

  console.log(`✅ Usuário administrador criado com sucesso!`);
  console.log(`   Email: ${email}`);
  console.log(`   Senha: ${senha}`);
  console.log(`   ⚠️  Altere essa senha após o primeiro login em produção.`);
}

criarAdmin().then(() => process.exit(0));
