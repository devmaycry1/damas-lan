export async function requestWithTimeout(request, onSlow) {
    const controller = new AbortController();
    let timedOut = false;
    const slowTimer = setTimeout(onSlow, 5000);
    const timeoutTimer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 60000);

    try {
        return await request(controller.signal);
    } catch (error) {
        if (timedOut) {
            throw new Error(
                'A solicitação excedeu o limite de 60 segundos. Verifique a conexão e tente novamente.',
                {cause: error}
            );
        }
        throw error;
    } finally {
        clearTimeout(slowTimer);
        clearTimeout(timeoutTimer);
    }
}
