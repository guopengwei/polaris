import { ArrowRightIcon } from "lucide-react";
import { href, Link } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { Button } from "~/components/ui/button";
import { ScrollReveal, StaggerGrid } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import type { Route } from "./+types/about";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageMeta = getMetaDictionary(matches)?.staticPages?.about?.meta;
  if (
    typeof pageMeta?.title !== "string" ||
    typeof pageMeta.description !== "string"
  )
    return pageTitle();
  const title = pageMeta.title.replace("{app}", AppInfo.name);
  const description = pageMeta.description;
  const url = "https://polaris.dpath.ai/about";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

export default function AboutRoute() {
  const { staticPages } = useTranslations();
  const { about } = staticPages;

  return (
    <StaticPageLayout>
      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <h1 className="mb-4 font-bold text-3xl sm:text-4xl lg:text-5xl">
                {about.hero.title}
              </h1>
              <p className="text-lg text-muted-foreground sm:text-xl">
                {about.hero.description}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Mission Section */}
      <section className="bg-muted/30 py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {about.mission.title}
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {about.mission.content}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Story Section */}
      <section className="py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {about.story.title}
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {about.story.content}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Values Section */}
      <section className="bg-muted/30 py-16">
        <Container maxWidth="7xl">
          <ScrollReveal className="mb-12 text-center">
            <h2 className="font-semibold text-2xl sm:text-3xl">
              {about.values.title}
            </h2>
          </ScrollReveal>
          <StaggerGrid
            staggerDelay={0.15}
            className="mx-auto grid max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2"
          >
            {about.values.items.map((value) => (
              <div
                key={value.title}
                className="rounded-xl border border-border/60 bg-background p-6"
              >
                <h3 className="mb-2 font-semibold text-lg">{value.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </StaggerGrid>
        </Container>
      </section>

      {/* Team Section */}
      <section className="py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {about.team.title}
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {about.team.content}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-2xl text-center">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {about.cta.title}
              </h2>
              <p className="mb-8 text-muted-foreground">
                {about.cta.description}
              </p>
              <Button size="lg" asChild>
                <Link to={href("/auth/sign-up")}>
                  {about.cta.button}
                  <ArrowRightIcon className="ml-2 size-4" />
                </Link>
              </Button>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </StaticPageLayout>
  );
}
