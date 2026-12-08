import { sanityClient } from "sanity:client";
import { defineQuery } from "groq";
import type {
  CASE_STUDIES_QUERY_RESULT,
  DESCRIPTION_QUERY_RESULT,
  GALLERY_QUERY_RESULT,
  HERO_IMAGES_QUERY_RESULT,
  SITE_SETTINGS_QUERY_RESULT,
} from "../../../sanity.types.ts";

/**
 * Wraps a fetch so a build asks Sanity once and every page shares the answer.
 * Dev fetches fresh each time, since a long-lived server would keep serving
 * stale content. Used by the getters below.
 */
const memoize = <T>(load: () => Promise<T>): (() => Promise<T>) => {
  let request: Promise<T> | undefined;
  return () => {
    if (import.meta.env.DEV) return load();
    request ??= load();
    return request;
  };
};

const HERO_IMAGES_QUERY = defineQuery(
  `*[_id == "homePage"][0].heroImages[defined(asset)] { asset, hotspot, crop }`,
);

/** Hero trail images, in the order set in the Studio. */
export async function getHeroImages(): Promise<
  NonNullable<HERO_IMAGES_QUERY_RESULT>
> {
  return (await sanityClient.fetch(HERO_IMAGES_QUERY)) ?? [];
}

const GALLERY_QUERY = defineQuery(
  `*[_id == "gallery"][0].items[defined(asset) && defined(aspectRatio)] { alt, aspectRatio, asset, hotspot, crop, "services": services[defined(@->title)]->title, "video": video.asset->url }`,
);

type GalleryItems = NonNullable<GALLERY_QUERY_RESULT>;

/**
 * Images for the infinite gallery, in the order set in the Studio. Stuff and
 * the clip route both call it.
 */
export const getGalleryItems = memoize(
  async (): Promise<GalleryItems> =>
    (await sanityClient.fetch(GALLERY_QUERY)) ?? [],
);

const SERVICES_QUERY = defineQuery(
  `*[_type == "service" && defined(title)] | order(orderRank, title asc).title`,
);

const CASE_STUDIES_QUERY =
  defineQuery(`*[_type == "caseStudy" && defined(slug.current)] | order(orderRank, title asc) {
  title,
  "slug": slug.current,
  "services": services[defined(@->title)]->title,
  description,
  featureGallery[defined(asset)] { alt, asset, hotspot, crop, "layout": coalesce(layout, "default") },
  engagement,
  "heroImage": select(defined(heroImage.asset) => heroImage { alt, asset, hotspot, crop }, null),
  brief,
  briefGallery[defined(asset)] { alt, asset, hotspot, crop, "layout": coalesce(layout, "default") },
  approach,
  approachGallery[defined(asset)] { alt, asset, hotspot, crop, "layout": coalesce(layout, "default") }
}`);

/**
 * Case studies as stored in the Studio, in its order. Read them through
 * `getCaseStudies`. Home and the case study pages both call it.
 */
export const getCaseStudyDocuments = memoize(
  (): Promise<CASE_STUDIES_QUERY_RESULT> =>
    sanityClient.fetch(CASE_STUDIES_QUERY),
);

/**
 * Titles of every service, in Studio order. The footer calls it on every page.
 */
export const getServices = memoize(
  (): Promise<string[]> => sanityClient.fetch(SERVICES_QUERY),
);

type SiteSettingsResult = NonNullable<SITE_SETTINGS_QUERY_RESULT>;

/** Content shown on every page, from the Site Settings document in the Studio. */
export type SiteSettings = {
  navigation: NonNullable<SiteSettingsResult["navigation"]>;
  socialLinks: NonNullable<SiteSettingsResult["socialLinks"]>;
  /** Default meta description for pages that don't set their own. Empty when unset. */
  seoDescription: string;
};

const SITE_SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0] {
  "navigation": navigation[defined(label) && defined(href)] { label, href },
  "socialLinks": socialLinks[defined(label) && defined(url)] { label, url },
  seoDescription
}`);

const fetchSiteSettings = async (): Promise<SiteSettings> => {
  const settings = await sanityClient.fetch(SITE_SETTINGS_QUERY);
  return {
    navigation: settings?.navigation ?? [],
    socialLinks: settings?.socialLinks ?? [],
    seoDescription: settings?.seoDescription?.trim() ?? "",
  };
};

/**
 * Site Settings, with empty lists when the document or a field is missing. The
 * nav and page head call it on every page.
 */
export const getSiteSettings = memoize(fetchSiteSettings);

/** The Home description, for the hero and the mobile menu. */
export type Description = {
  /** Runs of text, flagged where the Studio's Highlight mark is applied. */
  runs: NonNullable<DESCRIPTION_QUERY_RESULT>;
  /** Plain text. Empty when unset. */
  text: string;
};

const DESCRIPTION_QUERY =
  defineQuery(`*[_id == "homePage"][0].description[0].children[defined(text)] {
  text,
  "highlight": "highlight" in coalesce(marks, [])
}`);

const fetchDescription = async (): Promise<Description> => {
  const runs: Description["runs"] =
    (await sanityClient.fetch(DESCRIPTION_QUERY)) ?? [];
  return {
    runs,
    text: runs
      .map((run) => run.text)
      .join("")
      .trim(),
  };
};

/** The Home description. The nav calls it on every page. */
export const getDescription = memoize(fetchDescription);
