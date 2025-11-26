export interface Setting {
  id: number;
  sync_enabled: boolean;
  last_sync_time: string | null;
  onboarding_completed: boolean;
}

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  DataContract: undefined;
  Main: undefined;
};

