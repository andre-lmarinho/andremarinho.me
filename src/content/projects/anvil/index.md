---
title: Anvil
summary: A browser IDE for reviewing and running AI-written code.
seoDescription: A browser IDE where developers can inspect and run an AI agent's code changes, then undo a step if needed.
date: 2026-05-22
tags: TypeScript, WebSockets, Git, xterm.js
alt: Anvil cover diagram connecting an agent, code workspace, and preview
demo:
  alt: Anvil workspace with the agent conversation next to a running browser preview
  caption: "Anonymized reconstruction: the agent conversation stays in view while the developer checks the running app."
---

## Context

The client needed a browser workspace where a developer could ask an agent to change a project, inspect the files it touched, and run the result. The editor, terminal, and preview had to stay in sync; otherwise, a panel could show code that was no longer running.

## My role

I built the three-panel workspace and worked on the sandbox infrastructure that connected the agent, project files, and running processes. On the three-person team, I chose the architecture and stack and reviewed pull requests.

## Scope

The team delivered:

- an agent conversation that planned and applied file changes;
- a navigable file tree and syntax-highlighted editor;
- a browser terminal backed by a real PTY;
- streamed agent, file, and process events;
- a Code/Preview workflow with hot reload;
- Git checkpoints for agent steps;
- controls for running and deploying the project.

Each project ran in an isolated, temporary environment. A Go sandbox manager orchestrated execution on Firecracker. Project data, sessions, tool calls, and checkpoints were persisted, while WebSockets carried terminal output, file events, and agent updates.

:::figure{label="FIG. 01" meta="ANVIL / EXECUTION" caption="Each project runs in its own temporary sandbox. Persistence keeps the session state. WebSockets return output and events to the workspace."}
<svg viewBox="0 0 360 290" role="img" aria-labelledby="fig-anvil-execution">
  <title id="fig-anvil-execution">The agent conversation sends requests to a Go sandbox manager. The manager runs each project in an isolated Firecracker sandbox. Project data, sessions, tool calls and checkpoints persist in storage. WebSockets carry terminal output, file events and agent updates back to the workspace.</title>
  <defs>
    <marker id="fig-anvil-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="60" y="28" width="240" height="34" rx="4"/>
      <rect x="60" y="82" width="240" height="34" rx="4"/>
      <rect x="60" y="136" width="240" height="34" rx="4" class="stroke-accent"/>
      <rect x="20" y="200" width="150" height="34" rx="4"/>
      <rect x="190" y="200" width="150" height="34" rx="4"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="180" y="49">Agent conversation</text>
      <text x="180" y="103">Go sandbox manager</text>
      <text x="180" y="157" class="fill-accent">Firecracker sandbox per project</text>
      <text x="95" y="221">Persisted state</text>
      <text x="265" y="221">Workspace UI</text>
    </g>
    <g fill="none" marker-end="url(#fig-anvil-arrow)" class="stroke-faint">
      <path d="M180 62 V82"/>
      <path d="M180 116 V136"/>
      <path d="M90 170 V200"/>
    </g>
    <path d="M300 153 H330 V217 H340" fill="none" stroke-dasharray="4 3" marker-end="url(#fig-anvil-arrow)" class="stroke-accent"/>
    <text x="330" y="270" font-size="8.5" class="fill-muted">WebSocket · terminal, files, agent</text>
  </g>
</svg>
:::

## Decisions

### Keep the development loop in one frame

Conversation, files, code, process output, and preview belonged in the same workspace because each explains the state of the others. Moving them into separate pages would make the user reconstruct that state mentally.

### Treat live output as product state

The interface had to keep file events, terminal output, and agent progress in sync so that a stale panel would not contradict another.

### Make reversibility visible

Each agent step became a Git checkpoint the developer could inspect or return to from the interface.

:::figure{label="FIG. 02" meta="ANVIL / CHECKPOINTS" caption="Each agent step leaves a Git checkpoint. The developer can inspect any checkpoint or return to it from the interface."}
<svg viewBox="0 0 360 150" role="img" aria-labelledby="fig-anvil-checkpoints">
  <title id="fig-anvil-checkpoints">Three agent steps, each followed by a Git checkpoint. The developer can inspect any checkpoint or return the project to it.</title>
  <g class="font-body" text-anchor="middle">
    <path d="M40 60 H320" fill="none" class="stroke-border"/>
    <g class="fill-surface-2 stroke-border">
      <rect x="18" y="40" width="88" height="40" rx="4"/>
      <rect x="136" y="40" width="88" height="40" rx="4"/>
      <rect x="254" y="40" width="88" height="40" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="62" y="56">Agent step 1</text>
      <text x="62" y="70" font-size="8.5" class="fill-muted">checkpoint</text>
      <text x="180" y="56">Agent step 2</text>
      <text x="180" y="70" font-size="8.5" class="fill-muted">checkpoint</text>
      <text x="298" y="56" class="fill-accent">Agent step 3</text>
      <text x="298" y="70" font-size="8.5" class="fill-muted">checkpoint</text>
    </g>
    <text x="180" y="112" font-size="9" class="fill-muted">Inspect any checkpoint or return to it.</text>
  </g>
</svg>
:::

The product also asked for confirmation before destructive commands.

## Disclosure

The client asked not to be named. "Anvil," its identity, sample project, data, and interface were created or altered for this portfolio reconstruction. The image shows an agent plan and changed files beside a TypeScript editor, development-server output, branch state, and Run and Deploy controls.

The capabilities and my role describe the delivered engagement; the published visual does not reproduce the client's original product. No client repository or production metric is public.
