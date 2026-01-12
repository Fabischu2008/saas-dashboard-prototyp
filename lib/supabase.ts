// Mock Supabase client - Supabase wird nicht mehr verwendet
// Diese Datei existiert nur für Kompatibilität mit dem bestehenden Code

export const supabase = {
  channel: () => ({
    on: () => ({ subscribe: () => {}, unsubscribe: () => {} }),
    unsubscribe: () => {},
    send: () => {},
  }),
  from: () => ({
    select: () => ({
      order: () => ({
        limit: () => ({
          single: () => ({ data: null, error: { code: 'PGRST116', message: 'Supabase not configured' } }),
          data: [], error: null
        }),
        data: [], error: null
      }),
      data: [], error: null
    }),
    insert: () => ({ error: { message: 'Supabase not configured' } }),
  }),
  removeChannel: () => {},
}
