import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dropdown from "../../app/(public)/practice/components/Dropdown";

vi.mock("framer-motion", async () => {
  const { forwardRef, createElement, Fragment } = await import("react");
  const div = forwardRef<HTMLDivElement, any>(
    ({ children, animate, initial, exit, transition, style, ...rest }: any, ref) =>
      createElement("div", { ...rest, style, ref }, children),
  );
  return {
    motion: { div },
    AnimatePresence: ({ children }: any) => createElement(Fragment, null, children),
  };
});

const OPTIONS = [
  { value: "math", label: "Mathematics" },
  { value: "sci",  label: "Science" },
  { value: "eng",  label: "English" },
];

describe("Dropdown", () => {
  it("renders the label and placeholder when no value is selected", () => {
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} />);
    expect(screen.getByText("Subject")).toBeInTheDocument();
    expect(screen.getByText("All")).toBeInTheDocument();
  });

  it("renders a custom placeholder when one is provided", () => {
    render(
      <Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} placeholder="Choose…" />,
    );
    expect(screen.getByText("Choose…")).toBeInTheDocument();
  });

  it("shows the selected option's label instead of the placeholder", () => {
    render(<Dropdown label="Subject" value="math" options={OPTIONS} onChange={() => {}} />);
    expect(screen.getByText("Mathematics")).toBeInTheDocument();
  });

  it("opens the dropdown and shows all options on button click", async () => {
    const user = userEvent.setup();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByText("Science")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();
  });

  it("calls onChange with the correct value when an option is selected", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={onChange} />);

    await user.click(screen.getByRole("button"));
    await user.click(screen.getByText("Science"));

    expect(onChange).toHaveBeenCalledWith("sci");
  });

  it("filters visible options based on the search input", async () => {
    const user = userEvent.setup();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} />);

    await user.click(screen.getByRole("button"));
    await user.type(screen.getByPlaceholderText("Search…"), "math");

    expect(screen.getByText("Mathematics")).toBeInTheDocument();
    expect(screen.queryByText("Science")).not.toBeInTheDocument();
    expect(screen.queryByText("English")).not.toBeInTheDocument();
  });

  it("shows 'No results' when the search matches nothing", async () => {
    const user = userEvent.setup();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} />);

    await user.click(screen.getByRole("button"));
    await user.type(screen.getByPlaceholderText("Search…"), "zzz");

    expect(screen.getByText("No results")).toBeInTheDocument();
  });

  it("does not open the dropdown when the button is disabled", async () => {
    const user = userEvent.setup();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={() => {}} disabled />);

    await user.click(screen.getByRole("button"));

    expect(screen.queryByText("Science")).not.toBeInTheDocument();
  });

  it("closes the dropdown and resets search after selecting an option", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Dropdown label="Subject" value="" options={OPTIONS} onChange={onChange} />);

    await user.click(screen.getByRole("button"));       // open
    await user.click(screen.getByText("Science"));       // select → closes

    expect(screen.queryByText("English")).not.toBeInTheDocument();
  });
});
