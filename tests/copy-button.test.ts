import { afterEach, expect, it, vi } from "vitest";

const scriptPath =
  "/src/components/ui/CopyButton.astro?astro&type=script&index=0&lang.ts";
await import(scriptPath);

afterEach(() => {
  document.body.replaceChildren();
  window.getSelection()?.removeAllRanges();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function mount() {
  document.body.innerHTML = `
    <copy-button data-state="idle">
      <button aria-label="Copy"><svg aria-hidden="true"></svg></button><span role="status"></span>
      <pre><code>&lt;div&gt;Example&lt;/div&gt;</code></pre>
    </copy-button>`;
  return document.querySelector("copy-button") as HTMLElement;
}

it("copies the exact supplied source, including its trailing newline", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const element = mount();
  element.dataset.text = "<div>Example</div>\n";
  element.querySelector("button")?.click();
  await vi.waitFor(() => {
    expect(element.dataset.state).toBe("done");
  });
  expect(writeText).toHaveBeenCalledExactlyOnceWith("<div>Example</div>\n");
});

it("copies supplied text when there is no code block", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  document.body.innerHTML = `
    <copy-button data-state="idle" data-text="hey@example.com">
      <button aria-label="Copy email address"><svg aria-hidden="true"></svg></button><span role="status"></span>
    </copy-button>`;
  const element = document.querySelector("copy-button") as HTMLElement;
  element.querySelector("button")?.click();
  await vi.waitFor(() => expect(element.dataset.state).toBe("done"));
  expect(writeText).toHaveBeenCalledExactlyOnceWith("hey@example.com");
});

it("copies target text after reconnecting without duplicate listeners", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const element = mount();
  element.remove();
  document.body.append(element);
  element.querySelector("button")?.click();
  await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
  expect(writeText).toHaveBeenCalledWith("<div>Example</div>");
});

it("announces failure without selecting text or replacing the copy icon", async () => {
  vi.stubGlobal("navigator", {
    clipboard: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
  });
  const element = mount();
  element.querySelector("button")?.click();
  await vi.waitFor(() => {
    expect(element.querySelector('[role="status"]')?.textContent).toBe(
      "Could not copy. Try again.",
    );
  });
  expect(window.getSelection()?.toString()).toBe("");
  expect(element.dataset.state).toBe("error");
  expect(element.querySelector("button")?.getAttribute("aria-label")).toBe(
    "Copy",
  );
  expect(element.querySelector("button svg")).not.toBeNull();
});

it("resets feedback after 1.5 seconds and clears the timer on removal", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", {
    clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  const element = mount();
  element.querySelector("button")?.click();
  await Promise.resolve();
  expect(element.dataset.state).toBe("done");
  await vi.advanceTimersByTimeAsync(1500);
  expect(element.dataset.state).toBe("idle");
  expect(element.querySelector('[role="status"]')?.textContent).toBe("");

  element.querySelector("button")?.click();
  await Promise.resolve();
  element.remove();
  expect(vi.getTimerCount()).toBe(0);
  expect(element.dataset.state).toBe("idle");
});
