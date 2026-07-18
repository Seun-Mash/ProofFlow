import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DashboardEmptyState } from "./DashboardEmptyState";

describe("DashboardEmptyState", () => {
  it("prompts the user to create an agreement, with a link to the create page", () => {
    render(<DashboardEmptyState />);
    expect(screen.getByText("No agreements yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create an agreement" })).toHaveAttribute("href", "/create");
  });
});
