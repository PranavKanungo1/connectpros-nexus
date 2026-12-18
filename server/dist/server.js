import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import marketplaceRoutes from './routes/marketplace.js';
import profileRoutes from './routes/profiles.js';
import collaborationRoutes from './routes/collaboration.js';
import aiRoutes from './routes/ai.js';
import trustRoutes from './routes/trust.js';
import adminRoutes from './routes/admin.js';
import paymentsRoutes from './routes/payments.js';
import leadRoutes from './routes/leads.js';
const app = express();
const port = Number(process.env.PORT || 4000);
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(origin => origin.trim()).filter(Boolean);
const isLocalDevOrigin = (origin) => {
    try {
        const url = new URL(origin);
        return ['localhost', '127.0.0.1'].includes(url.hostname) && /^517\d$/.test(url.port);
    }
    catch {
        return false;
    }
};
app.use(cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)),
}));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'connectpros-api' }));
app.use('/api/auth', authRoutes);
app.use('/api', marketplaceRoutes);
app.use('/api', profileRoutes);
app.use('/api', collaborationRoutes);
app.use('/api', aiRoutes);
app.use('/api', trustRoutes);
app.use('/api', adminRoutes);
app.use('/api', paymentsRoutes);
app.use('/api', leadRoutes);
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
export { app };
export default app;
if (!process.env.VERCEL) {
    app.listen(port, () => console.log(`ConnectPros API listening on http://localhost:${port}`));
}
