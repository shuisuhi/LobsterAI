// IPC channel constants for Agent Profile (Agent Market) operations
// Following the String Literal Constants pattern from AGENTS.md

export const CoworkAgentIpcChannel = {
  List:   'cowork:agents:list',
  Create: 'cowork:agents:create',
  Update: 'cowork:agents:update',
  Delete: 'cowork:agents:delete',
} as const;

export type CoworkAgentIpcChannel = typeof CoworkAgentIpcChannel[keyof typeof CoworkAgentIpcChannel];
