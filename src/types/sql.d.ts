// Drizzle migrations import generated .sql files as strings (inline-import babel
// plugin at runtime; this ambient declaration satisfies the type checker).
declare module '*.sql' {
  const content: string;
  export default content;
}
