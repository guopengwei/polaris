import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { Button } from "~/components/ui/button";
import { ScrollReveal } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/help";

export const meta: Route.MetaFunction = ({ matches }) => {
  const dictionary = getMetaDictionary(matches);
  const { meta: pageMeta } = dictionary.staticPages.help;
  const title = pageMeta.title.replace("{app}", AppInfo.name);
  const description = pageMeta.description;
  const url = "https://polaris.dpath.ai/help";
  const ogImage = "https://polaris.dpath.ai/polaris-logo.svg";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: ogImage },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-border/60 border-b">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-4 text-left"
      >
        <span className="font-medium">{question}</span>
        <ChevronDownIcon
          className={cn(
            "size-5 text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <div
        className={cn(
          "overflow-hidden transition-all duration-200",
          isOpen ? "max-h-96 pb-4" : "max-h-0",
        )}
      >
        <p className="text-muted-foreground leading-relaxed">{answer}</p>
      </div>
    </div>
  );
}

export default function HelpRoute() {
  const { staticPages } = useTranslations();
  const { help } = staticPages;
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categoryKeys = Object.keys(help.categories).filter(
    (k) => k !== "all",
  ) as Array<keyof typeof help.categories>;

  const filteredFaqs = activeCategory
    ? help.faqs.filter((faq) => faq.category === activeCategory)
    : help.faqs;

  return (
    <StaticPageLayout>
      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <h1 className="mb-4 font-bold text-3xl sm:text-4xl lg:text-5xl">
                {help.hero.title}
              </h1>
              <p className="text-lg text-muted-foreground sm:text-xl">
                {help.hero.description}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Category Filter */}
      <section className="border-border/40 border-b bg-muted/30 py-4">
        <Container maxWidth="7xl">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant={activeCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(null)}
            >
              {help.categories.all}
            </Button>
            {categoryKeys.map((key) => (
              <Button
                key={key}
                variant={activeCategory === key ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveCategory(key)}
              >
                {help.categories[key]}
              </Button>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ Section */}
      <section className="py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl">
            <ScrollReveal>
              <div className="rounded-xl border border-border/60 bg-background">
                {filteredFaqs.map((faq) => (
                  <FAQItem
                    key={`${faq.category}-${faq.question}`}
                    question={faq.question}
                    answer={faq.answer}
                  />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Contact CTA */}
      <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-2xl text-center">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {help.contact.title}
              </h2>
              <p className="mb-8 text-muted-foreground">
                {help.contact.description}
              </p>
              <Button size="lg" asChild>
                <Link to="/contact">{help.contact.button}</Link>
              </Button>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </StaticPageLayout>
  );
}
