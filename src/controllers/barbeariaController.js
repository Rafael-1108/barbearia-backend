import BarbeariaModel from '../model/barbeariaModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const textoValido = (valor, maximo = Infinity) => (
    typeof valor === 'string'
    && valor.trim().length > 0
    && valor.trim().length <= maximo
);

const textoOpcionalValido = (valor, maximo) => (
    valor === undefined
    || valor === null
    || (typeof valor === 'string' && valor.trim().length <= maximo)
);

const camposOpcionais = (body, atual = {}) => ({
    fotoUrl: Object.hasOwn(body, 'fotoUrl')
        ? (typeof body.fotoUrl === 'string' ? body.fotoUrl.trim() || null : body.fotoUrl)
        : atual.fotoUrl,
    local: Object.hasOwn(body, 'local')
        ? (typeof body.local === 'string' ? body.local.trim() || null : body.local)
        : atual.local,
    telefone: Object.hasOwn(body, 'telefone')
        ? (typeof body.telefone === 'string' ? body.telefone.trim() || null : body.telefone)
        : atual.telefone,
});

export const criar = async (req, res) => {
    try {
        const { nome, fotoUrl, local, telefone } = req.body ?? {};
        if (!textoValido(nome, 150)) {
            return res.status(400).json({ error: 'Informe o nome da barbearia (até 150 caracteres).' });
        }
        if (
            !textoOpcionalValido(fotoUrl, 2048)
            || !textoOpcionalValido(local, 2000)
            || !textoOpcionalValido(telefone, 20)
        ) {
            return res.status(400).json({ error: 'Foto, local ou telefone possuem formato inválido.' });
        }

        const data = await new BarbeariaModel({
            donoId: req.usuario.id,
            nome: nome.trim(),
            ...camposOpcionais(req.body),
        }).criar();

        return res.status(201).json({ message: 'Barbearia criada com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar barbearia:', error);
        return res.status(500).json({ error: 'Erro ao criar barbearia.' });
    }
};

export const buscarTodas = async (req, res) => {
    try {
        return res.status(200).json(await BarbeariaModel.buscarPublicas());
    } catch (error) {
        console.error('Erro ao buscar barbearias:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbearias.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.barbeariaId);
        const data = id === null ? null : await BarbeariaModel.buscarPublicaPorId(id);
        if (!data) return res.status(404).json({ error: 'Barbearia não encontrada.' });
        return res.status(200).json({ data });
    } catch (error) {
        console.error('Erro ao buscar barbearia:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbearia.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.barbeariaId);
        if (id === null) return res.status(400).json({ error: 'ID de barbearia inválido.' });
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }
        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Informe ao menos um campo para atualizar.' });
        }

        const atual = await BarbeariaModel.buscarPorId(req.barbearia.donoId, id);
        if (!atual) return res.status(404).json({ error: 'Barbearia não encontrada.' });

        let donoId = req.barbearia.donoId;
        if (Object.hasOwn(req.body, 'donoId')) {
            if (req.clerkUsuario.publicMetadata?.role !== 'admin') {
                return res.status(403).json({ error: 'Somente um administrador pode alterar o dono.' });
            }
            donoId = req.body.donoId;
            if (donoId !== null && obterId(donoId) === null) {
                return res.status(400).json({ error: 'donoId deve ser um inteiro positivo ou null.' });
            }
        }

        const nome = Object.hasOwn(req.body, 'nome') ? req.body.nome : atual.nome;
        if (!textoValido(nome, 150)) {
            return res.status(400).json({ error: 'Informe um nome válido (até 150 caracteres).' });
        }
        const opcionais = camposOpcionais(req.body, atual);
        if (
            !textoOpcionalValido(opcionais.fotoUrl, 2048)
            || !textoOpcionalValido(opcionais.local, 2000)
            || !textoOpcionalValido(opcionais.telefone, 20)
        ) {
            return res.status(400).json({ error: 'Foto, local ou telefone possuem formato inválido.' });
        }

        const data = await new BarbeariaModel({
            id,
            donoId,
            donoIdAtual: req.barbearia.donoId,
            nome: nome.trim(),
            ...opcionais,
        }).atualizar();
        return res.status(200).json({ message: 'Barbearia atualizada com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar barbearia:', error);
        return res.status(500).json({ error: 'Erro ao atualizar barbearia.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.barbeariaId);
        if (id === null) return res.status(400).json({ error: 'ID de barbearia inválido.' });
        await new BarbeariaModel({ id, donoId: req.barbearia.donoId }).deletar();
        return res.status(200).json({ message: 'Barbearia excluída com sucesso.' });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir barbearia:', error);
        return res.status(500).json({ error: 'Erro ao excluir barbearia.' });
    }
};
