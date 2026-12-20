import { PaginatedResponse } from "../../../types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;


// ========================================
// AUTH HEADERS
// ========================================

const getAuthHeaders = (isFormData: boolean = false) => {
    const token = document.cookie
        .split("; ")
        .find(row => row.startsWith("access_token="))
        ?.split("=")[1];

    const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
    };

    if (!isFormData) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
};


// ========================================
// BUILD REQUEST
// ========================================

const buildRequest = (data: unknown) => {
    const isFormData = data instanceof FormData;

    return {
        headers: getAuthHeaders(isFormData),
        body: isFormData
            ? data
            : JSON.stringify(data),
    };
};


// ========================================
// HANDLE API ERROR
// ========================================

const handleApiError = async (
    response: Response,
    defaultMessage: string
): Promise<never> => {

    const error = await response.json().catch(() => null);

    // console.error("API Error:", error);

    throw new Error(
        error?.detail ||
        error?.message ||
        defaultMessage
    );
};


// ========================================
// GET DATA
// ========================================

export const getData = async <T,>(
    endpoint: string,
    page: number = 1,
    pageSize: number = 10,
    search: string = ""
): Promise<PaginatedResponse<T>> => {

    const [path, existingQuery] = endpoint.split("?");

    const params = new URLSearchParams(existingQuery ?? "");

    params.set("page", String(page));
    params.set("page_size", String(pageSize));

    if (search.trim()) {
        params.set("search", search.trim());
    }

    const response = await fetch(
        `${API_URL}/api/${path}?${params.toString()}`,
        {
            method: "GET",
            headers: getAuthHeaders(),
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch data");
    }

    return response.json();
};


// ========================================
// GET DATA WITHOUT PAGINATION
// ========================================

export const getDataByIdNoPagination = async <T,>(
    endpoint: string
): Promise<T> => {

    const response = await fetch(
        `${API_URL}/api/${endpoint}/`,
        {
            method: "GET",
            headers: getAuthHeaders(),
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch data");
    }

    return response.json();
};


// ========================================
// GET DATA WITH QUERY PARAMS (NO PAGINATION)
// Para sa mga endpoint na may filters pero hindi paginated,
// hal. summary/totals. Ang query string ay inilalagay
// pagkatapos ng trailing slash.
// ========================================

export const getDataWithParams = async <T,>(
    endpoint: string,
    params: Record<string, string> = {}
): Promise<T> => {

    const query = new URLSearchParams(params).toString();

    const response = await fetch(
        `${API_URL}/api/${endpoint}/${query ? `?${query}` : ""}`,
        {
            method: "GET",
            headers: getAuthHeaders(),
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch data");
    }

    return response.json();
};


// ========================================
// CREATE RECORD
// ========================================

export const createRecord = async <T, TData>(
    endpoint: string,
    data: TData
): Promise<T> => {

    const { headers, body } = buildRequest(data);

    const response = await fetch(
        `${API_URL}/api/${endpoint}/`,
        {
            method: "POST",
            headers,
            body,
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to create record");
    }

    return response.json();
};


// ========================================
// UPDATE RECORD
// ========================================

export const updateRecord = async <T, TData>(
    endpoint: string,
    id: number,
    data: T
): Promise<TData> => {

    const { headers, body } = buildRequest(data);

    const response = await fetch(
        `${API_URL}/api/${endpoint}/${id}/`,
        {
            method: "PUT",
            headers,
            body,
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to update record");
    }

    return response.json();
};


// ========================================
// PATCH RECORD
// ========================================

export const patchRecord = async <T, TData>(
    endpoint: string,
    id: number,
    data: T
): Promise<TData> => {

    const { headers, body } = buildRequest(data);

    const response = await fetch(
        `${API_URL}/api/${endpoint}/${id}/`,
        {
            method: "PATCH",
            headers,
            body,
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to update record");
    }

    return response.json();
};


// ========================================
// DELETE RECORD
// ========================================

export const deleteRecord = async (
    endpoint: string,
    id: number
): Promise<void> => {

    const response = await fetch(
        `${API_URL}/api/${endpoint}/${id}/`,
        {
            method: "DELETE",
            headers: getAuthHeaders(),
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to delete record");
    }
};


export const getAPI = async (
    endpoint: string,

): Promise<void> => {

    const response = await fetch(
        `${API_URL}/api/${endpoint}/`,
        {
            method: "GET",
            headers: getAuthHeaders(),
        }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch record");
    }
};