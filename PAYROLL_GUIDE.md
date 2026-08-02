# Payroll Guide — HR Portal

A knowledge-transfer walkthrough for anyone new to this app. It explains how payroll works
conceptually, then walks you through running your first payroll using the actual pages and
buttons in this HR Portal, and ends with the gotchas and troubleshooting steps that catch
almost everyone at least once.

Everything below happens in the **Payroll** section of the left sidebar (visible to HR
Manager / HR User accounts only). Employees see just their own **Salary Slips**.

---

## Part 1 — The concepts, in the order they build on each other

Think of payroll as a pipeline. Each piece only makes sense on top of the previous one:

**Salary Component → Salary Structure → Salary Structure Assignment → Payroll Entry → Salary Slip**

### 1. Salary Component
The smallest building block: a single line that can appear on a payslip, such as *Basic*,
*House Rent Allowance* (earnings) or *Professional Tax*, *GOSI Contribution* (deductions).
A component defines *what* the line is and how it behaves (taxable or not, does it shrink
with unpaid days, etc.) — but not *how much* anyone is paid.

### 2. Salary Structure
A reusable template that combines components into a pay package: "Basic 6,000 + Transport
Allowance − Professional Tax 200". One structure is shared by many employees. A structure
belongs to a company, has a currency and a payroll frequency (usually Monthly), and must be
**Submitted** and **Active** to be usable.

### 3. Salary Structure Assignment
The link that says "*this employee* is paid using *this structure*, starting *this date*,
with a base amount of X". Nothing about a structure applies to anyone until an assignment
exists and is **Submitted**. The assignment also carries two fields that matter enormously
later: the **Payroll Payable Account** and the **Currency** — Payroll Entry matches on them
exactly (see Gotchas).

### 4. Payroll Entry
The monthly "pay run". You pick a company, a date range (normally the 1st to the last day
of a month) and a payable account; the entry then finds every employee whose assignment
matches, and generates one Salary Slip per employee. It is a three-button workflow, run in
order from the entry's detail page:
1. **Fill Employee Details** — finds matching employees and lists them on the entry.
2. **Create Salary Slips** — generates one draft slip per listed employee.
3. **Submit Salary Slips** — finalises the slips and posts the accounting entries.

### 5. Salary Slip
The end product: one employee's payslip for one period, with every earning and deduction
line, gross pay, total deduction and net pay. Slips are created as **Draft** so you can
review them, and become final when submitted.

### Where the other payroll doctypes fit

