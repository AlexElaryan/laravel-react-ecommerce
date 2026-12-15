export function getApiErrorMessage(error, fallback) {
    const errors = error?.data?.errors;
    const validationMessages = errors && typeof errors === 'object'
        ? Object.values(errors)
            .flatMap((messages) => Array.isArray(messages) ? messages : [messages])
            .filter((message) => typeof message === 'string')
        : [];

    if (validationMessages.length > 0) {
        return [...new Set(validationMessages)].join(' ');
    }

    return error?.data?.message || error?.message || fallback;
}
