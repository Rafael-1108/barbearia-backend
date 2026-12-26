import DisponibilidadeModel from '../model/disponibilidadeModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const obterHora = (valor) => {
    if (typeof valor !== 'string') return null;
    const match = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.exec(valor);
    if (!match) return null;
    const [hora, minuto, segundo = '0'] = valor.split(':').map(Number);
    return new Date(Date.UTC(1970, 0, 1, hora, minuto, segundo));
};

const validarDados = (body, atual = {}) => {
    const diaSemana = Object.hasOwn(body, 'diaSemana') ? body.diaSemana : atual.diaSemana;
    const horaInicio = Object.hasOwn(body, 'horaInicio')
        ? obterHora(body.horaInicio)
        : atual.horaInicio;
    const horaFim = Object.hasOwn(body, 'horaFim')
        ? obterHora(body.horaFim)
        : atual.horaFim;
    const intervaloMinutos = Object.hasOwn(body, 'intervaloMinutos')
        ? body.intervaloMinutos
        : atual.intervaloMinutos ?? null;
    const ativo = Object.hasOwn(body, 'ativo') ? body.ativo : atual.ativo ?? true;

    if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) {
        return { error: 'diaSemana deve ser um inteiro entre 0 (domingo) e 6 (sábado).' };
    }
    if (!horaInicio || !horaFim || horaFim <= horaInicio) {
        return { error: 'Informe horaInicio e horaFim válidos, com horaFim posterior à horaInicio.' };
    }
    if (
        intervaloMinutos !== null
        && (!Number.isSafeInteger(intervaloMinutos) || intervaloMinutos <= 0)
    ) {
        return { error: 'intervaloMinutos deve ser um inteiro positivo ou null.' };
    }
    if (typeof ativo !== 'boolean') return { error: 'ativo deve ser booleano.' };

    return { data: { diaSemana, horaInicio, horaFim, intervaloMinutos, ativo } };
};

export const criar = async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ error: 'Envie os dados da disponibilidade.' });
        }
        const validacao = validarDados(req.body);
        if (validacao.error) return res.status(400).json({ error: validacao.error });

        const data = await new DisponibilidadeModel({
            ...validacao.data,
            barbeariaId: req.barbeariaId,
        }).criar();
        return res.status(201).json({ message: 'Disponibilidade criada com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar disponibilidade:', error);
        return res.status(500).json({ error: 'Erro ao criar disponibilidade.' });
    }
};

export const buscarTodas = async (req, res) => {
    try {
        return res.status(200).json(
            await DisponibilidadeModel.buscarTodos(req.barbeariaId),
        );
    } catch (error) {
        console.error('Erro ao buscar disponibilidades:', error);
        return res.status(500).json({ error: 'Erro ao buscar disponibilidades.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de disponibilidade inválido.' });
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }

        const atual = await DisponibilidadeModel.buscarPorId(req.barbeariaId, id);
        if (!atual) return res.status(404).json({ error: 'Disponibilidade não encontrada.' });
        const validacao = validarDados(req.body, atual);
        if (validacao.error) return res.status(400).json({ error: validacao.error });

        const data = await new DisponibilidadeModel({
            id,
            barbeariaId: req.barbeariaId,
            ...validacao.data,
        }).atualizar();
        return res.status(200).json({ message: 'Disponibilidade atualizada com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar disponibilidade:', error);
        return res.status(500).json({ error: 'Erro ao atualizar disponibilidade.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de disponibilidade inválido.' });
        const atual = await DisponibilidadeModel.buscarPorId(req.barbeariaId, id);
        if (!atual) return res.status(404).json({ error: 'Disponibilidade não encontrada.' });
        await new DisponibilidadeModel({ id, barbeariaId: req.barbeariaId }).deletar();
        return res.status(200).json({ message: 'Disponibilidade excluída com sucesso.', deletada: atual });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir disponibilidade:', error);
        return res.status(500).json({ error: 'Erro ao excluir disponibilidade.' });
    }
};
