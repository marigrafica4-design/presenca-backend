// Cliente Supabase configurado com a SERVICE ROLE KEY.
// Este cliente só deve ser usado no backend (nunca no frontend),
// pois a service role key contorna as políticas de RLS.

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '[Supabase] Variáveis SUPABASE_URL e SUPABASE_SERVICE_KEY não configuradas no .env'
  );
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

module.exports = supabase;
