import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as ga4 from "../domains/google/ga4.js";
import { run, READ, WRITE, confirm, dateRange, pickRange } from "./shared.js";

export function registerAnalyticsTools(server: McpServer) {
  // ---------- GA4 ----------
  server.registerTool(
    "ga4_list_properties",
    { title: "GA4 properties", description: "GA4 accounts and properties this Google account can access.", annotations: READ },
    () => run(() => ga4.listProperties()),
  );
  server.registerTool(
    "ga4_data_streams",
    { title: "GA4 web streams", description: "Data streams of a property, with the G-XXXX measurement ID.", inputSchema: { property: z.string() }, annotations: READ },
    ({ property }) => run(() => ga4.dataStreams(property)),
  );
  server.registerTool(
    "ga4_report",
    {
      title: "GA4 report",
      description: "Runs a GA4 Data API report (any dimensions/metrics).",
      inputSchema: {
        property: z.string().describe('"properties/123" or "123"'),
        dimensions: z.array(z.string()).default(["pagePath"]),
        metrics: z.array(z.string()).default(["sessions"]),
        ...dateRange,
        limit: z.number().int().min(1).max(10000).default(100),
        orderByMetric: z.string().optional(),
      },
      annotations: READ,
    },
    (a) => run(() => ga4.runReport(a.property, { ...pickRange(a), dimensions: a.dimensions, metrics: a.metrics, limit: a.limit, orderByMetric: a.orderByMetric })),
  );
  server.registerTool(
    "ga4_organic_landing_pages",
    {
      title: "Organic landing pages",
      description: "Landing pages from Organic Search with sessions, engagement rate, average duration and key events: which rankings actually bring value.",
      inputSchema: { property: z.string(), ...dateRange, limit: z.number().int().min(1).max(1000).default(50) },
      annotations: READ,
    },
    (a) => run(() => {
      const r = pickRange(a);
      return ga4.organicLandingPages(a.property, r.startDate, r.endDate, a.limit);
    }),
  );
  server.registerTool(
    "ga4_create_key_event",
    {
      title: "Create GA4 key event",
      description: "Marks an event as a key event (conversion). Dry run unless confirm=true.",
      inputSchema: { property: z.string(), eventName: z.string(), confirm },
      annotations: WRITE,
    },
    ({ property, eventName, confirm }) => run(() => ga4.createKeyEvent(property, eventName, confirm)),
  );
}
