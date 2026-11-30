import { MailIcon, MapPinIcon, ShieldIcon } from "lucide-react";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { ScrollReveal, StaggerGrid } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import type { Route } from "./+types/contact";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageMeta = getMetaDictionary(matches)?.staticPages?.contact?.meta;
  if (
    typeof pageMeta?.title !== "string" ||
    typeof pageMeta.description !== "string"
  )
    return pageTitle();
  const title = pageMeta.title.replace("{app}", AppInfo.name);
  const description = pageMeta.description;
  const url = "https://polaris.dpath.ai/contact";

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

export default function ContactRoute() {
  const { staticPages } = useTranslations();
  const { contact } = staticPages;

  return (
    <StaticPageLayout>
      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <h1 className="mb-4 font-bold text-3xl sm:text-4xl lg:text-5xl">
                {contact.hero.title}
              </h1>
              <p className="text-lg text-muted-foreground sm:text-xl">
                {contact.hero.description}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Contact Cards */}
      <section className="bg-muted/30 py-16">
        <Container maxWidth="7xl">
          <StaggerGrid
            staggerDelay={0.15}
            className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2"
          >
            {/* Email Support */}
            <div className="rounded-xl border border-border/60 bg-background p-6">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10">
                <MailIcon className="size-6 text-primary" />
              </div>
              <h2 className="mb-2 font-semibold text-lg">
                {contact.email.title}
              </h2>
              <p className="mb-4 text-muted-foreground text-sm">
                {contact.email.description}
              </p>
              <a
                href={`mailto:${contact.email.address}`}
                className="font-medium text-link hover:underline"
              >
                {contact.email.address}
              </a>
            </div>

            {/* Security */}
            <div className="rounded-xl border border-border/60 bg-background p-6">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10">
                <ShieldIcon className="size-6 text-primary" />
              </div>
              <h2 className="mb-2 font-semibold text-lg">
                {contact.security.title}
              </h2>
              <p className="mb-4 text-muted-foreground text-sm">
                {contact.security.description}
              </p>
              <a
                href={`mailto:${contact.security.address}`}
                className="font-medium text-link hover:underline"
              >
                {contact.security.address}
              </a>
            </div>
          </StaggerGrid>
        </Container>
      </section>

      {/* Response Time & Company Info */}
      <section className="py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 sm:grid-cols-2">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-xl">
                {contact.response.title}
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {contact.response.description}
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <h2 className="mb-4 font-semibold text-xl">
                {contact.company.title}
              </h2>
              <div className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 size-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{contact.company.name}</p>
                  <p className="text-muted-foreground text-sm">
                    {contact.company.location}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </StaticPageLayout>
  );
}
