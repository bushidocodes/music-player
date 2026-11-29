export const DATABASE_URI: string =
  process.env.NODE_ENV === 'production'
    ? process.env.POSTGRESQL_URI!
    : process.env.DATABASE_URL || 'postgres://localhost:5432/juke';
