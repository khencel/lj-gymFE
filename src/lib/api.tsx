const API_URL = process.env.NEXT_PUBLIC_API_URL;
console.log("API_URL:", API_URL);
if (!API_URL) {
    throw new Error(
        "NEXT_PUBLIC_API_URL is not configured."
    );
}

export const handleApiError = async (response: Response, fallback: string) => {
    let data: unknown = null;

    try {
        data = await response.json();
    } catch {
        // walang JSON body
    }

    throw Object.assign(new Error(fallback), {
        status: response.status,
        data,
    });
};

export async function api<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        await handleApiError(response, "No active account found with the given credentials");
    }

    return data;
}