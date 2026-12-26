import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import userRoute from './routes/userRoute.js';
import barbeariaRoute from './routes/barbeariaRoute.js';
import barbeiroRoute from './routes/barbeiroRoute.js';
import disponibilidadeRoute from './routes/disponibilidadeRoute.js';
import agendamentoRoute from './routes/agendamentoRoute.js';

const clerkSecretKey = process.env.CLERK_SECRET_KEY?.trim();
const clerkPublishableKey = process.env.CLERK_PUBLISHABLE_KEY?.trim();
const invalidClerkKeys = [
    { name: 'CLERK_SECRET_KEY', value: clerkSecretKey, prefix: 'sk_' },
    { name: 'CLERK_PUBLISHABLE_KEY', value: clerkPublishableKey, prefix: 'pk_' },
].filter(({ value, prefix }) => !value?.startsWith(prefix));

if (invalidClerkKeys.length > 0) {
    const keyNames = invalidClerkKeys.map(({ name }) => name).join(', ');
    throw new Error(
        `Configure chaves reais do Clerk em .env: ${keyNames}. ` +
        'Use as chaves do Clerk Dashboard (sk_... e pk_...).',
    );
}

const app = express();

app.use(cors());
app.use(clerkMiddleware({
    secretKey: clerkSecretKey,
    publishableKey: clerkPublishableKey,
}));
app.use(express.json());
app.use('/usuarios', userRoute);
app.use('/barbearias/:barbeariaId/barbeiros', barbeiroRoute);
app.use('/barbearias/:barbeariaId/disponibilidades', disponibilidadeRoute);
app.use('/barbearias', barbeariaRoute);
app.use('/agendamentos', agendamentoRoute);

app.get('/', (req, res) => {
    res.json({
        mensagem: 'API da barbearia funcionando!',
        status: 'online',
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`API da barbearia rodando em http://localhost:${PORT}`);
});
