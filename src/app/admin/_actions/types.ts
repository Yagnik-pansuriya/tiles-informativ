export type ActionState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  // Changes on every submit so the client can react to repeated identical results.
  at?: number;
};

export const initialState: ActionState = { ok: false };
