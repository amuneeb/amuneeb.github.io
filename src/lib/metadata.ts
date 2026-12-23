import type { Metadata } from "next";
import { site } from "@/config/site";
import { profile } from "@/data/profile";

export function previewMetadata(
  title: string,
  description: string,
  url: string,
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [
        {
          url: site.ogImage.path,
          width: site.ogImage.width,
          height: site.ogImage.height,
          alt: site.ogImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [site.ogImage.path],
    },
  };
}

export function caseStudyMetadata(study: {
  name: string;
  metaDescription: string;
  slug: string;
}): Metadata {
  const title = `${study.name} — ${profile.name}`;
  const description = study.metaDescription;
  return {
    title,
    description,
    ...previewMetadata(title, description, `${site.url}/${study.slug}/`),
  };
}
