import { vi } from "vitest";

// Mock cloudflare:email module for tests
export class EmailMessage {
  constructor(
    public from: string,
    public to: string,
    public raw: string,
  ) {}
}

// Mock the cloudflare:email module
vi.mock("cloudflare:email", () => ({
  EmailMessage,
}));
