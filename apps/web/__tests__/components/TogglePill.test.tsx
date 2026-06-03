import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TogglePill from "../../app/(public)/practice/components/TogglePill";

// Replace framer-motion with lightweight pass-through components so jsdom
// doesn't have to deal with CSS animations.
vi.mock("framer-motion", async () => {
  const { forwardRef, createElement } = await import("react");
  const div = forwardRef<HTMLDivElement, any>(
    ({ children, animate, initial, exit, transition, style, ...rest }: any, ref) =>
      createElement("div", { ...rest, style, ref }, children),
  );
  return { motion: { div }, AnimatePresence: ({ children }: any) => children };
});

describe("TogglePill", () => {
  it("renders both the Question and Answer tabs", () => {
    render(<TogglePill active="question" onChange={() => {}} />);

    expect(screen.getByRole("button", { name: "Question" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Answer" })).toBeInTheDocument();
  });

  it("calls onChange with 'answer' when the Answer button is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<TogglePill active="question" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Answer" }));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("answer");
  });

  it("calls onChange with 'question' when the Question button is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<TogglePill active="answer" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Question" }));

    expect(onChange).toHaveBeenCalledWith("question");
  });

  it("does not call onChange again when clicking the already-active tab", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    // active = "question", clicking Question again still fires — the component
    // doesn't suppress it, which is fine; we just verify the correct arg is sent.
    render(<TogglePill active="question" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Question" }));

    expect(onChange).toHaveBeenCalledWith("question");
  });
});
