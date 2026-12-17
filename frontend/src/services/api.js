const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured');
}

async function ensureCsrfCookie() {
    const response = await fetch(`${API_BASE_URL}/sanctum/csrf-cookie`, {
        method: 'GET',
        credentials: 'include',
        headers: {
            Accept: 'application/json',
        },
    });

    if (!response.ok) {
        throw new Error('Failed to initialize CSRF cookie');
    }
}

function getCookie(name) {
    const cookiePrefix = `${name}=`;

    const cookie = document.cookie
        .split(';')
        .map((item) => item.trim())
        .find((item) => item.startsWith(cookiePrefix));

    return cookie
        ? decodeURIComponent(cookie.substring(cookiePrefix.length))
        : null;
}

export async function apiRequest(url, options = {}) {
    const {
        method = 'GET',
        body,
        headers = {},
        signal,
    } = options;

    const requestMethod = method.toUpperCase();

    const requestHeaders = new Headers(headers);

    requestHeaders.set('Accept', 'application/json');

    let requestBody;

    if (body !== undefined) {
        if (body instanceof FormData) {
            requestBody = body;
        } else {
            requestHeaders.set('Content-Type', 'application/json');
            requestBody = JSON.stringify(body);
        }
    }

    const needsCsrf = !['GET', 'HEAD', 'OPTIONS'].includes(requestMethod);

    if (needsCsrf) {
        await ensureCsrfCookie();

        const token = getCookie('XSRF-TOKEN');

        if (!token) {
            throw new Error('CSRF token not found');
        }

        requestHeaders.set('X-XSRF-TOKEN', token);
    }

    const response = await fetch(`${API_BASE_URL}${url}`, {
        method: requestMethod,
        credentials: 'include',
        headers: requestHeaders,
        body: requestBody,
        signal,
    });

    let data = null;

    if (response.status !== 204) {
        const responseText = await response.text();

        if (responseText) {
            try {
                data = JSON.parse(responseText);
            } catch {
                data = { message: responseText };
            }
        }
    }

    if (!response.ok) {
        const error = new Error(
            data?.message || `HTTP error: ${response.status}`
        );

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
}
