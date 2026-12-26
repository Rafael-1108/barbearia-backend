import { clerkClient, getAuth } from '@clerk/express';
import { prisma } from '../lib/prisma.js';

// Só deixa passar quem está logado no Clerk E tem publicMetadata.role = "admin".
// O frontend manda o token da sessão no header: Authorization: Bearer <token>
export const exigirAdmin = async (req, res, next) => {
    try {
        const { userId } = getAuth(req);

        if (!userId) {
            return res.status(401).json({ error: 'Faça login para continuar.' });
        }

        const usuario = await clerkClient.users.getUser(userId);

        if (usuario.publicMetadata?.role !== 'admin') {
            return res.status(403).json({ error: 'Apenas administradores podem fazer isso.' });
        }

        req.usuarioAdmin = usuario;
        return next();
    } catch (error) {
        const status = error?.status ?? error?.statusCode;
        if (status === 404) {
            return res.status(401).json({ error: 'A sessão do Clerk não é mais válida.' });
        }

        console.error('Erro ao verificar o usuário no Clerk:', error);
        return res.status(503).json({ error: 'O serviço de autenticação está indisponível.' });
    }
};

export const exigirUsuario = async (req, res, next) => {
    try {
        const { userId: clerkUserId } = getAuth(req);
        if (!clerkUserId) {
            return res.status(401).json({ error: 'Faça login para continuar.' });
        }

        const clerkUsuario = await clerkClient.users.getUser(clerkUserId);
        const email = clerkUsuario.primaryEmailAddress?.emailAddress?.trim().toLowerCase() || null;
        const nome = [
            clerkUsuario.firstName,
            clerkUsuario.lastName,
        ].filter(Boolean).join(' ').trim() || email || 'Usuário';

        let usuario = await prisma.usuario.findUnique({ where: { clerkUserId } });
        if (!usuario && email) {
            const usuarioExistente = await prisma.usuario.findUnique({ where: { email } });
            if (usuarioExistente?.clerkUserId && usuarioExistente.clerkUserId !== clerkUserId) {
                return res.status(409).json({ error: 'Este e-mail já está vinculado a outra conta.' });
            }
            if (usuarioExistente) {
                usuario = await prisma.usuario.update({
                    where: { id: usuarioExistente.id },
                    data: { clerkUserId },
                });
            }
        }
        if (!usuario) {
            usuario = await prisma.usuario.create({
                data: { clerkUserId, nome, email },
            });
        }

        req.usuario = usuario;
        req.clerkUsuario = clerkUsuario;
        return next();
    } catch (error) {
        const status = error?.status ?? error?.statusCode;
        if (status === 404) {
            return res.status(401).json({ error: 'A sessão do Clerk não é mais válida.' });
        }
        if (error?.code === 'P2002') {
            return res.status(409).json({ error: 'A conta já está vinculada a outro usuário.' });
        }

        console.error('Erro ao carregar o usuário autenticado:', error);
        return res.status(503).json({ error: 'Não foi possível carregar sua conta.' });
    }
};

export const exigirDonoBarbearia = async (req, res, next) => {
    const barbeariaId = Number(req.params.barbeariaId);
    if (!Number.isSafeInteger(barbeariaId) || barbeariaId <= 0) {
        return res.status(400).json({ error: 'O ID da barbearia deve ser um inteiro positivo.' });
    }

    try {
        const barbearia = await prisma.barbearia.findUnique({
            where: { id: barbeariaId },
            select: { id: true, donoId: true },
        });
        if (!barbearia) {
            return res.status(404).json({ error: 'Barbearia não encontrada.' });
        }
        if (
            barbearia.donoId !== req.usuario.id
            && req.clerkUsuario.publicMetadata?.role !== 'admin'
        ) {
            return res.status(403).json({ error: 'Você não tem acesso a esta barbearia.' });
        }

        req.barbeariaId = barbeariaId;
        req.barbearia = barbearia;
        return next();
    } catch (error) {
        console.error('Erro ao verificar acesso à barbearia:', error);
        return res.status(500).json({ error: 'Erro ao verificar acesso à barbearia.' });
    }
};

export const carregarBarbearia = async (req, res, next) => {
    const barbeariaId = Number(req.params.barbeariaId);
    if (!Number.isSafeInteger(barbeariaId) || barbeariaId <= 0) {
        return res.status(400).json({ error: 'O ID da barbearia deve ser um inteiro positivo.' });
    }

    try {
        const barbearia = await prisma.barbearia.findUnique({
            where: { id: barbeariaId },
            select: { id: true, donoId: true },
        });
        if (!barbearia) {
            return res.status(404).json({ error: 'Barbearia não encontrada.' });
        }

        req.barbeariaId = barbeariaId;
        req.barbearia = barbearia;
        return next();
    } catch (error) {
        console.error('Erro ao carregar a barbearia:', error);
        return res.status(500).json({ error: 'Erro ao carregar a barbearia.' });
    }
};