import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Pagination from "../Pagination";

describe("Pagination", () => {
  test("renders nothing when there is no data", () => {
    const { container } = render(
      <Pagination page={1} perPage={25} total={0} onPageChange={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  test("shows the current page and total pages", () => {
    render(<Pagination page={2} perPage={25} total={100} onPageChange={vi.fn()} />);
    expect(screen.getByText(/page 2 of 4 \(100 total\)/i)).toBeInTheDocument();
  });

  test("disables Previous on the first page and Next on the last page", () => {
    render(<Pagination page={1} perPage={25} total={25} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  test("calls onPageChange with the next/previous page", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} perPage={25} total={100} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole("button", { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
