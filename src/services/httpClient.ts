import { API_CONFIG } from '../config/apiConfig';

export class AcademicServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'ACADEMIC_ERROR') {
    super(message);
    this.name = 'AcademicServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Cliente HTTP conectado con los Blueprints REST de Python Flask.
 * Adjunta el JWT de Supabase en `Authorization: Bearer <token>` desde memoria.
 */
export class FlaskHttpClient {
  private readonly baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string = API_CONFIG.BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };

      if (this.accessToken) {
        headers.Authorization = `Bearer ${this.accessToken}`;
      }

      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          ...headers,
          ...(options.headers as Record<string, string> | undefined),
        },
      });

      if (!response.ok) {
        let errorMessage = `Error HTTP ${response.status}`;
        try {
          const payload = await response.json();
          if (payload?.error || payload?.message) {
            errorMessage = payload.error || payload.message;
          }
        } catch {
          // Mantener mensaje HTTP genérico si el cuerpo no es JSON
        }
        throw new AcademicServiceError(errorMessage, response.status, 'FLASK_HTTP_ERROR');
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof AcademicServiceError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new AcademicServiceError(
          'Tiempo de espera agotado al conectar con el servidor Flask.',
          408,
          'TIMEOUT'
        );
      }
      throw new AcademicServiceError(
        'No se pudo conectar con el servidor backend Python Flask.',
        503,
        'NETWORK_ERROR'
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  public post<T, B = unknown>(endpoint: string, body: B): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public put<T, B = unknown>(endpoint: string, body: B): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  public delete<T = void>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const flaskClient = new FlaskHttpClient();
