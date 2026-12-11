export const tratarErroPrisma = (error, res) => {
    if (error?.code === 'P2002') {
        res.status(409).json({
            error: 'Já existe um registro com esses dados em um campo único.',
        });
        return true;
    }

    if (error?.code === 'P2003') {
        res.status(409).json({
            error: 'Não foi possível concluir a operação porque há registros relacionados ou uma referência inválida.',
        });
        return true;
    }

    if (error?.code === 'P2025') {
        res.status(404).json({
            error: 'O registro ou uma referência relacionada não foi encontrado.',
        });
        return true;
    }

    if (error?.code === 'P2034') {
        res.status(409).json({
            error: 'O registro foi alterado por outra operação. Tente novamente.',
        });
        return true;
    }

    return false;
};