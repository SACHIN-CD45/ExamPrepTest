import React, { useEffect } from 'react';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SeoHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  breadcrumbs?: BreadcrumbItem[];
  faqs?: FaqItem[];
  articleMeta?: {
    publishedTime?: string;
    modifiedTime?: string;
    authorName?: string;
    section?: string;
    tags?: string[];
  };
  reviewStats?: {
    avgRating: number;
    totalReviews: number;
  };
  customSchema?: Record<string, any>;
  noIndex?: boolean;
}

const DEFAULT_TITLE = "Examlyn — Free Mock Tests, Video Classes, Board Important Questions & OMR Sheets";
const DEFAULT_DESCRIPTION = "Attempt free online mock tests, free video classes, free test series, and previous year papers with Hindi-English solutions for Class 10th, 11th & 12th Boards (CBSE, Bihar Board BSEB, UP Board UPMSP, MP Board MPBSE, Rajasthan Board RBSE), SSC CGL, Railways RRB NTPC, Bihar/UP/MP Police & Banking.";
const DEFAULT_KEYWORDS = "Examlyn, free mock test, free video class, free test series, 10th board most important questions, 12th board most important questions, Bihar Board 10th 12th model paper 2027, CBSE sample paper 2027, UP Board model paper 2027, MP Board important questions 2027, Rajasthan Board RBSE model paper 2027, RRB NTPC repeated questions, SSC CGL mock test, Bihar Police UP Police mock test, printable OMR sheet";
const DEFAULT_OG_IMAGE = "https://www.examlyn.in/images/hero-edtech-aspirants.jpg";
const BASE_URL = "https://www.examlyn.in";

const getCleanCanonicalUrl = (raw?: string): string => {
  if (raw) {
    try {
      const u = new URL(raw, BASE_URL);
      return `${BASE_URL}${u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '')}`;
    } catch {
      return BASE_URL;
    }
  }
  if (typeof window !== 'undefined' && window.location) {
    const p = window.location.pathname || '/';
    return `${BASE_URL}${p === '/' ? '/' : p.replace(/\/+$/, '')}`;
  }
  return `${BASE_URL}/`;
};

