import OpenAI from "openai";

type CreateKaopuClientOptions = {
  apiKey: string;
  baseUrl: string;
};

export function createKaopuClient(options: CreateKaopuClientOptions): OpenAI {
  return new OpenAI({
    apiKey: options.apiKey,
    baseURL: options.baseUrl.replace(/\/+$/, ""),
  });
}

export const DEFAULT_KAOPU_OCR_MODEL = "hunyuanocr";
export const DEFAULT_KAOPU_MEDGEMMA_MODEL = "medgemma-27b-it";
