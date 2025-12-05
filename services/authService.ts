import { User, TranslationHistoryItem } from '../types';

const API_BASE = 'http://192.168.38.212:8089/DarijaGenie/api/users';

export const loginUser = async (username: string, password: string): Promise<User> => {
    const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (response.status === 404) {
        throw new Error("USER_NOT_FOUND");
    }
    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Login failed");
    }
    return await response.json();
};

export const signupUser = async (username: string, password: string): Promise<User> => {
    const response = await fetch(`${API_BASE}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Signup failed");
    }
    return await response.json();
};

export const getUserHistory = async (username: string): Promise<TranslationHistoryItem[]> => {
    try {
        const response = await fetch(`${API_BASE}/${username}/history`);
        if (response.ok) {
            return await response.json();
        }
        return [];
    } catch (e) {
        console.warn("Could not fetch history from backend", e);
        return [];
    }
};

export const addToUserHistory = async (username: string, item: TranslationHistoryItem): Promise<void> => {
    try {
        await fetch(`${API_BASE}/${username}/history`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });
    } catch (e) {
        console.error("Failed to save history to backend", e);
    }
};
