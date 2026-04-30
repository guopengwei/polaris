import { data } from "react-router";
import type { Route } from "./+types/managed-patient-upload-links.$token.documents";

export async function action(_args: Route.ActionArgs) {
  return data(
    { status: "error", message: "Public upload is not implemented yet." },
    { status: 501 },
  );
}
