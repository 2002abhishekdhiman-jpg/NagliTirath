import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { Badge } from "@/components/ui/section";

describe("Button", () => {
  it("renders children and handles clicks", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("disables itself while loading and exposes aria-busy", () => {
    render(<Button loading>Saving</Button>);
    const button = screen.getByRole("button", { name: /saving/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});

describe("EmptyState", () => {
  it("renders the title, description and optional action", () => {
    render(
      <EmptyState
        title="No articles yet"
        description="Published articles will appear here."
        action={<button type="button">Create one</button>}
      />
    );
    expect(screen.getByRole("heading", { name: /no articles yet/i })).toBeInTheDocument();
    expect(screen.getByText(/published articles will appear here/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create one/i })).toBeInTheDocument();
  });
});

describe("Badge", () => {
  it("renders its label", () => {
    render(<Badge tone="green">Published</Badge>);
    expect(screen.getByText("Published")).toBeInTheDocument();
  });
});
