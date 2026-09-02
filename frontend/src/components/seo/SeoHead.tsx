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

const DEFAULT_TITLE = "Examlyn: Premier AI-Proctored CBT & OMR Mock Test Platform | School, College & Competitive Exams";
const DEFAULT_DESCRIPTION = "India's premier AI-monitored examination platform. Attempt 100% authentic CBT mock tests, Live Mega Arena tournaments, 1-Click Printable OMR Sheets, and study notes for SSC, Banking, Railways, Police (UP/Bihar/MP/Rajasthan), State PSC, College Degrees & School Boards.";
const DEFAULT_KEYWORDS = "Examlyn, AI proctored mock test, online CBT test series, offline printable OMR sheet, live mock test arena, AI mistake notebook, SSC CGL mock test, RRB NTPC test series, Banking IBPS SBI PO Clerk, UP Police Constable, Bihar Police CSBC, State PSC, CBSE ICSE Board, bilingual test hindi english";
const DEFAULT_OG_IMAGE = "https://www.examlyn.in/weblogoexamlyn.webp";
const BASE_URL = "https://www.examlyn.in";

export const SeoHead: React.FC<SeoHeadProps> = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  canonicalUrl = typeof window !== 'undefined' ? window.location.href : BASE_URL,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  breadcrumbs,
  faqs,
  articleMeta,
  reviewStats,
  customSchema,
  noIndex = false,
}) => {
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

    // 2. Primary SEO Meta Tags
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'keywords', keywords);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    setLinkTag('canonical', canonicalUrl);

    // 3. OpenGraph Social Sharing
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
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
        "@id": `${canonicalUrl}#webpage`,
        "url": canonicalUrl,
        "name": title,
        "description": description,
        "isPartOf": {
          "@type": "WebSite",
          "@id": `${BASE_URL}/#website`,
          "name": "Examlyn",
          "url": BASE_URL,
        },
      }
    ];

    // Breadcrumbs Schema
    if (breadcrumbs && breadcrumbs.length > 0) {
      schemaGraph.push({
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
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
        "@id": `${canonicalUrl}#faq`,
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
        "@id": `${canonicalUrl}#article`,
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
          "name": "EXAMLYN.IN",
          "logo": {
            "@type": "ImageObject",
            "url": `${BASE_URL}/weblogoexamlyn.webp`
          }
        },
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": canonicalUrl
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
      "name": "Examlyn CBT PRO",
      "applicationCategory": "EducationalApplication",
      "operatingSystem": "Web, Android, iOS, Windows, macOS",
      "offers": {
        "@type": "Offer",
        "price": "49",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock"
      }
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
  }, [title, description, keywords, canonicalUrl, ogType, ogImage, breadcrumbs, faqs, articleMeta, customSchema, noIndex]);

  return null;
};
export default SeoHead;
