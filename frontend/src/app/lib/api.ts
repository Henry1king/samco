const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ??
  'http://localhost:4000/api/v1';

export type ApiErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export class ApiError extends Error {
  code: string;
  details?: unknown;
  status: number;

  constructor(status: number, body: ApiErrorBody | undefined) {
    super(body?.error?.message ?? 'Unable to contact SAMCOS. Please try again.');
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.error?.code ?? 'NETWORK_ERROR';
    this.details = body?.error?.details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, undefined);
  }

  const body = (await response.json().catch(() => undefined)) as
    | ApiSuccess<T>
    | ApiErrorBody
    | undefined;

  if (!response.ok || body?.success === false) {
    throw new ApiError(response.status, body as ApiErrorBody | undefined);
  }

  return (body as ApiSuccess<T>).data;
}
