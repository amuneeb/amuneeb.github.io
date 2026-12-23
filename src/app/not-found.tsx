import type { Metadata } from "next";
import { careerVaultCaseStudy, profile } from "@/data/profile";
import { aiOperationsCaseStudy } from "@/data/ai-operations-case-study";
import { falahPlatformCaseStudy } from "@/data/falah-platform-case-study";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { InlineLink } from "@/components/ui/InlineLink";
import { SectionHeading } from "@/components/SectionHeading";

export const metadata: Metadata = {
  title: `Page not found — ${profile.name}`,
};

const caseStudies = [
  aiOperationsCaseStudy,
  careerVaultCaseStudy,
  falahPlatformCaseStudy,
];

export default function NotFound() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-24">
      <header className="mb-14">
        <p className="text-accent-700 dark:text-accent-400 mb-3 text-sm font-medium tracking-widest uppercase">
          404
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="mt-6 leading-relaxed text-neutral-700 dark:text-neutral-300">
          The link may be old or mistyped. Try the home page, or one of the case
          studies below.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="primary">
            Go to the home page
          </ButtonLink>
        </div>
      </header>

      <section aria-labelledby="case-studies-heading">
        <SectionHeading id="case-studies-heading">Case studies</SectionHeading>
        <ul className="mt-4 space-y-3">
          {caseStudies.map((study) => (
            <li key={study.slug} className="font-medium">
              <InlineLink href={`/${study.slug}/`}>{study.name}</InlineLink>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
