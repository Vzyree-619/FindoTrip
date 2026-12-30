import { useRef, useState } from "react";
import { Form, Link } from "react-router";
import type { components } from "../api/schema";
import { auditLink, categoryLabel, type AuditFields } from "../lib/audit-page";

type S = components["schemas"];

export function categoryTitle(category: string) {
  return Object.hasOwn(categoryLabel, category)
    ? categoryLabel[category]
    : label(category);
}

function label(name: string) {
  const text = name.replaceAll("_", " ");
  return text[0].toUpperCase() + text.slice(1);
}

export function AuditFilters({
  groups,
  fields,
}: {
  groups: S["AuditGroup"][];
  fields: AuditFields;
}) {
  const [category, setCategory] = useState(fields.category);
  const [action, setAction] = useState(fields.action);
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <div className="audit-options">
      <button
        className="audit-toggle action secondary"
        type="button"
        ref={toggle}
        aria-expanded={expanded}
        aria-controls="audit-filters"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Hide filters" : "Filter history"}
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d={expanded ? "M3 10l5-5 5 5" : "M3 6l5 5 5-5"}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <Form
        id="audit-filters"
        data-expanded={expanded}
        onSubmit={() => setExpanded(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && expanded && toggle.current?.offsetWidth) {
            e.preventDefault();
            setExpanded(false);
            toggle.current.focus();
          }
        }}
        method="get"
        className="audit-filters account-card"
        aria-labelledby="audit-filter-title"
      >
        <div className="section-heading">
          <h2 id="audit-filter-title">Filter history</h2>
          <Link to="/admin/audit" className="text-link">
            Clear all
          </Link>
        </div>
        <label className="field">
          Category
          <select
            name="category"
            value={category}
            onChange={(e) => {
              const selected = e.currentTarget.value;
              setCategory(selected);
              if (
                selected &&
                !groups
                  .find((g) => g.category === selected)
                  ?.actions.includes(action)
              )
                setAction("");
            }}
          >
            <option value="">All categories</option>
            {groups.map((group) => (
              <option key={group.category} value={group.category}>
                {categoryTitle(group.category)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Action
          <select
            name="action"
            value={action}
            onChange={(e) => setAction(e.currentTarget.value)}
          >
            <option value="">All actions</option>
            {groups.map((g) => (
              <optgroup
                key={g.category}
                label={categoryTitle(g.category)}
                hidden={!!category && category !== g.category}
              >
                {g.actions.map((name) => (
                  <option key={name} value={name}>
                    {label(name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="field">
          Actor ID
          <input
            name="actor"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
            defaultValue={fields.actor}
            aria-describedby="audit-actor-help"
          />
        </label>
        <p id="audit-actor-help">
          Use <code>system</code> for automated actions.
        </p>
        <label className="field">
          Subject ID
          <input
            name="subject"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
            defaultValue={fields.subject}
          />
        </label>
        <fieldset>
          <legend>Dates in Pakistan</legend>
          <p id="audit-period">
            Leave both blank for all dates, or select up to 93 days.
          </p>
          <div>
            <label className="field">
              From
              <input
                type="date"
                name="from"
                defaultValue={fields.from}
                aria-describedby="audit-period"
              />
            </label>
            <label className="field">
              End (excluded)
              <input
                type="date"
                name="to"
                defaultValue={fields.to}
                aria-describedby="audit-period"
              />
            </label>
          </div>
        </fieldset>
        <button className="action">Apply filters</button>
      </Form>
    </div>
  );
}

function filterTitle(key: string, value: string) {
  switch (key) {
    case "category":
      return categoryTitle(value);
    case "action":
      return label(value);
    case "actor":
      return "Actor " + value;
    case "subject":
      return "Subject " + value;
    default:
      return value;
  }
}

export function AppliedFilters({ fields }: { fields: AuditFields }) {
  return (
    <div className="audit-applied" role="group" aria-label="Applied filters">
      {Object.entries(fields).map(([key, value]) => {
        if (!value || key === "to") return null;
        const period = key === "from";
        const text = period
          ? value + " to " + fields.to + " (excluded)"
          : filterTitle(key, value);
        const change = period ? { from: "", to: "" } : { [key]: "" };
        return (
          <Link
            key={key}
            to={auditLink(fields, change)}
            aria-label={
              (period ? "Remove date range, " : "Remove filter, ") + text
            }
          >
            {text}
            <span aria-hidden="true">×</span>
          </Link>
        );
      })}
    </div>
  );
}
