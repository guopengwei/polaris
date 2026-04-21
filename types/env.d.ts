declare namespace Cloudflare {
  interface Env {
    BETTER_AUTH_SECRET: string;
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECRET: string;
    EMAIL_SENDER_NAME: string;
    EMAIL_SENDER_ADDRESS: string;
  }
}

declare namespace NodeJS {
  interface ProcessEnv {
    BETTER_AUTH_SECRET: string;
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECRET: string;
    EMAIL_SENDER_NAME: string;
    EMAIL_SENDER_ADDRESS: string;
  }
}
