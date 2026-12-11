"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FaqItem } from "@/lib/page-blocks";
import { decodeHtmlEntities } from "@/lib/utils/plain-text";
import { recordSiteEvent } from "@/lib/analytics";

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <Accordion>
      {items.map(({ id, q, a }, index) => (
        <AccordionItem
          key={id ?? index}
          value={id ?? String(index)}
          className="border-border"
        >
          <AccordionTrigger
            data-analytics-impression-id={`faq-${id ?? index}`}
            data-analytics-section="faq"
            data-analytics-position={index + 1}
            onClick={() =>
              recordSiteEvent("content_click", {
                elementId: `faq-${id ?? index}`,
                section: "faq",
                source: "faq",
                position: index + 1,
              })
            }
            className="py-4 text-base text-brand-dark"
          >
            <span className="font-medium">{q}</span>
          </AccordionTrigger>
          <AccordionContent>
            <p className="text-sm whitespace-pre-line text-text-subtle">
              {decodeHtmlEntities(a)}
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
