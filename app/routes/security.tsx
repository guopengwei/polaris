import { data, useLoaderData } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { ScrollReveal } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { loadLegalDocuments } from "~/lib/i18n/legal-documents-loader";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getLegalDocument } from "~/lib/legal/documents";
import type { Route } from "./+types/security";

type LoaderData = {
  documents: Awaited<ReturnType<typeof loadLegalDocuments>>;
};

const SECURITY_META_FALLBACK = {
  title: "Security Overview",
  description:
    "Learn how Polaris protects health data with encryption, access controls, audit logging, and a secure Cloudflare Workers architecture.",
};

export async function loader({ request }: Route.LoaderArgs) {
  const { language } = await resolveRequestLanguage(request);
  const documents = await loadLegalDocuments(language);
  return data<LoaderData>({ documents });
}

export const meta: Route.MetaFunction = ({ data }) => {
  const loaderData = data as LoaderData | undefined;
  const document = loaderData?.documents
    ? getLegalDocument(loaderData.documents, "security")
    : SECURITY_META_FALLBACK;
  const title = `${document.title} | ${AppInfo.name}`;
  const description = document.description;
  const url = "https://polaris.dpath.ai/security";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

export default function SecurityRoute() {
  const { documents } = useLoaderData<typeof loader>();
  const document = getLegalDocument(documents, "security");

  return (
    <StaticPageLayout>
      <section className="py-16 sm:py-20">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl">
            <ScrollReveal>
              <h1 className="mb-4 font-bold text-3xl sm:text-4xl">
                {document.title}
              </h1>
              <p className="mb-12 text-lg text-muted-foreground">
                {document.description}
              </p>
            </ScrollReveal>

            <div className="space-y-8">
              {document.sections.map((section, index) => (
                <ScrollReveal key={section.heading} delay={0.1 * (index + 1)}>
                  <div className="space-y-4">
                    <h2 className="font-semibold text-xl">{section.heading}</h2>
                    {section.content.map((paragraph, pIndex) => (
                      <p
                        key={`${section.heading}-${pIndex}`}
                        className="text-muted-foreground leading-relaxed"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </StaticPageLayout>
  );
}
