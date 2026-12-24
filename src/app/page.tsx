import type { Metadata } from "next";
import { HomeExperience } from "@/components/gallery/HomeExperience";
import { profile, site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  path: "/",
  description: site.bio,
  image: "/og/home.jpg",
});

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.nome,
  url: site.url,
  jobTitle: profile.role,
  description: site.bio,
  sameAs: [site.linkedin, site.github],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
      <HomeExperience />
    </>
  );
}