| Doctype | What it is for |
|---|---|
| **Additional Salary** | A one-off (or recurring) extra earning or deduction for one employee — an overtime payment, a bonus, a fine. It references a Salary Component and a Payroll Date; the next salary slip covering that date picks it up automatically. Must be Submitted to take effect. |
| **Leave Encashment** | Pays an employee cash for unused leave. Needs a Leave Type marked encashable (with an Earning Component set) and a per-day encashment amount on the structure/assignment. On submit it automatically creates and submits an Additional Salary, which then flows into the next slip. |
| **Employee Benefit Application** | An employee's declaration of how they want to split their flexible-benefits budget (the structure's **Max Benefits** amount) across flexible components, e.g. Medical Benefit 6,000 + Travel Benefit 4,000, for one Payroll Period. |
| **Employee Benefit Claim** | An actual claim against one of those flexible components ("reimburse 1,200 of Medical Benefit"). Claimed amounts are paid out through salary slips. |
| **Income Tax Slab** | The tax rate table (income brackets and percentages). It only affects pay when an assignment points to it and the structure has a tax-deduction component. |
| **Payroll Period** | A named date range (often a fiscal year) that tax calculations and benefit budgets are computed over. Benefit Applications require one. |
| **Payroll Settings** | Site-wide switches: whether working days come from Leave or Attendance records, how unmarked attendance is treated, whether payslips are emailed, rounding. Everyone in HR can view them here; only System Manager accounts get an **Edit** button (changes affect every company's payroll at once, so edit carefully). |

---

## Part 2 — Run your first payroll, step by step

This walkthrough matches this app's pages exactly. The demo site already contains working
examples of every step (July 2026 pay run **HR-PRUN-2026-00007** with three slips).

### A. One-time setup (already done on this demo site)

1. Open **Payroll → Salary Components**. Check the components you need exist — earnings
   like *Basic*, deductions like *Professional Tax*. Create any that are missing.
2. Open **Payroll → Salary Structures** and create a structure: pick the company, add
   earning rows and deduction rows, set the frequency to Monthly. Submit it. It must show
   **Active: Yes**.
3. Open **Payroll → Salary Structure Assignments** and create one assignment per employee:
   pick the employee, the structure, a **From Date on or before the 1st of the month you
   will pay**, the base amount, and — critically — the **Payroll Payable Account**
   (on this site: *Payroll Payable - S*). Submit each assignment.

### B. The monthly pay run

4. Open **Payroll → Payroll Entries** and click **+ New Payroll Entry**.
5. Pick the **Company** (*Demo*). Currency and Payroll Payable Account fill in from the
   company defaults — leave them as *SAR* and *Payroll Payable - S*.
6. Set **Start Date** to the 1st of the month and **End Date** to the last day
   (e.g. 2026-08-01 → 2026-08-31). Do not use a single day (see Gotchas).
7. Pick a **Cost Center** (*Main - S*) and click **Create Payroll Entry**. You land back on
   the list; open the new entry (top of the list).
8. On the entry's detail page, in the panel on the right, click **Fill Employee Details**.
   The **Employees** table fills in — check the count is what you expect. If it is zero,
   read the yellow guidance box on the page and the Gotchas section below.
9. Click **Create Salary Slips**. When it finishes, the **Salary Slips** table at the
   bottom of the page lists one draft slip per employee with gross and net amounts, and
   the Progress section shows **Salary Slips Created: Yes**.
10. Review the slips: open **Payroll → Salary Slips** (or click a slip row on the entry
    page) and check gross pay, deductions and net pay per employee. Extra items like a
    submitted Additional Salary or Benefit Claim for that period appear as their own lines.
11. When everything looks right, go back to the entry and click **Submit Salary Slips**.
    On this demo site this final step will fail — see Gotchas — which is fine for
    demonstration purposes; in production it finalises the slips and posts accounting
    entries.

### C. The extras, when you need them

- **One-off payment or deduction:** Payroll → Additional Salaries → *+ New*. Pick employee
  and component, enter the amount and a Payroll Date inside the month you want it paid,
  create, then open it and **Submit**. It shows up automatically on the next slip covering
  that date.
- **Cash out unused leave:** Payroll → Leave Encashments → *+ New*. Pick the Leave Period,
  employee and an encashable Leave Type, optionally limit the days, create, review the
  computed amount, **Submit**. (The Leave Type must have *Allow Encashment* and an
  *Earning Component*; the assignment needs a per-day encashment amount — otherwise the
  amount computes to zero and submission is blocked.)
- **Flexible benefits:** first Payroll → Benefit Applications → *+ New* (employee, payroll
  period, one row per flexible component with the amount), submit. Then individual claims
  via Payroll → Benefit Claims → *+ New* (employee, component, claimed amount), submit.

---

## Part 3 — Gotchas (read this before your first zero-employee moment)

1. **Payable-account mismatch = silently zero employees.** *Fill Employee Details* matches
   employees only where the assignment's Company, Currency **and Payroll Payable Account**
   equal the entry's values exactly. On this site some older assignments use
   *Creditors - S* while entries default to *Payroll Payable - S* — those employees are
   skipped without any error. If the count is zero or low, compare the account on the entry
   against the account on each assignment first.

2. **Single-day date ranges rarely match anyone.** An entry whose Start Date equals its End
   Date (e.g. 2026-07-31 → 2026-07-31) only matches assignments effective on exactly that
   day and produces a one-day payslip. Entry HR-PRUN-2026-00006 on this site is a live
   example: single day + zero employees. Always use the full month.

3. **Mid-month assignment From Dates break slip creation.** If an employee's newest
   assignment starts in the middle of the pay period (say 2026-07-31), slip creation picks
   that structure but then cannot find an assignment valid on the period's *start* date and
   fails with "Please assign a Salary Structure ... applicable from or before ...". Date
   assignments from the 1st of a month.

4. **Submit Salary Slips fails on this demo site.** Submitting slips posts real accounting
   entries, which requires each Salary Component to have a GL account configured per
   company. The demo components have none, so the final submit step errors — expected here.
   Creating and reviewing draft slips (steps 1–2 of the workflow) works fully.

5. **Draft documents do nothing.** Structures, assignments, additional salaries,
   encashments, benefit applications/claims are all inert until **Submitted**. If something
   "isn't showing up on the slip", check its document status first.

6. **Inactive structures are invisible.** A structure with *Active: No* is excluded from
   employee matching even if assignments point to it (this site's *Operations Monthly
   Structure* is an example).

7. **An employee already paid for the period is skipped.** If a slip for that employee and
   period already exists (even a draft from an earlier failed run), the new entry will not
   create another. Delete or cancel the stale draft slip if you are redoing a run.

---

## Part 4 — Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| *Fill Employee Details* says "No employees found" | Account/currency/company mismatch with assignments (Gotcha 1), single-day range (Gotcha 2), assignment From Date after the period end, structure inactive (Gotcha 6), or assignments not submitted (Gotcha 5). The red error message lists the exact criteria used — check each against a Salary Structure Assignment. |
| Entry status shows **Failed** with a red message | Open the message on the entry's detail page — it names the employee and problem. Most common: mid-month assignment (Gotcha 3) or no structure covering the period start. Fix the assignment, then re-run *Fill Employee Details* and *Create Salary Slips*. |
| Slip count is lower than the employee count | Some employees already had slips for the period (Gotcha 7) — the rest were created normally. |
| Additional Salary not on the slip | It isn't submitted, its Payroll Date is outside the slip's period, or the slip was created before the Additional Salary was submitted (recreate the slip). |
| Leave Encashment won't submit / amount is 0 | Leave Type not encashable or missing Earning Component, no leave allocation covering the encashment date, or no per-day encashment amount on the assignment/structure. |
| Benefit Application rejected | The employee's structure has no **Max Benefits** amount, the amounts exceed it, or a component's own maximum; or an application already exists for that payroll period (one per employee per period). |
| Benefit Claim rejected | Claim date outside any Payroll Period, claimed amount above the component's maximum or the structure's Max Benefits. |
| *Submit Salary Slips* errors | On this demo site: expected — GL accounts are not configured on the Salary Components (Gotcha 4). In production: add the accounts on each component, then retry. |
| Employee says they cannot see a slip | Employees only see their own slips, and only what HR has created. Draft slips are visible to them as Draft; check the slip exists and belongs to their employee record. |

---

*Demo data reference: company **Demo** (currency SAR, payable account "Payroll Payable - S"),
manager login `hrtest.manager@example.com`, employee login `hrtest.employee@example.com`.
Complete worked example: Payroll Entry **HR-PRUN-2026-00007** (July 2026) with three draft
slips, plus submitted examples of Additional Salary, Leave Encashment, Benefit Application
and Benefit Claim created through the same flows described above.*
