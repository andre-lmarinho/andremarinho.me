---
title: I Was Building Software Before I Called It Code
description: How work in finance, logistics and business intelligence led me to software product development.
date: 2026-02-17
tags: career, story, business-intelligence
---

In 2014 I worked in the finance department at Grupo Hemocat, a medical device distributor in Salvador. The finance manager updated a planning spreadsheet by hand, copying information from a printed system report almost every day.

I asked her if I could try to automate it. That became my first technical project: learning how the system's database worked and connecting Excel directly to the local SQL database.

In July 2023, software development became my main occupation. A lot of the work that led me there happened in finance, logistics and business consulting.

:::figure{label="FIG. 01" meta="CAREER / 2014–2023" caption="The roles described here, and the work that carried into software development."}
<svg viewBox="0 0 360 250" role="img" aria-labelledby="fig-career-timeline">
  <title id="fig-career-timeline">Career timeline from finance in 2014 to logistics in 2015, Duonorth in 2017, web development in 2020, and independent software engineering in July 2023.</title>
  <g class="font-body">
    <path d="M64 24 V226" fill="none" class="stroke-border"/>
    <g text-anchor="end" font-size="10.5" class="font-mono fill-muted">
      <text x="52" y="41">2014</text>
      <text x="52" y="81">2015</text>
      <text x="52" y="121">2017</text>
      <text x="52" y="161">2020</text>
      <text x="52" y="201">2023</text>
    </g>
    <g class="fill-accent">
      <circle cx="64" cy="38" r="3.5"/>
      <circle cx="64" cy="78" r="3.5"/>
      <circle cx="64" cy="118" r="3.5"/>
      <circle cx="64" cy="158" r="3.5"/>
      <circle cx="64" cy="198" r="3.5"/>
    </g>
    <g font-size="11" class="fill-foreground">
      <text x="78" y="41">Finance</text>
      <text x="78" y="81">Logistics</text>
      <text x="78" y="121">Duonorth</text>
      <text x="78" y="161">Web development</text>
      <text x="78" y="201">Independent</text>
    </g>
    <g font-size="9.5" class="fill-muted">
      <text x="78" y="55">Excel connected to the system's SQL database</text>
      <text x="78" y="95">Inventory model and Power BI dashboard</text>
      <text x="78" y="135">Business intelligence and solutions consulting</text>
      <text x="78" y="175">WordPress, themes, plugins and integrations</text>
      <text x="78" y="215">Software engineer from July</text>
    </g>
  </g>
</svg>
:::

## Connecting the spreadsheet to its source

The spreadsheet already existed. The task was to let it read from the system instead of depending on someone to copy the figures across.

That changed what a discrepancy meant. If a value was wrong in the spreadsheet, we could trace it back to the source instead of wondering whether it had been mistyped during the update.

It did not remove the need to check the numbers. Errors in the system still needed someone to investigate them. What it removed was the repeated work of extracting and transferring the information.

:::comparison{label="The spreadsheet's source" left-title="Before" left="Copy the figures by hand from a printed report, almost every day." right-title="After" right="Read directly from the system's SQL database, so a discrepancy traces back to its source."}
:::

I was learning about databases by working with one that people already depended on.

## Then came logistics

In 2015 I became logistics supervisor at the same company, working with inventory, distribution, purchasing and imports.

I modelled stock availability and built a Power BI dashboard to support purchasing and distribution decisions. A unit in stock is not one thing. It can be available, committed, in transit, in customs or on consignment. Treating all of those as the same number is how you promise a hospital something you cannot deliver.

The model had to reflect those differences so that purchasing, sales and logistics could work from the same view. Before putting the data on a screen, I had to decide what each number represented.

## How Duonorth changed

In 2017 I started Duonorth Studio as a business intelligence and business solutions consultancy. I worked with clients to understand their operations, reconcile data and build dashboards, spreadsheets and automations they could use in their daily work.

From 2020, Duonorth combined its consulting work with web development and integrations. The work connected business analysis with campaigns, websites and landing pages. I handled diagnosis, scope and the relationship with the client, bringing in specialists as the work grew.

I was both directing technical work and implementing it: WordPress sites, themes, plugins, interfaces and integrations in HTML, CSS, JavaScript and PHP.

Duonorth closed in June 2023. The following month, I began working independently as a software engineer.

## What carried over

I still ask where the data lives before designing anything on top of it, and what someone needs when they bring me a requirement. Knowing what they will do with the answer helps me design the interface. I also draw on the experience of agreeing on a scope with a client and following it through delivery.

## What I'm still learning

The current work takes me deeper into relational databases, authentication, security, automated tests and continuous delivery. Earlier experience with dashboards and websites helps, but it does not answer every question that comes up in a software product.

I still have to test my assumptions about the systems I build and learn from what breaks.

I wrote more about the learning part in [working with AI without skipping the understanding](/posts/learning-to-code-with-ai). The current work is on [GitHub](https://github.com/andre-lmarinho).
