export type AppPage =
  | 'home'
  | 'dashboard'
  | 'sanitizer'
  | 'documentation'
  | 'about'
  | 'security';

export interface SessionAuditRecord {
  id: string;
  timestamp: string;
  action: string;
  entitiesDetected: number;
  entitiesSanitized: number;
  mode: string;
  status: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
}
