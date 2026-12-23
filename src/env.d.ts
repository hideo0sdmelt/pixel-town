/** Claude のアーティファクトとして公開したときに使える、作り直し時の状態引き継ぎ */
interface ClaudeHot {
  data?: Record<string, unknown>;
  ready?: (start: (data?: Record<string, unknown>) => void) => void;
  snapshot?: (get: () => unknown) => void;
}

interface Window {
  claude?: { hot?: ClaudeHot };
}
