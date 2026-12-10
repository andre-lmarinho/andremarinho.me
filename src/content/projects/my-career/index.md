---
title: my-career
description: A career workflow built on reusable agent skills, evidence-backed records, job-fit scoring, and application tracking.
date: 2026-07-22
tags: AI agents, Markdown, Python, Typst, Documentation
alt: Terminal card summarizing application records, job-fit scoring, source documents, and the separation between agent workflows and private career records
---

## Context

A job search spreads career facts, résumés, job postings, and outcomes across different files and services. An agent needs both reliable records and clear rules for how to use them.

I built the workflow in `agent-infra`, a codebase of reusable professional skills and support tools. It uses my separate, private `my-context` repository for career facts, derived documents, and application records. This keeps personal data outside the reusable infrastructure while letting an agent work with it through chat.

## My role

I created and maintain `agent-infra` for my own career workflow. I defined shared rules for evidence, privacy, and writing; built skills for professional context, branding, content, and applications; and implemented the job-fit and vacancy-record scripts.

## Scope

The workflow spans the infrastructure and its configured data repository:

- **Context documents** — a hierarchy in `my-context` that distinguishes factual sources (experiences, projects, events) from summaries and derived pieces such as résumés, letters, and LinkedIn material;
- **Opportunity assessment** — the `job-fit-v3` protocol classifies each requirement and produces an adherence score, a coverage figure and unmet required gaps, with results stored in the application record;
- **Application records** — one folder per application with the posting, the assessment and the outcome; records are located by path and frontmatter, not by conversation memory;
- **Derived materials** — résumé bases for four tracks in Portuguese and English as source files compiled to PDF with Typst, platform form snippets, letters, and a self-contained portable profile document readable outside the repository;
- **Reusable agent skills** — `professional-context`, `personal-brand`, `professional-content`, `career-applications`, and `docs-maintenance` in `agent-infra`, with focused references loaded by task;
- **Validation** — tests for job-fit calculations and vacancy records, checks for shared writing rules, and a script for plain-English guidance.

The repository has operated my own search since July 2026.

## Decisions

### Correct the facts first, then their consumers

The hierarchy places experiences, projects and events above summaries, and summaries above derived pieces. A confirmed fact is updated in its source first; a search by term then finds the summaries and pieces affected by a rename or correction. Historical snapshots of sent material stay untouched — they prove what was sent, not what is true today.

These procedures help an agent find the affected documents without relying on conversation memory.

:::figure{label="FIG. 01" meta="MY-CONTEXT / HIERARCHY" caption="Updates start at the factual source and flow to the material derived from it. Sent snapshots sit outside the flow, because they record what was sent."}
<svg viewBox="0 0 360 290" role="img" aria-labelledby="fig-context-hierarchy">
  <title id="fig-context-hierarchy">Three levels of career context. Factual sources at the top: experiences, projects and events. Summaries in the middle. Derived pieces at the bottom: résumés, letters and profile material. Corrections flow downward from the source, and sent snapshots stay outside the flow.</title>
  <defs>
    <marker id="fig-hierarchy-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="40" y="28" width="200" height="44" rx="4" class="stroke-accent"/>
      <rect x="40" y="108" width="200" height="44" rx="4"/>
      <rect x="40" y="188" width="200" height="44" rx="4"/>
      <rect x="264" y="108" width="80" height="44" rx="4" stroke-dasharray="4 3" class="stroke-faint"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="140" y="46">Facts</text>
      <text x="140" y="60" font-size="8.5" class="fill-muted">experiences · projects · events</text>
      <text x="140" y="126">Summaries</text>
      <text x="140" y="206">Derived pieces</text>
      <text x="140" y="220" font-size="8.5" class="fill-muted">résumés · letters · profile</text>
      <text x="304" y="126" font-size="9" class="fill-muted">Sent</text>
      <text x="304" y="140" font-size="8.5" class="fill-muted">snapshots</text>
    </g>
    <g fill="none" marker-end="url(#fig-hierarchy-arrow)" class="stroke-accent">
      <path d="M140 72 V108"/>
      <path d="M140 152 V188"/>
    </g>
    <text x="180" y="262" font-size="9" class="fill-muted">Fix the source first, then search the consumers.</text>
  </g>
