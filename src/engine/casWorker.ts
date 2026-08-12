import Algebrite from 'algebrite';

export interface CASRequest {
  id: number;
  expression: string;
}

export interface CASResponse {
  id: number;
  result?: string;
  status: 'success' | 'error';
  error?: string;
}

self.onmessage = (e: MessageEvent<CASRequest>) => {
  const { id, expression } = e.data;
  try {
    const result = Algebrite.run(expression);
    const response: CASResponse = { id, result, status: 'success' };
    (self as unknown as Worker).postMessage(response);
  } catch (err) {
    const response: CASResponse = {
      id,
      status: 'error',
      error: (err as Error).message ?? String(err),
    };
    (self as unknown as Worker).postMessage(response);
  }
};
