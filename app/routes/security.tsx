import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { ScrollReveal } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getLegalDocument } from "~/lib/legal/documents";
import type { Route } from "./+types/security";

export const meta: Route.MetaFunction = ({ matches }) => {
  const dictionary = getMetaDictionary(matches);
  const document = getLegalDocument(dictionary, "security");
  return [
    { title: `${document.title} | ${AppInfo.name}` },
    { name: "description", content: document.description },
  ];
};

export default function SecurityRoute() {
  const dictionary = useTranslations();
  const document = getLegalDocument(dictionary, "security");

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