</svg>
:::

### Let the agent classify and the script compute

The scoring script never classifies requirements, inspects résumés or decides outcomes; it only evaluates rows the skill has already classified, applying fixed weights and factors. Missing evidence is `unknown`, never an implicit gap — unknown requirements leave the score but keep lowering coverage, and coverage below a threshold marks the assessment as provisional. Required gaps are highlighted regardless of the final score.

The split keeps arithmetic deterministic and reviewable while the judgment stays where the evidence is.

:::figure{label="FIG. 02" meta="JOB-FIT / RESPONSIBILITY" caption="The agent classifies each requirement. The script only applies fixed weights to those rows and reports the result."}
<svg viewBox="0 0 360 250" role="img" aria-labelledby="fig-job-fit-split">
  <title id="fig-job-fit-split">The agent classifies each requirement against the evidence and marks missing evidence as unknown. The script receives those rows, applies fixed weights and factors, and produces an adherence score, a coverage figure and the list of unmet required gaps.</title>
  <defs>
    <marker id="fig-split-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="8" y="30" width="344" height="78" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
    <text x="20" y="48" font-size="9.5" text-anchor="start" class="fill-muted">Agent (skill)</text>
    <rect x="20" y="58" width="150" height="40" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="95" y="75" font-size="9.5" class="fill-foreground">Classifies each</text>
    <text x="95" y="89" font-size="8.5" class="fill-muted">requirement · unknown if no evidence</text>
    <path d="M180 78 H196" fill="none" marker-end="url(#fig-split-arrow)" class="stroke-faint"/>
    <rect x="200" y="58" width="144" height="40" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="272" y="75" font-size="9.5" class="fill-foreground">Rows passed on</text>
    <text x="272" y="89" font-size="8.5" class="fill-muted">to the scoring script</text>

    <rect x="8" y="130" width="344" height="78" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-accent"/>
    <text x="20" y="148" font-size="9.5" text-anchor="start" class="fill-accent">Script</text>
    <rect x="20" y="158" width="150" height="40" rx="4" class="fill-accent/7 stroke-accent"/>
    <text x="95" y="175" font-size="9.5" class="fill-foreground">Applies fixed weights</text>
    <text x="95" y="189" font-size="8.5" class="fill-muted">and factors</text>
    <path d="M180 178 H196" fill="none" marker-end="url(#fig-split-arrow)" class="stroke-faint"/>
    <rect x="200" y="158" width="144" height="40" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="272" y="175" font-size="9.5" class="fill-foreground">Score · coverage</text>
    <text x="272" y="189" font-size="8.5" class="fill-muted">unmet required gaps</text>
    <text x="180" y="234" font-size="9" class="fill-muted">The script never classifies a requirement or decides an outcome.</text>
  </g>
</svg>
:::

### Register applications as records, not intentions

Each application lives in its own folder with a posting, an assessment and an outcome. Frontmatter fields such as source and description are mandatory, and a sent application is only marked as applied when I confirm the submission — résumés prepared without confirmation do not become applications. The pattern preserves PDFs and snapshots so each record can reconstruct what actually happened.

### Keep reusable workflows apart from personal records

`agent-infra` holds the methods; `my-context` holds the evidence and application history. The configuration connects them without copying personal records into the reusable workflow repository.

The boundary lets the skills work with configured sources while keeping private facts and submitted materials in their existing location.

### Validate the structure; test the workflow by use

Lint, security checks and unit tests verify skill metadata, dangerous-content handling and scoring arithmetic, and check that résumé sources still compile to the expected PDFs. None of these prove the workflows behave well: a change to a skill's flow requires exercising a realistic task in a temporary workspace, without handing the reviewer the expected answer.

The `my-context` repository contains private career and application records. The case describes `agent-infra` and its configured workflow, not a public copy of those personal records.