export const SeoHead: React.FC<SeoHeadProps> = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  canonicalUrl,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  breadcrumbs,
  faqs,
  articleMeta,
  reviewStats,
  customSchema,
  noIndex = false,
}) => {
  const resolvedCanonical = getCleanCanonicalUrl(canonicalUrl);
  useEffect(() => {
    // 1. Dynamic Page Title
    document.title = title;

    // Helper to safely set/create meta tag
    const setMetaTag = (attrName: string, attrVal: string, content: string) => {
      let element = document.querySelector(`meta[${attrName}="${attrVal}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Helper to safely set/create link tag
    const setLinkTag = (rel: string, href: string) => {
      let element = document.querySelector(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement('link');
        element.setAttribute('rel', rel);
        document.head.appendChild(element);
      }
      element.setAttribute('href', href);
    };

    // 2. Primary SEO Meta Tags (clean canonical + hreflang)
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'keywords', keywords);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    setLinkTag('canonical', resolvedCanonical);

    const setHrefLang = (hreflang: string, href: string) => {
      let el = document.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', 'alternate');
        el.setAttribute('hreflang', hreflang);
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };
    setHrefLang('en-IN', resolvedCanonical);
    setHrefLang('hi-IN', resolvedCanonical);
    setHrefLang('x-default', resolvedCanonical);

    // 3. OpenGraph Social Sharing
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', resolvedCanonical);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:site_name', 'Examlyn');

    // 4. Twitter / X Meta
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImage);
    setMetaTag('name', 'twitter:card', 'summary_large_image');

    // 5. Build Dynamic JSON-LD Schema Graph
    const schemaGraph: any[] = [
      {
"@type": "WebPage",
"@id": `${resolvedCanonical}#webpage`,
"url": resolvedCanonical,
"name": title,
"description": description,
"alternateName": ["Examlyn.in", "ExamLyn", "Examlyn by SumioTech", "Eximlyn", "Examly CBT"],
"isPartOf": {
"@type": "WebSite",
"@id": `${BASE_URL}/#website`,
"name": "Examlyn",
"alternateName": ["Examlyn.in", "ExamLyn", "Examlyn by SumioTech", "Eximlyn"],
"url": BASE_URL,
        },
      }
    ];

    // Breadcrumbs Schema
    if (breadcrumbs && breadcrumbs.length > 0) {
      schemaGraph.push({
"@type": "BreadcrumbList",
"@id": `${resolvedCanonical}#breadcrumb`,
"itemListElement": breadcrumbs.map((crumb, idx) => ({
"@type": "ListItem",
"position": idx + 1,
"name": crumb.name,
"item": crumb.url.startsWith('http') ? crumb.url : `${BASE_URL}${crumb.url}`
        }))
      });
    }

    // FAQ Schema
    if (faqs && faqs.length > 0) {
      schemaGraph.push({
"@type": "FAQPage",
"@id": `${resolvedCanonical}#faq`,
"mainEntity": faqs.map(f => ({
"@type": "Question",
"name": f.question,
"acceptedAnswer": {
"@type": "Answer",
"text": f.answer
          }
        }))
      });
    }

    // Article Schema for Blogs
    if (ogType === 'article' && articleMeta) {
      schemaGraph.push({
"@type": "Article",
"@id": `${resolvedCanonical}#article`,
"headline": title,
"description": description,
"image": ogImage,
"datePublished": articleMeta.publishedTime || new Date().toISOString(),
"dateModified": articleMeta.modifiedTime || new Date().toISOString(),
"author": {
"@type": "Person",
"name": articleMeta.authorName || "Examlyn Editorial Board"
        },
"publisher": {
"@type": "EducationalOrganization",
"name": "Examlyn by SumioTech",
"alternateName": ["EXAMLYN.IN", "Eximlyn"],
"logo": {
"@type": "ImageObject",
"url": `${BASE_URL}/examlyn-icon-512.png`
          }
        },
"mainEntityOfPage": {
"@type": "WebPage",
"@id": resolvedCanonical
        },
"keywords": articleMeta.tags ? articleMeta.tags.join(', ') : keywords
      });
    }

    // Custom Extra Schema
    if (customSchema) {
      schemaGraph.push(customSchema);
    }

    // Software Application Schema
    const softwareAppSchema: any = {
"@type": "SoftwareApplication",
"name": "Examlyn",
"alternateName": ["Examlyn Android App", "Examlyn CBT", "Eximlyn"],
"applicationCategory": "EducationalApplication",
"operatingSystem": "Web, Android, iOS, Windows, macOS",
"downloadUrl": `${BASE_URL}/Examlyn.apk`
    };

    // Only inject genuine verified AggregateRating when actual reviews exist
    if (reviewStats && reviewStats.totalReviews > 0) {
      softwareAppSchema.aggregateRating = {
"@type": "AggregateRating",
"ratingValue": reviewStats.avgRating.toFixed(1),
"ratingCount": reviewStats.totalReviews.toString(),
"bestRating": "5",
"worstRating": "1"
      };
    }

    schemaGraph.push(softwareAppSchema);

    const fullJsonLd = {
"@context": "https://schema.org",
"@graph": schemaGraph
    };

    // Inject into head
    const SCRIPT_ID = 'dynamic-seo-schema-ld';
    let scriptTag = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = SCRIPT_ID;
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(fullJsonLd, null, 2);

    return () => {
      // Clean up script on unmount if needed
    };
  }, [title, description, keywords, resolvedCanonical, ogType, ogImage, breadcrumbs, faqs, articleMeta, reviewStats, customSchema, noIndex]);

  return null;
};
export default SeoHead;
