import { Router } from "express";
import type { Request, Response } from "express";

export const avatarsRouter = Router();

// Deterministic initials avatar rendered as SVG — no external image service or
// network dependency, so seeding/rendering avatars works fully offline.
avatarsRouter.get("/:id.svg", (req: Request, res: Response) => {
  const rawInitials = typeof req.query.initials === "string" ? req.query.initials : "?";
  const initials = escapeXml(rawInitials.slice(0, 2).toUpperCase());

  const hue = Number(req.query.hue);
  const safeHue = Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 210;
  const background = `hsl(${safeHue}, 55%, 55%)`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${initials}">
  <circle cx="32" cy="32" r="32" fill="${background}" />
  <text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600" fill="#ffffff">${initials}</text>
</svg>`;

  res.setHeader("Content-Type", "image/svg+xml");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.send(svg);
});

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (ch) => {
    switch (ch) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      default:
        return "&apos;";
    }
  });
}
