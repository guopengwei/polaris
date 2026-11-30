import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { useDeferredValue, useId, useState } from "react";
import { Link } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { ScrollReveal } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/help";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageMeta = getMetaDictionary(matches)?.staticPages?.help?.meta;
  if (
    typeof pageMeta?.title !== "string" ||
    typeof pageMeta.description !== "string"
  )
    return pageTitle();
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
  const triggerId = useId();
  const panelId = useId();

  return (
    <div className="border-border/60 border-b">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        id={triggerId}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex min-h-11 w-full items-center justify-between gap-4 py-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="font-medium">{question}</span>
        <ChevronDownIcon
          className={cn(
            "size-5 text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <section
        id={panelId}
        aria-labelledby={triggerId}
        hidden={!isOpen}
        className="pb-4"
      >
        <p className="text-muted-foreground leading-relaxed">{answer}</p>
      </section>
    </div>
  );
}

export default function HelpRoute() {
  const { common, staticPages } = useTranslations();
  const { help } = staticPages;
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase());
  const searchId = useId();

  const categoryKeys = Object.keys(help.categories).filter(
    (k) => k !== "all",
  ) as Array<keyof typeof help.categories>;

  const filteredFaqs = help.faqs.filter((faq) => {
    const categoryMatches = activeCategory
      ? faq.category === activeCategory
      : true;
    const searchMatches = deferredQuery
      ? `${faq.question} ${faq.answer}`
          .toLocaleLowerCase()
          .includes(deferredQuery)
      : true;
    return categoryMatches && searchMatches;
  });
  const resetFilters = () => {
    setQuery("");
    setActiveCategory(null);
  };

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
              <div className="relative mx-auto mt-8 max-w-xl">
                <Label htmlFor={searchId} className="sr-only">
                  {common.actions.search}
                </Label>
                <SearchIcon
                  className="absolute start-3 top-3.5 size-5 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={common.search.quickPlaceholder}
                  className="min-h-12 ps-11 text-base"
                />
              </div>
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
              aria-pressed={activeCategory === null}
            >
              {help.categories.all}
            </Button>
            {categoryKeys.map((key) => (
              <Button
                key={key}
                variant={activeCategory === key ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveCategory(key)}
                aria-pressed={activeCategory === key}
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
              {filteredFaqs.length > 0 ? (
                <div className="rounded-xl border border-border/60 bg-background px-4">
                  {filteredFaqs.map((faq) => (
                    <FAQItem
                      key={`${faq.category}-${faq.question}`}
                      question={faq.question}
                      answer={faq.answer}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-8 text-center">
                  <p className="text-muted-foreground">
                    {common.messages.noResultsFound}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={resetFilters}>
                      {common.actions.clear}
                    </Button>
                    <Button asChild>
                      <Link to="/contact">{help.contact.button}</Link>
                    </Button>
                  </div>
                </div>
              )}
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
