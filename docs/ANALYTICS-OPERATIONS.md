# Analytics and privacy operations

## How measurement works

The public site applies the visitor's analytics choice. When analytics is allowed, the site can send consented events to the Stetsom API. The CMS **Analytics** page reads reports from that API. Google Analytics 4 and Plausible are optional destinations with separate reporting. Their totals can differ from the CMS report.

## Configure and verify

1. In the CMS, open **Configurações → Privacidade e cookies** and review the text and options shown to visitors.
2. If an external destination is required, open **Configurações → Integrações de Analytics**. Review the GA4 measurement ID or the domain registered in Plausible. Save changes and check **Disponibilidade dos scripts**. This checks script availability. Confirm actual event collection separately.
3. In a fresh browser session, reject analytics cookies. Navigate to a product and confirm that analytics events and optional scripts do not run after rejection.
4. Repeat in a fresh session with analytics allowed. Open a product and download a material. In browser developer tools, confirm that the site sends a consented event to the API. In the CMS, check **Analytics** for the same period, language and context. Use **Exportar CSV** if you need to compare the same report later.
5. For each external destination that is enabled, check the destination for the test activity. Confirm that the visited domain is the one configured for the measurement.

## Diagnose missing activity

| Symptom | First check |
| --- | --- |
| The CMS has no results | Check consent, requests to the site's analytics API, the report period, language and context. |
| The CMS has results but an external destination does not | Check the integration settings, script availability and browser blocking. Confirm the measurement ID or Plausible domain. |
| Totals differ | Compare the time range, filters, event definition and consent conditions before treating the difference as an error. |
