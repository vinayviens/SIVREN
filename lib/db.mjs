import postgres from 'postgres';

let connection;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('Database unavailable');
  connection ??= postgres(process.env.DATABASE_URL, {
    max: 5, idle_timeout: 20, connect_timeout: 8, prepare: false
  });
  return connection;
}
