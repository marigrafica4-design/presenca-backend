require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const alunasRoutes = require('./routes/alunasRoutes');
const chamadasRoutes = require('./routes/chamadasRoutes');
const historicoRoutes = require('./routes/historicoRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const exportRoutes = require('./routes/exportRoutes');

const app = express();

// ---- Segurança básica ----
app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  })
);
app.use(express.json());

// Limita tentativas de login para dificultar força bruta
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { erro: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
});
app.use('/api/auth/login', loginLimiter);

// ---- Rotas ----
app.get('/api/health', (req, res) => res.json({ status: 'ok', hora: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/alunas', alunasRoutes);
app.use('/api/chamadas', chamadasRoutes);
app.use('/api/historico', historicoRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/exportar', exportRoutes);

// ---- Tratamento de rota não encontrada ----
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

// ---- Tratamento global de erros ----
app.use((err, req, res, next) => {
  console.error('[Erro não tratado]', err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`✅ API do Sistema de Presença rodando na porta ${PORT}`);
});
