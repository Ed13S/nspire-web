import type { CASRequest, CASResponse } from './casWorker';

type PendingEntry = {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

class CASBridge {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, PendingEntry>();
  private readonly timeoutMs = 8000;

  constructor() {
    this.worker = new Worker(new URL('./casWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<CASResponse>) => this.handleMessage(e.data);
    this.worker.onerror = () => this.restartWorker();
  }

  private handleMessage(msg: CASResponse) {
    const entry = this.pending.get(msg.id);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.pending.delete(msg.id);
    if (msg.status === 'success') {
      entry.resolve(msg.result ?? '');
    } else {
      entry.reject(new Error(msg.error ?? 'CAS evaluation failed'));
    }
  }

  private restartWorker() {
    this.worker.terminate();
    this.worker = new Worker(new URL('./casWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<CASResponse>) => this.handleMessage(e.data);
    this.worker.onerror = () => this.restartWorker();
    for (const [id, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(new Error('CAS worker crashed and was restarted'));
      this.pending.delete(id);
    }
  }

  evaluateSymbolic(expression: string): Promise<string> {
    const id = this.nextId++;
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('CAS evaluation timed out'));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      const req: CASRequest = { id, expression };
      this.worker.postMessage(req);
    });
  }
}

export const casBridge = new CASBridge();
