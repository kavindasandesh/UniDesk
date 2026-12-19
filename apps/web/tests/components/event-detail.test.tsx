import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventDetailView } from "@/components/app/EventDetailView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/events/actions", () => ({
  bookEventTicketAction: vi.fn(async () => ({ ok: true, ticketCode: "UD-TEST01" })),
}));

const BASE_EVENT = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Robotics Workshop",
  category: "Workshop",
  university: "University of Moratuwa",
  district: "Colombo",
  venue: "Civil Auditorium",
  startsAt: "2026-12-20T09:00:00.000Z",
  description: "Hands-on robotics build.",
  ticketPriceLkr: 500,
  seatLimit: 50,
  seatsSold: 50,
};

describe("EventDetailView (2b)", () => {
  it("disables booking when sold out", () => {
    render(<EventDetailView event={BASE_EVENT} />);
    const btn = screen.getByRole("button", { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it("copies event link with share button and shows fallback if clipboard fails", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<EventDetailView event={{ ...BASE_EVENT, seatsSold: 10 }} />);
    await user.click(screen.getByRole("button", { name: /share event/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]![0]).toContain(`/events/${BASE_EVENT.id}`);
    expect(screen.getByRole("status")).toHaveTextContent(/copied/i);

    // Fallback when clipboard rejects
    writeText.mockRejectedValueOnce(new Error("denied"));
    await user.click(screen.getByRole("button", { name: /share event/i }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(`/events/${BASE_EVENT.id}`),
    );
  });
});
