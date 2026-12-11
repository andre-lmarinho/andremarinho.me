---
title: Kestrel
summary: An agent for Microsoft email and calendars with approval before changes.
seoDescription: An agent for Microsoft accounts that shows which actions it can take and asks for approval before sending email, scheduling, or deleting items.
date: 2026-01-22
tags: TypeScript, Node.js, MCP, Microsoft Graph, SSE
alt: Kestrel cover diagram linking an action request to its permission and activity log
demo:
  alt: Kestrel permissions screen showing Auto, Ask, and Off policies
  caption: The reconstructed permissions screen shows which Microsoft actions run automatically, require approval, or stay off.
---

## Context

An agent connected to Microsoft accounts needs different permissions to search a message, draft a reply, send it, or change a calendar. The same boundary matters when it can reach files and notes.

The client product brought work and personal Microsoft accounts into one conversation across Outlook, Calendar, OneDrive, OneNote, and Teams. The interface had to make two things clear: what the agent was trying to do, and whether it could act without asking.

## My role

I built the conversation and account screens, including tool calls, permissions, approvals, and the activity timeline. I chose the architecture and stack, reviewed pull requests, and worked on the backend and infrastructure with the other two developers.

## Scope

The team delivered:

- natural-language search and communication workflows across Outlook, Calendar, OneDrive, OneNote, and Teams;
- visible tool calls for searches, drafts, free-time checks, sends, and calendar changes;
- per-tool policies of Auto, Ask, or Off;
- recorded human approval for sensitive external actions, including sends, scheduling, and deletions;
- connected-account and MCP-server management;
- an audit timeline for agent activity;
- streamed agent output and tool state over SSE.

The Next.js application called a tRPC API. Separate Node.js MCP services connected to Microsoft Graph through OAuth2 with PKCE, incremental synchronization, and webhooks. The agent received defined tools rather than a Microsoft Graph token; refresh tokens were encrypted, and access scopes were limited by account.

## Decisions

### Turn permissions into interface state

Each tool displayed its policy, Auto, Ask, or Off, so users could see what was allowed before an action. Sends, scheduling, and deletions needed approval, with the decision recorded in the activity history.

### Render tool calls as first-class objects

A prose response is not enough when an agent can affect another system. Arguments, results, status, account, and approval state were represented explicitly so the user could audit the path from request to side effect.

### Use MCP as the capability boundary

The product gave the agent a defined set of tools instead of a Microsoft Graph token. That kept account access and scopes behind a boundary the permission interface could describe.

:::figure{label="FIG. 01" meta="KESTREL / CAPABILITY BOUNDARY" caption="The agent calls defined tools. Each tool's policy decides whether a call runs, waits for approval or is off. Sensitive actions also pass through a recorded approval."}
<svg viewBox="0 0 360 300" role="img" aria-labelledby="fig-kestrel-boundary">
  <title id="fig-kestrel-boundary">The agent calls defined MCP tools. Each tool applies its policy: Auto runs the call, Ask waits for the person, and Off blocks it. Sensitive actions such as sends, scheduling and deletions require recorded approval before reaching Microsoft Graph.</title>
  <defs>
    <marker id="fig-kestrel-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="60" y="26" width="240" height="34" rx="4"/>
      <rect x="60" y="82" width="240" height="34" rx="4"/>
      <rect x="60" y="138" width="240" height="34" rx="4" class="stroke-warning"/>
      <rect x="60" y="194" width="240" height="34" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="180" y="47">Agent</text>
      <text x="180" y="103">MCP tool · policy Auto, Ask or Off</text>
      <text x="180" y="152" class="fill-warning">Human approval</text><text x="180" y="165" font-size="8.5" class="fill-muted">sends · scheduling · deletions</text>
      <text x="180" y="215" class="fill-accent">Microsoft Graph</text>
    </g>
    <g fill="none" marker-end="url(#fig-kestrel-arrow)" class="stroke-faint">
      <path d="M180 60 V82"/>
      <path d="M180 116 V138"/>
      <path d="M180 172 V194"/>
    </g>
    <text x="180" y="258" font-size="8.5" class="fill-muted">Approval decisions are recorded in the activity timeline.</text>
    <text x="180" y="276" font-size="8.5" class="fill-muted">Auto runs · Ask waits · Off blocks</text>
  </g>
</svg>
:::

## Disclosure

The client asked not to be named. "Kestrel," its identity, accounts, messages, dates, activity, and interface were created or altered for this portfolio reconstruction. The image shows an email search as a tool-call card beside calendar and inbox context.

The capabilities and my responsibilities describe the delivered product. The visual uses synthetic data and does not reproduce the client's original interface. No client repository or production metric is public.
