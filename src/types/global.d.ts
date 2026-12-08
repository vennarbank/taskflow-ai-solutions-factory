declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL?: string;
      NEXTAUTH_SECRET?: string;
      NEXTAUTH_URL?: string;
      DEMO_EMAIL?: string;
      DEMO_PASSWORD?: string;
      DEMO_TIMEZONE?: string;
    }
  }
}
export {};
