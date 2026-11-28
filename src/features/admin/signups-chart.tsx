import type { AdminOverview } from "@/domain/admin";

/** Single-series bar chart of daily sign-ups (last 14 days, UTC). */
export function SignupsChart({ data }: { data: AdminOverview["daily_signups"] }) {
  const max = Math.max(1, ...data.map((point) => point.count));
  const top = Math.max(2, Math.ceil(max / 2) * 2);
  const label = (day: string) =>
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(`${day}T00:00:00Z`),
    );

  return (
    <figure>
      <div className="relative h-44">
        {[0, top / 2, top].map((value) => (
          <div
            key={value}
            className="absolute inset-x-0 flex items-center gap-2"
            style={{ bottom: `${(value / top) * 100}%` }}
            aria-hidden="true"
          >
            <span className="tabular w-6 text-right font-mono text-[0.65rem] text-muted-foreground">
              {value}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        ))}
        <div
          className="absolute inset-y-0 right-0 left-8 flex items-end gap-[2px]"
          aria-hidden="true"
        >
          {data.map((point) => (
            <div
              key={point.day}
              className="group relative flex h-full flex-1 items-end justify-center"
            >
              <div
                className="w-full max-w-6 rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-80"
                style={{
                  height: `${(point.count / top) * 100}%`,
                  minHeight: point.count > 0 ? 2 : 0,
                }}
              />
              <span className="pointer-events-none absolute -top-1 z-10 -translate-y-full rounded-md bg-primary px-1.5 py-0.5 font-mono text-[0.65rem] whitespace-nowrap text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {label(point.day)} · {point.count}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div
        className="mt-2 ml-8 flex justify-between font-mono text-[0.65rem] text-muted-foreground"
        aria-hidden="true"
      >
        <span>{data[0] ? label(data[0].day) : ""}</span>
        <span>{data.at(-1) ? label(data.at(-1)!.day) : ""}</span>
      </div>
      <table className="sr-only">
        <caption>Sign-ups per day, last 14 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Sign-ups</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.day}>
              <th scope="row">{point.day}</th>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
