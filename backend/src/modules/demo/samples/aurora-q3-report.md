# Aurora — Q3 2026 Product Report

Prepared by the Product Office for the leadership team · October 2026

## Executive summary

Aurora, our analytics platform for mid-sized retailers, had its strongest quarter so far. **Annual recurring revenue (ARR) reached $18.4 million**, up 14% from Q2 and 61% year over year. Net revenue retention was **118%**, driven by upgrades to the Pro plan. Gross churn fell to **1.6% per month**, the lowest since launch.

The main risk is onboarding: new customers now take an average of **19 days** to send their first report, against a target of 7 days.

## Key metrics

| Metric | Q2 2026 | Q3 2026 | Change |
|---|---|---|---|
| ARR | $16.1M | $18.4M | +14% |
| Paying customers | 1,240 | 1,385 | +145 |
| Average contract value | $12,980 | $13,285 | +2.3% |
| Net revenue retention | 112% | 118% | +6 pts |
| Monthly gross churn | 2.1% | 1.6% | −0.5 pts |
| Weekly active users | 21,400 | 25,900 | +21% |
| Time to first report | 16 days | 19 days | +3 days |

## What shipped

- **Forecast Studio (July):** demand forecasting for each store and product, using 24 months of sales history. 38% of Pro customers used it within six weeks.
- **Shopify and Square connectors (August):** setup time for these sources dropped from about 3 hours to 12 minutes.
- **Scheduled exports (September):** reports can be sent automatically to email, Slack or Google Drive. Over 9,000 schedules were created in the first month.
- **SOC 2 Type II report** completed on 15 September with no exceptions.

## Customer feedback

The Net Promoter Score rose from **41 to 47**. Customers praise Forecast Studio and the new connectors. The most common complaints are the complexity of the first-time setup, slow loading of dashboards with more than 50 widgets, and missing support for multiple currencies in one workspace.

## Challenges

1. **Onboarding time** increased because larger customers connect more data sources. Only 44% of new accounts finish setup without help from Support.
2. **Dashboard performance:** the 95th-percentile load time is 4.8 seconds; the target is under 2 seconds.
3. **Hiring:** two senior data engineering roles have been open for more than 90 days.

## Q4 2026 priorities

1. **Guided onboarding** with templates for the five most common retail setups. Goal: time to first report under 10 days by the end of Q4 and under 7 days by Q2 2027.
2. **Dashboard speed:** move widget queries to the new caching layer. Goal: 95th-percentile load time under 2 seconds.
3. **Multi-currency workspaces**, requested by 31% of enterprise prospects.
4. Launch the **Enterprise plan** at $45,000 per year minimum, with SSO, audit logs and a 99.9% uptime SLA.

## Budget

Q3 spending was **$5.2 million**, 3% under plan. The Q4 budget is $5.9 million, including $600,000 for the onboarding project and $350,000 for infrastructure to support the caching layer.

## Outlook

If current trends continue, Aurora expects ARR of **$20.5–21 million** by the end of Q4 2026 and to pass $30 million during 2027. The leadership review for Q4 results is scheduled for 14 January 2027.
