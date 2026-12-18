import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { useCopy } from "./language";
import { PhotoLimits } from "./record-photo";

export default function Submit() {
  const { t } = useCopy();
  const { token: reference } = useParams();
  const proof = useRef<{ reference: string; secret: string } | null>(null);
  const [state, setState] = useState<
    "loading" | "missing" | "idle" | "busy" | "done" | "error"
  >("loading");
  useEffect(() => {
    if (proof.current?.reference !== reference) proof.current = null;
    const readFragment = () => {
      if (!location.hash || location.hash === "#app-main-content") return;
      const secret = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname);
      if (reference && !proof.current && /^[a-f0-9-]{72}$/.test(secret)) {
        proof.current = { reference, secret };
        setState("idle");
      }
    };
    readFragment();
    setState(proof.current ? "idle" : "missing");
    // A complete link pasted over a stripped URL can be a same-page change.
    window.addEventListener("hashchange", readFragment);
    return () => window.removeEventListener("hashchange", readFragment);
  }, [reference]);
  return (
    <section className="landing">
      <h1>{t("Submit a sample record", "提交示例病历", "إرسال سجل تجريبي")}</h1>
      {state === "loading" ? null : state === "missing" ? (
        <p role="alert">
          {t(
            "Open the complete link you received to submit a file.",
            "请打开收到的完整链接以提交文件。",
            "افتح الرابط الكامل الذي تلقيته لإرسال ملف.",
          )}
        </p>
      ) : state === "done" ? (
        <p role="status">
          {t("File received", "已收到文件", "تم استلام الملف")}
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              state === "busy" ||
              !proof.current ||
              proof.current.reference !== reference
            )
              return;
            setState("busy");
            const body = new FormData(e.currentTarget);
            body.set("token", proof.current.secret);
            try {
              const res = await fetch(`/upload/${reference}`, {
                method: "POST",
                body,
                credentials: "omit",
                redirect: "error",
                referrerPolicy: "no-referrer",
              });
              if (res.status !== 204) throw new Error();
              proof.current = null;
              setState("done");
            } catch {
              setState("error");
            }
          }}
        >
          <label>
            {t(
              "Sample file up to 5 MB",
              "示例文件（最多 5 MB）",
              "ملف تجريبي حتى 5 ميغابايت",
            )}
            <input
              type="file"
              name="file"
              required
              accept=".txt,.pdf,.jpg,.jpeg,.png"
            />
          </label>
          <PhotoLimits />
          <button disabled={state === "busy"} type="submit">
            {t("Submit", "提交", "إرسال")}
          </button>
          {state === "error" && (
            <p role="alert">
              {t(
                "Upload unconfirmed. Check the file or request a new link.",
                "上传未确认。请检查文件或请求新链接。",
                "تعذّر تأكيد الرفع. تحقق من الملف أو اطلب رابطًا جديدًا.",
              )}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
