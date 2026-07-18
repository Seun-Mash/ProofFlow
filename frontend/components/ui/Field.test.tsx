import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Field } from "./Field";

describe("Field", () => {
  it("associates the label with its input via htmlFor", () => {
    render(
      <Field label="Project title" htmlFor="title">
        <input id="title" />
      </Field>,
    );
    expect(screen.getByLabelText("Project title")).toBeInTheDocument();
  });

  it("shows a hint when there is no error", () => {
    render(
      <Field label="Deadline" htmlFor="deadline" hint="Informational only.">
        <input id="deadline" />
      </Field>,
    );
    expect(screen.getByText("Informational only.")).toBeInTheDocument();
  });

  it("shows the error instead of the hint, as an alert, when both are present", () => {
    render(
      <Field label="Deadline" htmlFor="deadline" hint="Informational only." error="Deadline is required.">
        <input id="deadline" />
      </Field>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Deadline is required.");
    expect(screen.queryByText("Informational only.")).not.toBeInTheDocument();
  });
});
