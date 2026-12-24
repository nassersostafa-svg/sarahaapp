export const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:5000';

export type Envelope<T> = { message: string; success: boolean; data: T };

export type Attachment = { secure_url: string };

export type Message = {
  _id: string;
  content: string;
  attachment: Attachment[];
  createdAt: string;
};

export type Inbox = {
  messages: Message[];
  page: number;
  limit: number;
  total: number;
  pages: number;
};

export type Profile = {
  _id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  profile: { secure_url: string } | null;
  joinedAt: string;
  messageCount: number;
};

export type Session = { accessToken: string; refreshToken: string };

const ACCESS_KEY = 'saraha.accessToken';
const REFRESH_KEY = 'saraha.refreshToken';

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  save(session: Session) {
    localStorage.setItem(ACCESS_KEY, session.accessToken);
    localStorage.setItem(REFRESH_KEY, session.refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Relative upload paths are served by the API, so they get its origin. */
export const mediaUrl = (path: string) =>
  /^https?:\/\//i.test(path) ? path : `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;

async function rawRequest<T>(path: string, init: RequestInit, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const text = await response.text();
  const body = text ? (JSON.parse(text) as Partial<Envelope<T>> & { message?: string }) : {};

  if (!response.ok) {
    throw new ApiError(body.message || 'Something went wrong', response.status);
  }
  return body as T;
}

let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const refreshToken = tokens.refresh;
  if (!refreshToken) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const result = await rawRequest<Envelope<Session>>('/auth/refresh', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
        tokens.save(result.data);
        return true;
      } catch {
        tokens.clear();
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, init, tokens.access);
  } catch (error) {
    const retryable = error instanceof ApiError && error.status === 401 && tokens.refresh;
    if (!retryable || !(await refreshSession())) throw error;
    return rawRequest<T>(path, init, tokens.access);
  }
}

export const api = {
  me: () => request<Envelope<Profile>>('/user'),
  profile: (id: string) => request<Envelope<Profile>>(`/user/${id}`),
  inbox: (page = 1, limit = 20) =>
    request<Envelope<Inbox>>(`/message?page=${page}&limit=${limit}`),
  login: (email: string, password: string) =>
    request<Envelope<Session>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (fullName: string, email: string, password: string) =>
    request<Envelope<{ email: string; devOtp?: string }>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),
  verify: (email: string, otp: string) =>
    request<Envelope<Session>>('/auth/verifyOtp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    }),
  resendCode: (email: string) =>
    request<Envelope<{ email: string; devOtp?: string }>>('/auth/sendOtp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  sendMessage: (receiverId: string, content: string, image: File | null) => {
    const form = new FormData();
    form.set('content', content);
    if (image) form.append('attachments', image);
    return request<Envelope<{ _id: string; createdAt: string }>>(`/message/${receiverId}`, {
      method: 'POST',
      body: form,
    });
  },
};
